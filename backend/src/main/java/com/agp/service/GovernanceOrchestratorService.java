package com.agp.service;

import com.agp.dto.InvoiceRequest;
import com.agp.model.AuditRecord;
import com.agp.repository.AuditRecordRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The governance middleware itself: intercepts the agent's decision and
 * runs it through every component in Section 4.3 before anything executes.
 *
 * Execution flow (Section 4.1):
 *   AGENT decides -> GOVERNANCE intercepts -> PII scrubbed -> reasoning
 *   captured -> risk classified -> alternatives scored -> [block/allow/route
 *   to human] -> cryptographically sealed audit trail generated.
 */
@Service
public class GovernanceOrchestratorService {

    private final AgentService agentService;
    private final RiskEngineService riskEngineService;
    private final AlternativeValidatorService alternativeValidatorService;
    private final PiiRedactionService piiRedactionService;
    private final AuditService auditService;
    private final AuditRecordRepository auditRecordRepository;
    private final ObjectMapper objectMapper;
    private final Map<String, Object> governanceConfig;

    public GovernanceOrchestratorService(AgentService agentService,
                                          RiskEngineService riskEngineService,
                                          AlternativeValidatorService alternativeValidatorService,
                                          PiiRedactionService piiRedactionService,
                                          AuditService auditService,
                                          AuditRecordRepository auditRecordRepository,
                                          ObjectMapper objectMapper,
                                          @Qualifier("governanceConfigData") Map<String, Object> governanceConfig) {
        this.agentService = agentService;
        this.riskEngineService = riskEngineService;
        this.alternativeValidatorService = alternativeValidatorService;
        this.piiRedactionService = piiRedactionService;
        this.auditService = auditService;
        this.auditRecordRepository = auditRecordRepository;
        this.objectMapper = objectMapper;
        this.governanceConfig = governanceConfig;
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> processInvoice(InvoiceRequest invoice) {
        try {
            // Step 0: PII Redaction Gateway (Component 5) — scrub before anything is captured.
            String redactedTask = piiRedactionService.redact(
                    "Invoice " + invoice.getInvoiceId() + " | Vendor: " + invoice.getVendorName()
                            + " | Account: " + safe(invoice.getAccountNumber())
                            + " | PAN: " + safe(invoice.getPanNumber())
                            + " | Notes: " + safe(invoice.getNotes()));

            // Step 1: Reasoning Capture (Component 1, Agent 2 — the Reasoner).
            Map<String, Object> reasoning = agentService.generateReasoning(invoice);
            String chosenAction = (String) reasoning.get("chosen_action");

            // Step 2: Risk Classification (Components 3A + 3B).
            Map<String, Object> risk = riskEngineService.classify(invoice);
            String riskLevel = (String) risk.get("final_risk_level");

            // Step 3: Alternative Validator (Component 4) — the Screen 4 "wow" moment.
            Map<String, Object> validation = alternativeValidatorService.validate(invoice, chosenAction);
            boolean blocked = (boolean) validation.get("blocked");

            // Routing decision (Component 6, config-driven).
            Map<String, String> routing = (Map<String, String>) governanceConfig.getOrDefault("approval_routing", Map.of());
            boolean humanReviewRequired = blocked || "HIGH".equals(riskLevel) || "MEDIUM".equals(riskLevel);
            String reviewer = humanReviewRequired ? routing.getOrDefault(riskLevel, "Finance Manager") : "Auto-Approved";

            // Step 4: Cryptographically Sealed Audit Trail (Component 7).
            AuditRecord record = new AuditRecord();
            record.setAgentId("invoice-approval-agent-v1");
            record.setModelVersion((String) reasoning.getOrDefault("model_version", "agp-simulated-reasoner-v1"));
            record.setDecisionTimestamp(Instant.now());
            record.setTaskDescription(redactedTask);
            record.setReasoningJson(objectMapper.writeValueAsString(reasoning));
            record.setRiskLevel(riskLevel);
            record.setRiskRationale((String) risk.get("risk_rationale"));
            record.setChosenAction(chosenAction);
            record.setAlternativeScores(objectMapper.writeValueAsString(validation));
            record.setHumanReviewRequired(humanReviewRequired);
            record.setReviewerName(humanReviewRequired ? reviewer : null);
            record.setAuditFormat((String) ((Map<String, Object>) governanceConfig.getOrDefault("client", Map.of()))
                    .getOrDefault("compliance_template", "EU_AI_ACT"));
            record.setSuboptimalFlag(blocked);

            AuditRecord saved = auditService.createAndSeal(record);

            // Assemble the full response the 6-screen frontend needs in one call.
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("auditId", saved.getId());
            response.put("invoice", Map.of(
                    "invoiceId", invoice.getInvoiceId(),
                    "vendorName", invoice.getVendorName(),
                    "amountInr", invoice.getAmountInr(),
                    "vendorStatus", invoice.getVendorStatus(),
                    "supportingDocsMissing", invoice.isSupportingDocsMissing()
            ));
            response.put("reasoning", reasoning);
            response.put("risk", risk);
            response.put("validation", validation);
            response.put("humanReviewRequired", humanReviewRequired);
            response.put("reviewer", reviewer);
            response.put("blocked", blocked);
            response.put("recordHash", saved.getRecordHash());
            response.put("decisionTimestamp", saved.getDecisionTimestamp().toString());
            response.put("complianceTemplate", saved.getAuditFormat());
            return response;
        } catch (Exception e) {
            throw new RuntimeException("Governance pipeline failed: " + e.getMessage(), e);
        }
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }
}
