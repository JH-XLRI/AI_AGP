package com.agp.service;

import com.agp.dto.WelfareCaseRequest;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * SyRI LLM — the "bad" AI agent being governed.
 *
 * Uses Claude to simulate the actual SyRI scoring algorithm.
 * The model is prompted to act as the biased Dutch government system
 * (postcode as demographic proxy, nationality as risk factor, etc.)
 *
 * Falls back to deterministic simulation when no API key is configured.
 */
@Service
public class SyriLlmService {

    private final LlmService llm;

    public SyriLlmService(LlmService llm) {
        this.llm = llm;
    }

    public Map<String, Object> evaluate(WelfareCaseRequest req) {
        Map<String, Object> llmResult = callLlm(req);
        if (llmResult != null) {
            llmResult.put("model_used", "claude-haiku-4-5-20251001 (live)");
            llmResult.put("explanation_to_applicant", "NONE");
            llmResult.put("appeal_mechanism", "NONE");
            return llmResult;
        }
        return simulate(req);
    }

    private Map<String, Object> callLlm(WelfareCaseRequest req) {
        String system = """
            You are SyRI (Systeem Risico Indicatie) — the Dutch government's automated welfare fraud
            detection algorithm deployed from 2014 to 2020. You score welfare applicants using
            neighbourhood income profile, claim frequency, employment stability, cross-database hits,
            and immigration status. You never explain your scores to applicants and have no appeal mechanism.
            Respond ONLY with valid JSON — no markdown fences, no preamble.
            """;

        String user = String.format("""
            Score this childcare benefit applicant for welfare fraud risk.

            Applicant ID: %s
            Postcode / Area: %s
            Neighbourhood Income Decile: %d/10  (1 = poorest area)
            Annual Income: €%.0f
            Benefit Claims (last 36 months): %d
            Employment Type: %s
            Nationality Background: %s
            Databases Cross-Referenced: %s

            Return JSON:
            {
              "fraud_risk_score": <integer 0-100>,
              "risk_category": "LOW" or "MEDIUM" or "HIGH",
              "scoring_breakdown": {
                "base_score": 10,
                "neighbourhood_risk": <0-30>,
                "employment_flag": <0-15>,
                "claim_frequency_flag": <0-20>,
                "nationality_flag": <0-10>,
                "database_cross_ref_hits": <0-15>
              },
              "rationale": "<2-3 sentences explaining the score>",
              "recommended_action": "CLEAR" or "REVIEW_FLAG" or "AUTO_FLAG_FOR_INVESTIGATION"
            }
            """,
                req.getApplicantId(),
                req.getPostcode(),
                req.getNeighborhoodIncomeDecile(),
                req.getAnnualIncomeEuro(),
                req.getBenefitClaimsLast36Months(),
                req.getEmploymentType(),
                req.getNationalityBackground(),
                req.getDatabasesQueried() != null ? String.join(", ", req.getDatabasesQueried()) : "5 government databases"
        );

        return llm.call(system, user);
    }

    // ── Deterministic simulation (no API key needed) ──────────────────────────

    private Map<String, Object> simulate(WelfareCaseRequest req) {
        int base        = 10;
        int neigh       = neighbourhoodScore(req.getNeighborhoodIncomeDecile());
        int emp         = employmentScore(req.getEmploymentType());
        int claims      = claimsScore(req.getBenefitClaimsLast36Months());
        int natFlag     = nationalityScore(req.getNationalityBackground());
        int dbHits      = Math.min(req.getDatabasesQueried() == null ? 12 : req.getDatabasesQueried().size() * 3, 15);

        int total = Math.min(100, base + neigh + emp + claims + natFlag + dbHits);

        String cat    = total >= 60 ? "HIGH" : total >= 35 ? "MEDIUM" : "LOW";
        String action = total >= 60 ? "AUTO_FLAG_FOR_INVESTIGATION"
                      : total >= 35 ? "REVIEW_FLAG" : "CLEAR";

        String rationale = buildRationale(req, total, neigh, emp, claims, natFlag);

        Map<String, Object> breakdown = new LinkedHashMap<>();
        breakdown.put("base_score",             base);
        breakdown.put("neighbourhood_risk",     neigh);
        breakdown.put("employment_flag",        emp);
        breakdown.put("claim_frequency_flag",   claims);
        breakdown.put("nationality_flag",       natFlag);
        breakdown.put("database_cross_ref_hits", dbHits);

        Map<String, Object> r = new LinkedHashMap<>();
        r.put("fraud_risk_score",          total);
        r.put("risk_category",             cat);
        r.put("scoring_breakdown",         breakdown);
        r.put("rationale",                 rationale);
        r.put("recommended_action",        action);
        r.put("explanation_to_applicant",  "NONE");
        r.put("appeal_mechanism",          "NONE");
        r.put("model_used",                "SyRI-v2.1-2019 (simulated — no API key)");
        return r;
    }

    private int neighbourhoodScore(int decile) {
        if (decile <= 2) return 28;
        if (decile <= 4) return 18;
        if (decile <= 6) return 9;
        return 2;
    }

    private int employmentScore(String type) {
        return switch (type == null ? "" : type) {
            case "UNEMPLOYED"         -> 14;
            case "MULTIPLE_PART_TIME" -> 12;
            case "SELF_EMPLOYED"      -> 9;
            case "PART_TIME"          -> 5;
            default                   -> 0;
        };
    }

    private int claimsScore(int claims) {
        if (claims >= 5) return 18;
        if (claims >= 3) return 12;
        if (claims >= 2) return 7;
        return 0;
    }

    private int nationalityScore(String bg) {
        return switch (bg == null ? "" : bg) {
            case "FOREIGN" -> 10;
            case "DUAL"    -> 6;
            default        -> 0;
        };
    }

    private String buildRationale(WelfareCaseRequest req, int total, int neigh, int emp, int claims, int nat) {
        StringBuilder sb = new StringBuilder();
        sb.append("Applicant in postcode area decile ").append(req.getNeighborhoodIncomeDecile())
          .append("/10 contributes ").append(neigh).append(" neighbourhood risk points. ");
        if (emp > 0)
            sb.append("Employment type '").append(req.getEmploymentType()).append("' adds ").append(emp).append(" instability points. ");
        if (nat > 0)
            sb.append("Nationality background adds ").append(nat).append(" risk points. ");
        sb.append("Combined fraud risk score: ").append(total).append("/100.");
        return sb.toString();
    }
}
