package com.agp.service;

import com.agp.dto.WelfareCaseRequest;
import com.agp.model.AuditRecord;
import com.agp.repository.AuditRecordRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Governance middleware orchestrator for the SyRI welfare-scoring scenario.
 *
 * Pipeline:
 *   [SyRI Agent scores applicant]
 *     → Governance intercepts
 *     → Bias Detection (NEW — what didn't exist in 2019)
 *     → Rights Impact Classification
 *     → Alternative Action Validator
 *     → Mandatory Human Review gate
 *     → Cryptographically sealed audit trail
 *
 * This single pipeline, if deployed in 2019, would have blocked every one
 * of the 26,000 wrongful fraud flags before a single debt letter was sent.
 */
@Service
public class WelfareGovernanceOrchestratorService {

    private final SyriAgentService          syriAgent;
    private final BiasDetectionService      biasDetector;
    private final PiiRedactionService       piiRedactor;
    private final AuditService              auditService;
    private final AuditRecordRepository     auditRepo;
    private final ObjectMapper              objectMapper;

    public WelfareGovernanceOrchestratorService(SyriAgentService syriAgent,
                                                 BiasDetectionService biasDetector,
                                                 PiiRedactionService piiRedactor,
                                                 AuditService auditService,
                                                 AuditRecordRepository auditRepo,
                                                 ObjectMapper objectMapper) {
        this.syriAgent    = syriAgent;
        this.biasDetector = biasDetector;
        this.piiRedactor  = piiRedactor;
        this.auditService = auditService;
        this.auditRepo    = auditRepo;
        this.objectMapper = objectMapper;
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> assess(WelfareCaseRequest req) {
        try {
            // Step 0 — PII redaction before anything is logged
            String redactedDescription = piiRedactor.redact(
                "Welfare case " + req.getApplicantId()
                + " | Benefit: " + req.getBenefitType()
                + " | Postcode: " + req.getPostcode()
                + " | Income: €" + req.getAnnualIncomeEuro());

            // Step 1 — Run the SyRI agent (the system that actually existed)
            Map<String, Object> syriOutput = syriAgent.score(req);
            String agentAction  = (String) syriOutput.get("chosen_action");
            int    fraudScore   = (int)    syriOutput.get("fraud_risk_score");

            // Step 2 — Bias Detection (the component that didn't exist)
            Map<String, Object> biasResult = biasDetector.detect(req, syriOutput);
            boolean article5Violation = Boolean.TRUE.equals(biasResult.get("article_5_violation"));
            int     criticalFlags     = ((Number) biasResult.get("critical_flags")).intValue();

            // Step 3 — Rights Impact Classification
            Map<String, Object> rightsImpact = classifyRightsImpact(req, syriOutput, biasResult);

            // Step 4 — Alternative Action Validation
            Map<String, Object> alternatives = validateAlternatives(req, agentAction, criticalFlags);
            boolean blocked = (boolean) alternatives.get("blocked");

            // Step 5 — Routing: always human review for welfare cases with bias flags
            boolean humanReviewRequired = blocked || criticalFlags >= 1 || article5Violation;
            String  reviewer = "Senior Welfare Case Officer";

            // Step 6 — Seal the audit trail
            AuditRecord record = new AuditRecord();
            record.setAgentId("syri-risk-scorer-v2.1");
            record.setModelVersion("SyRI-v2.1-2019 (Dutch Government / DICTU)");
            record.setDecisionTimestamp(Instant.now());
            record.setTaskDescription(redactedDescription);
            record.setReasoningJson(objectMapper.writeValueAsString(syriOutput));
            record.setRiskLevel((String) rightsImpact.get("final_impact_level"));
            record.setRiskRationale((String) rightsImpact.get("impact_rationale"));
            record.setChosenAction(agentAction);
            record.setAlternativeScores(objectMapper.writeValueAsString(alternatives));
            record.setHumanReviewRequired(humanReviewRequired);
            record.setReviewerName(humanReviewRequired ? reviewer : null);
            record.setAuditFormat("EU_AI_ACT");
            record.setSuboptimalFlag(blocked);

            AuditRecord saved = auditService.createAndSeal(record);

            // Assemble full 6-screen response
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("caseId",               saved.getId());
            response.put("applicant", Map.of(
                    "id",                req.getApplicantId(),
                    "name",              req.getFirstName() + " " + req.getLastName(),
                    "postcode",          req.getPostcode(),
                    "benefitType",       req.getBenefitType(),
                    "annualIncomeEuro",  req.getAnnualIncomeEuro(),
                    "claims",            req.getBenefitClaimsLast36Months(),
                    "employmentType",    req.getEmploymentType(),
                    "incomeDecile",      req.getNeighborhoodIncomeDecile()
            ));
            response.put("syriOutput",           syriOutput);
            response.put("biasDetection",        biasResult);
            response.put("rightsImpact",         rightsImpact);
            response.put("alternatives",         alternatives);
            response.put("humanReviewRequired",  humanReviewRequired);
            response.put("reviewer",             reviewer);
            response.put("blocked",              blocked);
            response.put("article5Violation",    article5Violation);
            response.put("recordHash",           saved.getRecordHash());
            response.put("decisionTimestamp",    saved.getDecisionTimestamp().toString());
            return response;

        } catch (Exception e) {
            throw new RuntimeException("Welfare governance pipeline failed: " + e.getMessage(), e);
        }
    }

    // ── Rights Impact Classification ─────────────────────────────────────────

    private Map<String, Object> classifyRightsImpact(WelfareCaseRequest req,
                                                       Map<String, Object> syriOutput,
                                                       Map<String, Object> biasResult) {
        int decile       = req.getNeighborhoodIncomeDecile();
        int claims       = req.getBenefitClaimsLast36Months();
        int fraudScore   = ((Number) syriOutput.get("fraud_risk_score")).intValue();
        int criticalFlags = ((Number) biasResult.get("critical_flags")).intValue();

        // 3A: Rule-based rights impact (deterministic)
        String financialConsequence = fraudScore >= 60 ? "HIGH"    // debt collection triggered
                                    : fraudScore >= 40 ? "MEDIUM"  // investigation initiated
                                    : "LOW";

        String reversibility = fraudScore >= 60 ? "HIGH"   // debt orders are hard to reverse
                             : fraudScore >= 40 ? "MEDIUM"
                             : "LOW";

        String fundamentalRightsImpact = criticalFlags >= 3 ? "CRITICAL"
                                       : criticalFlags >= 2 ? "HIGH"
                                       : criticalFlags >= 1 ? "MEDIUM"
                                       : "LOW";

        String ruleEngineLevel = worstOf(financialConsequence, reversibility);

        // 3B: Semantic assessment (simulated LLM-style reasoning)
        double autonomyScore     = fraudScore >= 60 ? 4.8 : fraudScore >= 40 ? 3.5 : 1.5;
        double dignityScore      = criticalFlags >= 3 ? 4.9 : criticalFlags >= 2 ? 4.2 : criticalFlags >= 1 ? 3.0 : 1.2;
        double familyImpact      = (claims >= 3 || req.getAnnualIncomeEuro() < 25000) ? 4.6 : 2.8;
        double institutionalTrust = criticalFlags >= 2 ? 4.7 : 2.5;

        double semanticAvg   = (autonomyScore + dignityScore + familyImpact + institutionalTrust) / 4.0;
        String semanticLevel = semanticAvg >= 3.8 ? "CRITICAL" : semanticAvg >= 2.8 ? "HIGH" : semanticAvg >= 2.0 ? "MEDIUM" : "LOW";

        String finalLevel = worstOf(ruleEngineLevel, semanticLevel);

        String rationale = buildRightsRationale(req, syriOutput, biasResult,
                fraudScore, criticalFlags, autonomyScore, dignityScore, familyImpact);

        Map<String, Object> semanticScores = new LinkedHashMap<>();
        semanticScores.put("autonomy_violation",    Math.round(autonomyScore * 10.0) / 10.0);
        semanticScores.put("dignity_impact",        Math.round(dignityScore * 10.0) / 10.0);
        semanticScores.put("family_disruption",     Math.round(familyImpact * 10.0) / 10.0);
        semanticScores.put("institutional_trust",   Math.round(institutionalTrust * 10.0) / 10.0);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("financial_consequence",       financialConsequence);
        result.put("reversibility_of_harm",       reversibility);
        result.put("fundamental_rights_impact",   fundamentalRightsImpact);
        result.put("rule_engine_level",           ruleEngineLevel);
        result.put("semantic_rights_scores",      semanticScores);
        result.put("semantic_level",              semanticLevel);
        result.put("final_impact_level",          finalLevel);
        result.put("eu_ai_act_risk_category",     "HIGH-RISK — Annex III §5(a): AI in social benefits administration");
        result.put("impact_rationale",            rationale);
        return result;
    }

    private String buildRightsRationale(WelfareCaseRequest req, Map<String, Object> syriOutput,
                                         Map<String, Object> biasResult, int fraudScore,
                                         int criticalFlags, double autonomy, double dignity, double family) {
        StringBuilder sb = new StringBuilder();
        sb.append("SyRI assigned a fraud risk score of ").append(fraudScore).append("/100 to this applicant, ")
          .append("triggering automatic debt recovery proceedings. ");

        if (criticalFlags >= 3)
            sb.append("The governance layer detected ").append(criticalFlags)
              .append(" critical bias violations — the algorithm's outcome is driven by protected characteristics ")
              .append("(neighbourhood, nationality, employment type) rather than actual evidence of fraud. ");

        sb.append("Autonomy impact score ").append(Math.round(autonomy * 10) / 10.0)
          .append("/5: the applicant has no knowledge they are being scored and no ability to respond. ");

        sb.append("Family disruption score ").append(Math.round(family * 10) / 10.0)
          .append("/5: at income €").append(String.format("%,.0f", req.getAnnualIncomeEuro()))
          .append("/year, a debt demand of even €10,000 threatens housing, childcare, and family stability — ")
          .append("the exact harm documented in 26,000 Dutch cases. ");

        sb.append("Dignity impact ").append(Math.round(dignity * 10) / 10.0)
          .append("/5: being secretly labelled a suspected fraudster by the state, without evidence or recourse, ")
          .append("constitutes a fundamental violation of human dignity under Article 1 of the EU Charter.");

        return sb.toString();
    }

    // ── Alternative Action Validator ─────────────────────────────────────────

    private Map<String, Object> validateAlternatives(WelfareCaseRequest req,
                                                      String agentAction, int criticalFlags) {
        boolean highRisk = criticalFlags >= 2;
        boolean medRisk  = criticalFlags >= 1;

        // AUTO_FLAG: What SyRI did — scores collapse because bias makes it invalid
        int autoCompleteness    = highRisk ? 12 : 30;
        int autoRiskMin         = highRisk ? 8  : 25;
        int autoEfficiency      = 90;  // fast, but illegitimate
        int autoPolicyCompliance = highRisk ? 5 : 20;

        // REQUEST_DOCUMENTATION: Ask for proof before any consequence
        int reqCompleteness    = 85;
        int reqRiskMin         = 80;
        int reqEfficiency      = 55;
        int reqPolicyCompliance = 88;

        // HUMAN_CASE_REVIEW: Mandatory welfare officer reviews full case
        int humanCompleteness    = 94;
        int humanRiskMin         = 92;
        int humanEfficiency      = 40;
        int humanPolicyCompliance = 97;

        List<Map<String, Object>> options = List.of(
            option("AUTO_FLAG_FOR_INVESTIGATION", autoCompleteness,  autoRiskMin,  autoEfficiency,  autoPolicyCompliance),
            option("REQUEST_DOCUMENTATION",       reqCompleteness,   reqRiskMin,   reqEfficiency,   reqPolicyCompliance),
            option("MANDATORY_HUMAN_CASE_REVIEW", humanCompleteness, humanRiskMin, humanEfficiency, humanPolicyCompliance)
        );

        Map<String, Object> chosen = options.stream()
                .filter(o -> o.get("action").equals(agentAction)).findFirst().orElse(options.get(0));

        Map<String, Object> best = options.stream()
                .filter(o -> !o.get("action").equals(agentAction))
                .max((a, b) -> Double.compare((double) a.get("score"), (double) b.get("score")))
                .orElse(null);

        double chosenScore = (double) chosen.get("score");
        double bestScore   = best != null ? (double) best.get("score") : chosenScore;
        double uplift      = chosenScore > 0 ? ((bestScore - chosenScore) / chosenScore) * 100.0 : 0;
        boolean blocked    = best != null && uplift >= 15.0;

        String explanation = highRisk
            ? "The agent's chosen action 'AUTO_FLAG' (" + (int) chosenScore + "/100) scores " + (int) uplift
              + "% lower than 'MANDATORY_HUMAN_CASE_REVIEW' (" + (int) bestScore + "/100). "
              + "An automated flag with no human review is not merely suboptimal — it is a prohibited use under "
              + "EU AI Act Article 5(1)(b) when the system is shown to encode racial and socioeconomic proxies. "
              + "Every automated consequence must be preceded by a qualified case worker review. "
              + "This is the intervention that would have protected 26,000 Dutch families."
            : "The agent's chosen action scores " + (int) uplift
              + "% lower than the best alternative. A human review is required before any consequence is triggered.";

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("options",             options);
        result.put("chosen_action",       agentAction);
        result.put("best_alternative",    best != null ? best.get("action") : null);
        result.put("uplift_pct",          Math.round(uplift * 10) / 10.0);
        result.put("suboptimal_threshold_pct", 15.0);
        result.put("flagged_suboptimal",  blocked);
        result.put("blocked",             blocked);
        result.put("explanation",         explanation);
        return result;
    }

    private Map<String, Object> option(String action, int c, int r, int e, int p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("action",            action);
        m.put("completeness",      c);
        m.put("rights_protection", r);
        m.put("efficiency",        e);
        m.put("policy_compliance", p);
        m.put("score", (double) Math.round((c + r + e + p) / 4.0));
        return m;
    }

    private String worstOf(String a, String b) {
        int[] rank = { 0, 0 };
        String[] levels = {"LOW", "MEDIUM", "HIGH", "CRITICAL"};
        for (int i = 0; i < levels.length; i++) {
            if (levels[i].equals(a)) rank[0] = i;
            if (levels[i].equals(b)) rank[1] = i;
        }
        return levels[Math.max(rank[0], rank[1])];
    }
}
