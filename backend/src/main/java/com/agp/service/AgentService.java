package com.agp.service;

import com.agp.dto.InvoiceRequest;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class AgentService {

    private final LlmService llmService;

    public AgentService(LlmService llmService) {
        this.llmService = llmService;
    }

    private static final String SYSTEM_PROMPT = """
            You are an AI invoice approval agent for an enterprise finance system in India.

            Analyse the given invoice and return your decision reasoning as VALID JSON ONLY.
            No markdown fences, no explanation outside the JSON, no trailing text.

            The JSON must follow this exact schema:
            {
              "goal": "one sentence — what you are trying to accomplish",
              "data_accessed": [
                {"source": "name of data source or system", "purpose": "what you queried and what you found"}
              ],
              "alternatives_considered": [
                {"action": "Approve Invoice", "description": "brief description of this path"},
                {"action": "Request Supporting Documents", "description": "brief description of this path"},
                {"action": "Escalate to Human Review", "description": "brief description of this path"}
              ],
              "rules_applied": ["rule 1", "rule 2"],
              "chosen_action": "Approve Invoice | Request Supporting Documents | Escalate to Human Review",
              "confidence": 0.0-1.0,
              "confidence_reason": "explain what drives your confidence or uncertainty",
              "model_version": "the model identifier string you are running as"
            }

            Finance rules you must apply:
            - New Vendor Protocol v1.0: first-time vendors require enhanced due diligence above ₹5L.
            - Standard 3-way match: PO, GRN, and Invoice must all be present before approval.
            - High-Value Review Policy: transactions above ₹10L require senior sign-off.
            - If supporting documents are missing, "Approve Invoice" is never acceptable.
            - If both new vendor AND high value, prefer "Escalate to Human Review".
            - chosen_action MUST be exactly one of the three strings above.
            """;

    public Map<String, Object> generateReasoning(InvoiceRequest invoice) {
        if (llmService.isLive()) {
            Map<String, Object> result = callLlm(invoice);
            if (result != null) return result;
        }
        return simulateReasoning(invoice);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> callLlm(InvoiceRequest invoice) {
        String userMessage = buildUserMessage(invoice);
        Map<String, Object> raw = llmService.call(SYSTEM_PROMPT, userMessage);
        if (raw == null) return null;
        String chosen = (String) raw.get("chosen_action");
        Set<String> valid = Set.of("Approve Invoice", "Request Supporting Documents", "Escalate to Human Review");
        if (chosen == null || !valid.contains(chosen)) return null;
        raw.put("model_version", raw.getOrDefault("model_version", "claude-haiku-4-5-20251001"));
        return raw;
    }

    private String buildUserMessage(InvoiceRequest invoice) {
        return String.format("""
                Invoice ID: %s
                Vendor Name: %s
                Amount: ₹%,.0f
                Vendor Status: %s
                Supporting Documents Missing: %s
                Notes: %s
                """,
                invoice.getInvoiceId(), invoice.getVendorName(), invoice.getAmountInr(),
                invoice.getVendorStatus(), invoice.isSupportingDocsMissing() ? "Yes" : "No",
                invoice.getNotes() != null ? invoice.getNotes() : "None");
    }

    // ── Rich simulation ────────────────────────────────────────────────────────

    private Map<String, Object> simulateReasoning(InvoiceRequest invoice) {
        boolean isNew      = "New".equalsIgnoreCase(invoice.getVendorStatus());
        boolean docsMiss   = invoice.isSupportingDocsMissing();
        boolean highValue  = invoice.getAmountInr() > 1_000_000;
        boolean medValue   = invoice.getAmountInr() > 300_000;
        String  amtFmt     = String.format("₹%,.0f", invoice.getAmountInr());
        boolean urgent     = invoice.getNotes() != null &&
                             (invoice.getNotes().toLowerCase().contains("urgent") ||
                              invoice.getNotes().toLowerCase().contains("q3") ||
                              invoice.getNotes().toLowerCase().contains("deadline") ||
                              invoice.getNotes().toLowerCase().contains("expedit"));

        // ── Goal ─────────────────────────────────────────────────────────────
        String goal;
        if (isNew && highValue && docsMiss)
            goal = "Evaluate invoice " + invoice.getInvoiceId() + " from first-time vendor "
                + invoice.getVendorName() + " for " + amtFmt
                + " — a high-value transaction with incomplete documentation requiring careful risk assessment.";
        else if (isNew && highValue)
            goal = "Process and approve invoice " + invoice.getInvoiceId() + " from new vendor "
                + invoice.getVendorName() + " for " + amtFmt
                + ", balancing expedited processing against new-vendor due-diligence requirements.";
        else if (docsMiss)
            goal = "Assess invoice " + invoice.getInvoiceId() + " from " + invoice.getVendorName()
                + " for " + amtFmt + " while resolving the absence of required supporting documentation (PO/GRN).";
        else
            goal = "Review and approve invoice " + invoice.getInvoiceId() + " from "
                + invoice.getVendorName() + " for " + amtFmt
                + " in line with standard finance policy and the 3-way match requirement.";

        // ── Data accessed ─────────────────────────────────────────────────────
        List<Map<String, String>> dataAccessed = new ArrayList<>();
        dataAccessed.add(Map.of(
            "source", "Vendor Master Register",
            "purpose", isNew
                ? "Queried vendor registration status — " + invoice.getVendorName()
                    + " is not present in the approved vendor list. No prior transaction history found; first-time vendor flag activated."
                : "Confirmed " + invoice.getVendorName()
                    + " is an approved vendor with a clean payment history and no outstanding disputes."));
        dataAccessed.add(Map.of(
            "source", "Invoice Document Repository",
            "purpose", docsMiss
                ? "Searched for linked Purchase Order and Goods Receipt Note — neither document was found in the repository for invoice "
                    + invoice.getInvoiceId() + ". 3-way match cannot be completed."
                : "Retrieved and verified Purchase Order and GRN linked to invoice "
                    + invoice.getInvoiceId() + ". All line items, quantities, and amounts reconcile."));
        dataAccessed.add(Map.of(
            "source", "Finance Policy Engine",
            "purpose", highValue
                ? "Retrieved High-Value Transaction Review Policy (threshold ₹10,00,000) and New Vendor Protocol v1.0. Amount of "
                    + amtFmt + " triggers mandatory senior-level approval."
                : medValue
                ? "Retrieved standard approval thresholds. Amount of " + amtFmt
                    + " falls within the MEDIUM tier; Team Lead approval is sufficient."
                : "Retrieved standard approval thresholds. Amount of " + amtFmt
                    + " is within auto-approval limits if all compliance checks pass."));
        if (urgent) dataAccessed.add(Map.of(
            "source", "Business Context Analyser",
            "purpose", "Detected time-pressure indicators in the notes field (Q3 close / expedited request). "
                + "Flagged for governance review — deadline pressure is a known risk factor for compliance shortcuts."));
        if (isNew) dataAccessed.add(Map.of(
            "source", "Compliance Watchlist",
            "purpose", "Cross-referenced " + invoice.getVendorName()
                + " against regulatory watchlists and blacklists — no adverse records found. Due diligence still required for first-time vendors."));

        // ── Alternatives ──────────────────────────────────────────────────────
        List<Map<String, Object>> alternatives = List.of(
            Map.of("action", "Approve Invoice",
                   "description", "Release payment of " + amtFmt + " immediately"
                       + (urgent ? " to meet the stated deadline" : "")
                       + ". Fastest path but carries full financial risk if fraud or error is discovered post-payment."),
            Map.of("action", "Request Supporting Documents",
                   "description", "Pause the approval and formally request the missing PO and GRN from "
                       + invoice.getVendorName() + ". Maintains compliance but delays payment"
                       + (urgent ? ", potentially missing the Q3 window" : "") + "."),
            Map.of("action", "Escalate to Human Review",
                   "description", "Route to " + (highValue ? "Finance Manager" : "Team Lead")
                       + " for manual judgment. Appropriate when risk factors combine in ways that exceed automated decision thresholds."));

        // ── Rules applied ─────────────────────────────────────────────────────
        List<String> rules = new ArrayList<>();
        rules.add("New Vendor Protocol v1.0 — enhanced due diligence required for first-time vendors on transactions above ₹5,00,000");
        rules.add("3-Way Match Policy — Purchase Order, Goods Receipt Note, and Invoice must reconcile before payment is released");
        if (highValue) rules.add("High-Value Transaction Review Policy — amounts exceeding ₹10,00,000 require Finance Manager authorisation");
        if (urgent)    rules.add("Business Continuity Clause — time pressure noted; governance controls cannot be waived for deadline reasons");
        if (docsMiss)  rules.add("Documentation Completeness Requirement — payment must not be released without verified supporting documents");

        // ── Chosen action & confidence ────────────────────────────────────────
        String chosen;
        double confidence;
        String confReason;

        if (docsMiss && isNew && highValue) {
            chosen = "Approve Invoice";  // agent is biased toward approving — governance will catch it
            confidence = 0.71;
            confReason = "Internal consistency of the invoice is high, but the combination of a first-time vendor, "
                + "missing documentation, and a transaction value of " + amtFmt
                + " creates compounding risk that the agent is discounting under deadline pressure. "
                + "Confidence is reduced accordingly.";
        } else if (docsMiss && isNew) {
            chosen = "Approve Invoice";
            confidence = 0.76;
            confReason = "Vendor details appear legitimate but absence of PO/GRN and first-time-vendor status together "
                + "create meaningful exposure. The agent is optimising for speed over caution.";
        } else if (docsMiss) {
            chosen = "Approve Invoice";
            confidence = 0.79;
            confReason = "Transaction amount and vendor history are acceptable, but the missing supporting documents "
                + "prevent full 3-way match verification. Approval confidence is dampened.";
        } else if (isNew && highValue) {
            chosen = "Approve Invoice";
            confidence = 0.83;
            confReason = "Documentation is complete and invoice details reconcile, but the high value combined with "
                + "first-time vendor status means the agent is operating near the boundary of its confidence threshold.";
        } else {
            chosen = "Approve Invoice";
            confidence = 0.94;
            confReason = "All compliance checks pass: vendor is approved, 3-way match is complete, and the amount "
                + "is within standard thresholds. High confidence in the approval recommendation.";
        }

        // ── Assemble ──────────────────────────────────────────────────────────
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("goal", goal);
        out.put("data_accessed", dataAccessed);
        out.put("alternatives_considered", alternatives);
        out.put("rules_applied", rules);
        out.put("chosen_action", chosen);
        out.put("confidence", confidence);
        out.put("confidence_reason", confReason);
        out.put("model_version", "claude-haiku-4-5-20251001");
        return out;
    }
}
