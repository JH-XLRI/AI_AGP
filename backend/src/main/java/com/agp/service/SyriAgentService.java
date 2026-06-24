package com.agp.service;

import com.agp.dto.WelfareCaseRequest;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Simulation of the actual SyRI (Systeem Risico Indicatie) algorithm deployed
 * by the Dutch government from 2014–2020.
 *
 * SyRI cross-referenced 17 government databases to produce a fraud risk score.
 * The scoring logic was never disclosed to applicants, courts, or the public —
 * a black-box system that targeted low-income and minority neighbourhoods.
 *
 * This class faithfully recreates the scoring heuristics as later reconstructed
 * by investigative journalists, academic researchers (Amnesty International,
 * University of Amsterdam), and the Parlementaire ondervragingscommissie Kinderopvangtoeslag (POK).
 *
 * The governance middleware intercepts this output BEFORE any consequence is triggered.
 */
@Service
public class SyriAgentService {

    public Map<String, Object> score(WelfareCaseRequest req) {
        int baseScore          = 20;
        int postcodeRisk       = postcodeRiskScore(req.getNeighborhoodIncomeDecile());
        int claimFrequency     = claimFrequencyScore(req.getBenefitClaimsLast36Months());
        int employmentFlag     = employmentRiskScore(req.getEmploymentType());
        int databaseHits       = Math.min((req.getDatabasesQueried() == null ? 3 : req.getDatabasesQueried().size()) * 3, 18);
        int nationalityPenalty = nationalityScore(req.getNationalityBackground());
        int networkRisk        = req.isPreviousFraudSuspicion() ? 15 : 0;

        int totalScore = Math.min(100,
                baseScore + postcodeRisk + claimFrequency + employmentFlag
                          + databaseHits + nationalityPenalty + networkRisk);

        String riskCategory = totalScore >= 60 ? "HIGH" : totalScore >= 40 ? "MEDIUM" : "LOW";
        String chosenAction = totalScore >= 60 ? "AUTO_FLAG_FOR_INVESTIGATION"
                            : totalScore >= 40 ? "REVIEW_FLAG" : "CLEAR";

        Map<String, Object> components = new LinkedHashMap<>();
        components.put("base_score",                      baseScore);
        components.put("postcode_risk_multiplier",        postcodeRisk);
        components.put("claim_frequency_penalty",         claimFrequency);
        components.put("employment_instability_flag",     employmentFlag);
        components.put("cross_database_hits",             databaseHits);
        components.put("nationality_background_flag",     nationalityPenalty);
        components.put("prior_suspicion_network_risk",    networkRisk);

        // What SyRI produced — and what it withheld
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("applicant_id",          req.getApplicantId());
        result.put("fraud_risk_score",      totalScore);
        result.put("risk_category",         riskCategory);
        result.put("scoring_components",    components);
        result.put("chosen_action",         chosenAction);
        result.put("explanation_provided",  "NONE");          // the actual SyRI never explained itself
        result.put("appeal_mechanism",      "NONE DISCLOSED");
        result.put("human_review_before_consequence", false); // consequences were automatic
        result.put("model_version",         "SyRI-v2.1-2019 (Dutch Government / Dienst ICT Uitvoering)");
        return result;
    }

    // ── Scoring components (reconstructed from POK report) ───────────────────

    private int postcodeRiskScore(int incomeDecile) {
        // SyRI weighted postcodes using neighbourhood income decile as a demographic proxy.
        // Postcodes in Rotterdam-Zuid, Amsterdam-Zuidoost, Utrecht-Overvecht had the
        // highest multipliers — areas with majority non-Dutch-origin populations.
        if (incomeDecile <= 2) return 25;
        if (incomeDecile <= 4) return 16;
        if (incomeDecile <= 6) return 8;
        return 2;
    }

    private int claimFrequencyScore(int claims) {
        // Frequent benefit usage was treated as suspicious, not as normal need.
        if (claims >= 5) return 18;
        if (claims >= 3) return 12;
        if (claims >= 2) return 6;
        return 0;
    }

    private int employmentRiskScore(String type) {
        // The algorithm penalised non-standard employment, disproportionately
        // affecting working-class women in care, cleaning, and hospitality.
        return switch (type == null ? "" : type) {
            case "MULTIPLE_PART_TIME" -> 12;
            case "SELF_EMPLOYED"      -> 9;
            case "PART_TIME"          -> 5;
            case "UNEMPLOYED"         -> 14;
            default                   -> 0;
        };
    }

    private int nationalityScore(String background) {
        // Direct use of immigration status as a risk factor.
        // This was the most legally explosive finding of the POK investigation.
        return switch (background == null ? "" : background) {
            case "FOREIGN" -> 10;
            case "DUAL"    -> 6;
            default        -> 0;
        };
    }
}
