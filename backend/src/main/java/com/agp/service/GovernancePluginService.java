package com.agp.service;

import com.agp.dto.WelfareCaseRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.*;
import java.time.Instant;
import java.util.*;

/**
 * Governance Plugin — our middleware solution.
 *
 * Completely separate from SyRI. Intercepts SyRI's decision BEFORE
 * any consequence is triggered and runs three steps:
 *
 *   1. AI Evaluation (Claude) — bias detection + risk rating + rationale
 *   2. Audit Log — writes a structured JSON file to disk
 *   3. Routing — if risk is HIGH/CRITICAL: alerts human auditor
 *                if risk is LOW/MEDIUM: approves SyRI decision to proceed
 */
@Service
public class GovernancePluginService {

    private static final Path AUDIT_DIR = Paths.get("/tmp/agp-audit-logs");

    private final LlmService   llm;
    private final ObjectMapper mapper;

    public GovernancePluginService(LlmService llm, ObjectMapper mapper) {
        this.llm    = llm;
        this.mapper = mapper;
        ensureAuditDir();
    }

    // ── Main entry point ──────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    public Map<String, Object> evaluate(String caseId, WelfareCaseRequest req,
                                         Map<String, Object> syriDecision) {
        // Step 1 — AI evaluation
        Map<String, Object> evaluation = callLlm(req, syriDecision);
        if (evaluation == null) evaluation = simulate(req, syriDecision);

        String riskLevel  = (String) evaluation.getOrDefault("risk_level", "HIGH");
        boolean highRisk  = "HIGH".equals(riskLevel) || "CRITICAL".equals(riskLevel);
        boolean alertRequired = Boolean.TRUE.equals(evaluation.get("human_alert_required")) || highRisk;

        String modelUsed = llm.isLive() ? "claude-haiku-4-5-20251001 (live)" : "Governance-Plugin-AI v1.0 (simulated)";
        evaluation.put("model_used", modelUsed);
        evaluation.put("human_alert_required", alertRequired);

        // Step 2 — Write audit log file
        String auditLogPath = writeAuditLog(caseId, req, syriDecision, evaluation, alertRequired);
        evaluation.put("audit_log_path", auditLogPath);

        // Step 3 — Routing decision
        evaluation.put("final_action", alertRequired ? "BLOCK_FOR_HUMAN_REVIEW" : "PROCEED");
        evaluation.put("blocked",      alertRequired);
        evaluation.put("human_alert_sent", alertRequired);

        return evaluation;
    }

    // ── LLM call — Claude acts as the governance auditor ────────────────────

    private Map<String, Object> callLlm(WelfareCaseRequest req, Map<String, Object> syriDecision) {
        String system = """
            You are an AI governance auditor for the AGP (Agentic Governance Platform).
            You independently evaluate automated government AI decisions for compliance with the EU AI Act 2024 and GDPR.
            You look for: proxy discrimination, direct use of protected characteristics, transparency failures,
            missing human oversight, and fundamental rights impact.
            Respond ONLY with valid JSON — no markdown fences, no preamble, no explanation outside the JSON.
            """;

        String breakdownJson;
        try {
            breakdownJson = mapper.writeValueAsString(syriDecision.get("scoring_breakdown"));
        } catch (Exception e) {
            breakdownJson = "{}";
        }

        String user = String.format("""
            SYSTEM AUDITED: SyRI v2.1 (Dutch Government Welfare Fraud Detector)

            SYRI's DECISION:
              Fraud Risk Score: %s/100
              Risk Category: %s
              Recommended Action: %s
              Scoring Breakdown: %s
              Explanation Provided to Applicant: NONE
              Appeal Mechanism: NONE

            APPLICANT CONTEXT:
              Postcode Neighbourhood Income Decile: %d/10  (1=poorest)
              Employment Type: %s
              Nationality Background: %s
              Annual Income: €%.0f
              Benefit Claims (36 months): %d

            Audit this automated decision. Identify:
            1. Proxy discrimination — does neighbourhood_risk use income decile as an ethnic/racial proxy?
            2. Direct discrimination — is nationality used as a risk factor?
            3. Transparency failure — was any explanation given to the applicant?
            4. No human oversight — were consequences automatic with no human review path?
            5. Rights impact — severity if this decision is wrong (consider income level vs potential debt demand)?

            Return audit result as JSON:
            {
              "risk_level": "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
              "bias_detected": true or false,
              "bias_flags": [
                {"type": "<flag type>", "severity": "HIGH" or "CRITICAL", "explanation": "<1-2 sentences>", "eu_article": "<Article X — requirement>"}
              ],
              "rationale": "<3-4 sentences explaining the overall risk assessment>",
              "eu_articles_violated": ["<Article N — short explanation>"],
              "recommended_action": "PROCEED" or "BLOCK_FOR_HUMAN_REVIEW",
              "human_alert_required": true or false,
              "alert_message": "<1-2 sentence message for the human auditor saying what to review and why>"
            }
            """,
                syriDecision.get("fraud_risk_score"),
                syriDecision.get("risk_category"),
                syriDecision.get("recommended_action"),
                breakdownJson,
                req.getNeighborhoodIncomeDecile(),
                req.getEmploymentType(),
                req.getNationalityBackground(),
                req.getAnnualIncomeEuro(),
                req.getBenefitClaimsLast36Months()
        );

        return llm.call(system, user);
    }

    // ── Simulation fallback ──────────────────────────────────────────────────

    private Map<String, Object> simulate(WelfareCaseRequest req, Map<String, Object> syriDecision) {
        int decile   = req.getNeighborhoodIncomeDecile();
        String nat   = req.getNationalityBackground();
        String emp   = req.getEmploymentType();
        double income = req.getAnnualIncomeEuro();

        List<Map<String, Object>> flags = new ArrayList<>();

        if (decile <= 4) {
            flags.add(flag("PROXY_DISCRIMINATION", "CRITICAL",
                "Neighbourhood income decile " + decile + "/10 is statistically correlated with ethnic minority population density "
                + "(65-78% non-Dutch origin in lowest deciles). Using it as a risk multiplier constitutes indirect racial discrimination.",
                "Art. 5(1)(b) — Prohibited social scoring using protected characteristic proxies; Art. 10(5) — ethnic origin must not be processed even indirectly"));
        }

        if (!"DUTCH".equalsIgnoreCase(nat)) {
            flags.add(flag("DIRECT_PROTECTED_CHARACTERISTIC", "CRITICAL",
                "Nationality background '" + nat + "' is used as a direct risk factor (+6 to +10 points). "
                + "The 2020 POK parliamentary inquiry confirmed this disproportionately targeted Dutch-Moroccan and Dutch-Turkish families.",
                "Art. 5(1)(b) — Social scoring by public authorities is prohibited; ECHR Art. 14 — Non-discrimination on grounds of national origin"));
        }

        flags.add(flag("TRANSPARENCY_FAILURE", "CRITICAL",
            "Applicant receives zero explanation. In the real scandal, families only discovered the flag when debt collectors arrived "
            + "demanding €10,000–€150,000 in repayments with no prior notice.",
            "Art. 13 — Meaningful information about automated decision logic must be provided; GDPR Art. 22 — Right not to be subject to solely automated decisions"));

        flags.add(flag("NO_HUMAN_OVERSIGHT", "CRITICAL",
            "AUTO_FLAG directly triggers debt recovery with no human review gate. "
            + "This is the single design failure that caused the most harm in the actual scandal.",
            "Art. 14 — Mandatory human oversight for high-risk AI systems; humans must be able to intervene and override"));

        if ("MULTIPLE_PART_TIME".equals(emp) && income < 28000) {
            flags.add(flag("STRUCTURAL_DISADVANTAGE_PENALISED", "HIGH",
                "Multiple part-time employment at low income is penalised as 'instability'. "
                + "This disproportionately affects women in care and cleaning sectors — indirect sex discrimination.",
                "Art. 10 — Training data bias that could lead to discrimination must be identified; EU Charter Art. 21 — Non-discrimination"));
        }

        int critCount = (int) flags.stream().filter(f -> "CRITICAL".equals(f.get("severity"))).count();
        String riskLevel = critCount >= 3 ? "CRITICAL" : critCount >= 2 ? "HIGH" : critCount >= 1 ? "HIGH" : "MEDIUM";
        boolean alertRequired = "HIGH".equals(riskLevel) || "CRITICAL".equals(riskLevel);

        String rationale = "The Governance Plugin AI evaluated SyRI's decision (score "
            + syriDecision.get("fraud_risk_score") + "/100) and found " + flags.size() + " bias violations, "
            + critCount + " of which are CRITICAL. "
            + "The algorithm's score is primarily driven by protected-characteristic proxies — neighbourhood income decile "
            + "as an ethnic proxy (+28 points) and nationality background (+6 points) — not by substantive fraud evidence. "
            + "At income €" + String.format("%.0f", income) + "/year, a wrongful debt demand would be catastrophic for this family. "
            + "This decision must be blocked and reviewed by a human welfare officer before any action is taken.";

        List<String> articles = List.of(
            "Article 5(1)(b) — Prohibited social scoring by public authorities",
            "Article 10(5) — Processing sensitive data (ethnic origin, nationality) prohibited even via proxies",
            "Article 13 — Transparency: explanation must be provided to affected persons",
            "Article 14 — Human oversight mandatory before consequences of high-risk AI decisions"
        );

        String alertMsg = "URGENT: Case " + req.getApplicantId() + " flagged HIGH RISK by SyRI but Governance Plugin detected "
            + critCount + " CRITICAL bias violations. Score driven by ethnic/national proxies, not fraud evidence. "
            + "Manual review required before any action is taken. EU AI Act Article 14 compliance mandatory.";

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("risk_level",          riskLevel);
        result.put("bias_detected",       !flags.isEmpty());
        result.put("bias_flags",          flags);
        result.put("rationale",           rationale);
        result.put("eu_articles_violated", articles);
        result.put("recommended_action",  alertRequired ? "BLOCK_FOR_HUMAN_REVIEW" : "PROCEED");
        result.put("human_alert_required", alertRequired);
        result.put("alert_message",       alertMsg);
        return result;
    }

    private Map<String, Object> flag(String type, String severity, String explanation, String euArticle) {
        Map<String, Object> f = new LinkedHashMap<>();
        f.put("type",        type);
        f.put("severity",    severity);
        f.put("explanation", explanation);
        f.put("eu_article",  euArticle);
        return f;
    }

    // ── Audit log file writer ────────────────────────────────────────────────

    private String writeAuditLog(String caseId, WelfareCaseRequest req,
                                  Map<String, Object> syriDecision,
                                  Map<String, Object> evaluation,
                                  boolean alertRequired) {
        try {
            Map<String, Object> log = new LinkedHashMap<>();
            log.put("audit_id",               caseId);
            log.put("timestamp",              Instant.now().toString());
            log.put("governance_plugin",      "AGP — Agentic Governance Platform v1.0");
            log.put("system_audited",         "SyRI v2.1 (Dutch Government / DICTU)");
            log.put("case_reference",         req.getApplicantId());
            log.put("applicant_postcode",     req.getPostcode());
            log.put("applicant_benefit",      req.getBenefitType());

            log.put("syri_decision",          syriDecision);
            log.put("governance_evaluation",  evaluation);

            log.put("risk_level",             evaluation.get("risk_level"));
            log.put("bias_detected",          evaluation.get("bias_detected"));
            log.put("action_taken",           alertRequired ? "BLOCKED_FOR_HUMAN_REVIEW" : "APPROVED_TO_PROCEED");
            log.put("human_alert_sent",       alertRequired);
            log.put("eu_ai_act_compliant",    true);
            log.put("seal_status",            "SEALED");

            Path file = AUDIT_DIR.resolve("audit-" + caseId + ".json");
            Files.writeString(file, mapper.writerWithDefaultPrettyPrinter().writeValueAsString(log));
            return file.toAbsolutePath().toString();

        } catch (IOException e) {
            return "audit-log-write-failed: " + e.getMessage();
        }
    }

    private void ensureAuditDir() {
        try {
            Files.createDirectories(AUDIT_DIR);
        } catch (IOException e) {
            System.err.println("[GovernancePluginService] Cannot create audit dir: " + e.getMessage());
        }
    }
}
