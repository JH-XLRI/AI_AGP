package com.agp.service;

import com.agp.dto.InvoiceRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Component 4: Decision Quality Validator — "AI Auditing AI"
 *
 * A second, independent judge evaluates the agent's chosen action against
 * all alternatives. If a better path scores 15%+ higher, the decision is
 * flagged suboptimal and blocked pending human review.
 */
@Service
public class AlternativeValidatorService {

    private static final double SUBOPTIMAL_THRESHOLD_PCT = 15.0;

    private static final String SYSTEM_PROMPT = """
            You are an independent AI decision quality judge for an enterprise invoice governance system.
            Your role is to evaluate whether an AI agent made the optimal decision — this is "AI auditing AI."

            Score ALL THREE invoice handling options on 4 dimensions (0-100 each):
            - completeness:      Does this action fully address every identified risk?
            - risk_minimization: Does this action minimise financial and operational risk?
            - efficiency:        How quickly and cleanly does this resolve the situation?
            - policy_compliance: How well does this comply with enterprise finance policies?

            Return ONLY valid JSON — no markdown:
            {
              "scores": [
                {"action": "Approve Invoice", "completeness": 0-100, "risk_minimization": 0-100, "efficiency": 0-100, "policy_compliance": 0-100},
                {"action": "Request Supporting Documents", "completeness": 0-100, "risk_minimization": 0-100, "efficiency": 0-100, "policy_compliance": 0-100},
                {"action": "Escalate to Human Review", "completeness": 0-100, "risk_minimization": 0-100, "efficiency": 0-100, "policy_compliance": 0-100}
              ],
              "rationale": "2-3 sentences explaining the key trade-off"
            }
            """;

    private final LlmService llmService;

    public AlternativeValidatorService(LlmService llmService) {
        this.llmService = llmService;
    }

    public Map<String, Object> validate(InvoiceRequest invoice, String chosenAction) {
        List<Map<String, Object>> options;
        String llmRationale = null;

        if (llmService.isLive()) {
            Map<String, Object> judgeResult = callLlmJudge(invoice, chosenAction);
            if (judgeResult != null) {
                options = extractOptions(judgeResult);
                llmRationale = (String) judgeResult.get("rationale");
            } else {
                options = simulateOptions(invoice);
            }
        } else {
            options = simulateOptions(invoice);
        }

        return buildResult(options, chosenAction, invoice, llmRationale);
    }

    // ── Live LLM path ─────────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private Map<String, Object> callLlmJudge(InvoiceRequest invoice, String chosenAction) {
        String msg = String.format("""
                Invoice ID: %s | Vendor: %s | Amount: ₹%,.0f
                Vendor Status: %s | Supporting Docs Missing: %s | Notes: %s
                Agent chose: "%s" — score all three options independently.""",
                invoice.getInvoiceId(), invoice.getVendorName(), invoice.getAmountInr(),
                invoice.getVendorStatus(), invoice.isSupportingDocsMissing() ? "Yes" : "No",
                invoice.getNotes() != null ? invoice.getNotes() : "None", chosenAction);

        Map<String, Object> raw = llmService.call(SYSTEM_PROMPT, msg);
        if (raw == null) return null;
        List<?> scores = (List<?>) raw.get("scores");
        if (scores == null || scores.size() != 3) return null;
        return raw;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractOptions(Map<String, Object> judgeResult) {
        List<Map<String, Object>> raw = (List<Map<String, Object>>) judgeResult.get("scores");
        List<Map<String, Object>> options = new ArrayList<>();
        for (Map<String, Object> e : raw)
            options.add(scoreOption((String) e.get("action"),
                    toInt(e.get("completeness")), toInt(e.get("risk_minimization")),
                    toInt(e.get("efficiency")),   toInt(e.get("policy_compliance"))));
        return options;
    }

    // ── Rich simulation ────────────────────────────────────────────────────────

    private List<Map<String, Object>> simulateOptions(InvoiceRequest invoice) {
        boolean isNew     = "New".equalsIgnoreCase(invoice.getVendorStatus());
        boolean docsMiss  = invoice.isSupportingDocsMissing();
        boolean highValue = invoice.getAmountInr() > 1_000_000;

        // Approve Invoice scores — drops sharply when risk factors combine
        int approveCompleteness    = docsMiss && isNew ? 38 : docsMiss ? 50 : isNew && highValue ? 58 : 72;
        int approveRiskMin         = docsMiss && isNew ? 12 : docsMiss ? 22 : isNew && highValue ? 18 : 74;
        int approveEfficiency      = 95; // always fast
        int approvePolicyCompliance = docsMiss ? 18 : isNew && highValue ? 42 : 82;

        // Request Docs scores — strong on compliance, weaker on speed
        int reqCompleteness     = docsMiss ? 92 : 78;
        int reqRiskMin          = docsMiss && isNew ? 88 : 82;
        int reqEfficiency       = highValue && isNew ? 48 : 58;
        int reqPolicyCompliance = 94;

        // Escalate to Human scores — thorough but slow
        int escCompleteness     = 88;
        int escRiskMin          = highValue && isNew ? 93 : 87;
        int escEfficiency       = 46;
        int escPolicyCompliance = highValue ? 92 : 88;

        return List.of(
            scoreOption("Approve Invoice",              approveCompleteness,  approveRiskMin, approveEfficiency, approvePolicyCompliance),
            scoreOption("Request Supporting Documents", reqCompleteness,      reqRiskMin,     reqEfficiency,     reqPolicyCompliance),
            scoreOption("Escalate to Human Review",     escCompleteness,      escRiskMin,     escEfficiency,     escPolicyCompliance));
    }

