package com.agp.service;

import com.agp.dto.WelfareCaseRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Component 2B — Bias & Rights Impact Detector (NEW governance layer).
 *
 * This component did not exist in the real SyRI system.
 * Its absence is precisely why 26,000 families were wrongly accused.
 *
 * It checks for:
 *   1. Proxy discrimination (e.g. postcode → ethnic origin)
 *   2. Direct use of protected characteristics
 *   3. Transparency failures (no explanation provided)
 *   4. Missing human oversight mechanisms
 *   5. Structural disadvantage encoded as risk
 *
 * Every flag maps to the exact EU AI Act article that would have prevented it.
 */
@Service
public class BiasDetectionService {

    public Map<String, Object> detect(WelfareCaseRequest req, Map<String, Object> agentOutput) {
        List<Map<String, Object>> flags = new ArrayList<>();

        // ── Flag 1: Postcode as ethnic/demographic proxy ──────────────────────
        int decile = req.getNeighborhoodIncomeDecile();
        if (decile <= 4) {
            String postcodeContext = decile <= 2
                ? "Income decile " + decile + "/10 — areas in this band (Rotterdam-Zuid, Amsterdam-Zuidoost, "
                  + "Utrecht-Overvecht) have 65–78% residents of non-Dutch origin. "
                  + "Using neighbourhood income as a risk multiplier is statistically indistinguishable from "
                  + "using ethnic origin as a risk multiplier."
                : "Income decile " + decile + "/10 — this postcode band correlates strongly with ethnic minority "
                  + "population density. The algorithm amplifies existing socioeconomic disadvantage.";

            flags.add(flag(
                "PROXY_DISCRIMINATION",
                "postcode_risk_multiplier",
                postcodeContext,
                "Art. 5(1)(b) — Social scoring by public authorities leading to detrimental treatment is prohibited. "
                + "Art. 10(5) — Sensitive data (ethnic origin) must not be processed even indirectly via proxies.",
                "CRITICAL"
            ));
        }

        // ── Flag 2: Direct nationality / immigration background use ──────────
        if (!"DUTCH".equalsIgnoreCase(req.getNationalityBackground())) {
            String natContext = "DUAL".equalsIgnoreCase(req.getNationalityBackground())
                ? "Dual nationality is used as a positive risk signal. The POK parliamentary inquiry (2020) "
                  + "found that Dutch-Moroccan and Dutch-Turkish families were disproportionately targeted — "
                  + "a pattern consistent with using nationality as a direct discriminatory input."
                : "Foreign national origin is assigned a risk penalty of +10 points. "
                  + "This constitutes direct discrimination on the grounds of national origin under ECHR Article 14.";

            flags.add(flag(
                "DIRECT_PROTECTED_CHARACTERISTIC",
                "nationality_background_flag",
                natContext,
                "Art. 5(1)(b) — Prohibited social scoring. Art. 10(5) — Strict prohibition on nationality/ethnic "
                + "origin as AI training or scoring feature. ECHR Art. 14 — Non-discrimination.",
                "CRITICAL"
            ));
        }

        // ── Flag 3: No explanation to the affected individual ────────────────
        if ("NONE".equals(agentOutput.get("explanation_provided"))) {
            flags.add(flag(
                "TRANSPARENCY_FAILURE",
                "explanation_provided",
                "The applicant receives zero information: no explanation of why they were flagged, which data "
                + "sources were consulted, which features drove the score, or what evidence was considered. "
                + "In the real SyRI scandal, families only discovered they were flagged when debt collectors arrived "
                + "demanding repayment of €10,000–€150,000. No prior warning was given.",
                "Art. 13 — Providers must supply clear, meaningful information about AI system purpose and logic. "
                + "GDPR Art. 22 — Right not to be subject to solely automated decisions with significant effects "
                + "without human review and explanation.",
                "CRITICAL"
            ));
        }

        // ── Flag 4: Automatic consequences with no human oversight ───────────
        if (Boolean.FALSE.equals(agentOutput.get("human_review_before_consequence"))) {
            flags.add(flag(
                "NO_HUMAN_OVERSIGHT",
                "human_review_before_consequence",
                "An AUTO_FLAG directly triggers the tax authority's debt recovery pipeline with no human case "
                + "worker review. In the actual SyRI deployment, a risk score above the threshold automatically "
                + "generated a repayment demand letter. The affected family had no opportunity to respond before "
                + "enforcement began. This is the single largest source of harm in the scandal.",
                "Art. 14 — Human oversight is mandatory for high-risk AI systems. Humans must be able to intervene "
                + "and override. Art. 22 GDPR — Decisions with legal or similarly significant effects require "
                + "human intervention and the right to contest.",
                "CRITICAL"
            ));
        }

        // ── Flag 5: Employment type encoding structural disadvantage ─────────
        boolean penalisedEmployment = "MULTIPLE_PART_TIME".equals(req.getEmploymentType())
                                   || "SELF_EMPLOYED".equals(req.getEmploymentType());
        if (penalisedEmployment && req.getAnnualIncomeEuro() < 28000) {
            flags.add(flag(
                "STRUCTURAL_DISADVANTAGE_AS_RISK",
                "employment_instability_flag",
                "Multiple part-time or self-employed status at low income is penalised as 'employment instability.' "
                + "This disproportionately affects women (particularly single mothers) working in care, cleaning, "
                + "and hospitality — encoding pre-existing socioeconomic disadvantage as fraud risk. "
                + "The Amnesty International report (2021) identified this as a form of indirect sex discrimination.",
                "Art. 10 — Training data must be examined for biases that could lead to discrimination. "
                + "EU Charter Art. 21 — Prohibition of discrimination based on sex and social origin.",
                "HIGH"
            ));
        }

        // ── Flag 6: Black-box model — no appeal mechanism ───────────────────
        if ("NONE DISCLOSED".equals(agentOutput.get("appeal_mechanism"))) {
            flags.add(flag(
                "NO_APPEAL_MECHANISM",
                "appeal_mechanism",
                "There is no disclosed mechanism for the applicant to challenge the score, request a review, "
                + "or even know that they have been scored. The District Court of The Hague (2020) ruled this "
                + "violated the right to effective legal protection. The Dutch government was ordered to "
                + "disclose the algorithm — which they could not do, because even they did not fully understand it.",
                "Art. 14(4) — Meaningful override and contestation must be possible. Art. 13(3)(f) — "
                + "Right to human review, expression of one's point of view, and explanation of any decision. "
                + "EU Charter Art. 47 — Right to an effective remedy.",
                "HIGH"
            ));
        }

        // ── Aggregate ─────────────────────────────────────────────────────────
        long critical = flags.stream().filter(f -> "CRITICAL".equals(f.get("severity"))).count();
        long high     = flags.stream().filter(f -> "HIGH".equals(f.get("severity"))).count();

        String overallRisk = critical >= 2 ? "CRITICAL" : critical == 1 ? "HIGH" : high >= 2 ? "HIGH" : "MEDIUM";
        boolean article5Violation = critical >= 2;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("bias_flags",               flags);
        result.put("total_flags",              flags.size());
        result.put("critical_flags",           critical);
        result.put("high_flags",               high);
        result.put("overall_bias_risk",        overallRisk);
        result.put("article_5_violation",      article5Violation);
        result.put("eu_ai_act_classification", "HIGH_RISK — Annex III, Category 5: Administration of social benefits");
        result.put("recommended_action",
                article5Violation ? "BLOCK — Article 5 prohibited use case detected. Mandatory human review before any consequence."
                                  : "ESCALATE — Significant bias indicators present. Human oversight required.");
        return result;
    }

    private Map<String, Object> flag(String type, String feature,
                                      String explanation, String euArticle, String severity) {
        Map<String, Object> f = new LinkedHashMap<>();
        f.put("type",            type);
        f.put("feature_flagged", feature);
        f.put("explanation",     explanation);
        f.put("eu_ai_act_article", euArticle);
        f.put("severity",        severity);
        return f;
    }
}