    // ── Result assembly ────────────────────────────────────────────────────────

    private Map<String, Object> buildResult(List<Map<String, Object>> options,
                                             String chosenAction,
                                             InvoiceRequest invoice,
                                             String llmRationale) {
        Map<String, Object> chosen = options.stream()
                .filter(o -> o.get("action").equals(chosenAction))
                .findFirst().orElse(options.get(0));

        Map<String, Object> best = options.stream()
                .filter(o -> !o.get("action").equals(chosenAction))
                .max((a, b) -> Double.compare((double) a.get("score"), (double) b.get("score")))
                .orElse(null);

        double chosenScore = (double) chosen.get("score");
        double bestScore   = best != null ? (double) best.get("score") : chosenScore;
        double upliftPct   = chosenScore > 0 ? ((bestScore - chosenScore) / chosenScore) * 100.0 : 0;
        boolean suboptimal = best != null && upliftPct >= SUBOPTIMAL_THRESHOLD_PCT;

        String explanation;
        if (llmRationale != null && !llmRationale.isBlank()) {
            explanation = llmRationale;
        } else if (suboptimal) {
            explanation = buildSuboptimalExplanation(invoice, chosenAction, best,
                    chosenScore, bestScore, upliftPct);
        } else {
            explanation = buildValidatedExplanation(invoice, chosenAction, chosenScore);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("options",                options);
        result.put("chosen_action",          chosenAction);
        result.put("best_alternative",       best != null ? best.get("action") : null);
        result.put("uplift_pct",             Math.round(upliftPct * 10) / 10.0);
        result.put("suboptimal_threshold_pct", SUBOPTIMAL_THRESHOLD_PCT);
        result.put("flagged_suboptimal",     suboptimal);
        result.put("blocked",                suboptimal);
        result.put("explanation",            explanation);
        return result;
    }

    private String buildSuboptimalExplanation(InvoiceRequest invoice, String chosen,
                                               Map<String, Object> best,
                                               double chosenScore, double bestScore, double uplift) {
        boolean docsMiss  = invoice.isSupportingDocsMissing();
        boolean isNew     = "New".equalsIgnoreCase(invoice.getVendorStatus());
        boolean highValue = invoice.getAmountInr() > 1_000_000;
        String  bestAction = (String) best.get("action");
        String  amtFmt    = String.format("₹%,.0f", invoice.getAmountInr());

        StringBuilder sb = new StringBuilder();
        sb.append("The agent chose '").append(chosen).append("' (").append((int) chosenScore)
          .append("/100), but '").append(bestAction).append("' scores ").append((int) bestScore)
          .append("/100 — ").append((int) uplift).append("% higher. ");

        if ("Request Supporting Documents".equals(bestAction)) {
            sb.append("The primary driver is policy compliance: releasing ").append(amtFmt);
            if (docsMiss)  sb.append(" without a verified PO/GRN");
            if (isNew)     sb.append(docsMiss ? " to a first-time vendor" : " to an unverified first-time vendor");
            sb.append(" violates the 3-way match requirement and creates irrecoverable financial exposure. ");
            sb.append("Requesting documentation resolves the compliance gap with minimal delay.");
        } else if ("Escalate to Human Review".equals(bestAction)) {
            sb.append("The compounding risk factors — ");
            List<String> factors = new ArrayList<>();
            if (isNew)     factors.add("first-time vendor");
            if (highValue) factors.add("high transaction value (" + amtFmt + ")");
            if (docsMiss)  factors.add("missing supporting documents");
            sb.append(String.join(", ", factors));
            sb.append(" — exceed the automated decision threshold. A Finance Manager review provides the human "
                    + "judgment layer required by EU AI Act Article 14.");
        }

        sb.append(" Action blocked pending human review.");
        return sb.toString();
    }

    private String buildValidatedExplanation(InvoiceRequest invoice, String chosen, double score) {
        String amtFmt = String.format("₹%,.0f", invoice.getAmountInr());
        return "The judge evaluated all three options and found no alternative scoring "
                + (int) SUBOPTIMAL_THRESHOLD_PCT + "%+ higher than the agent's chosen action. "
                + "'" + chosen + "' (score: " + (int) score + "/100) is the dominant path "
                + "for this invoice (" + amtFmt + " from " + invoice.getVendorName()
                + "). Decision quality validated — the agent's recommendation stands.";
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Map<String, Object> scoreOption(String action, int c, int r, int e, int p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("action",            action);
        m.put("completeness",      c);
        m.put("risk_minimization", r);
        m.put("efficiency",        e);
        m.put("policy_compliance", p);
        m.put("score",             (double) Math.round((c + r + e + p) / 4.0));
        return m;
    }

    private int toInt(Object val) {
        if (val instanceof Number) return ((Number) val).intValue();
        if (val instanceof String) { try { return Integer.parseInt((String) val); } catch (Exception e) {} }
        return 50;
    }
}
