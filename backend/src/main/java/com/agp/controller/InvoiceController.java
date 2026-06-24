package com.agp.controller;

import com.agp.dto.InvoiceRequest;
import com.agp.dto.ReviewDecisionRequest;
import com.agp.model.AuditRecord;
import com.agp.repository.AuditRecordRepository;
import com.agp.service.AuditService;
import com.agp.service.GovernanceOrchestratorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api")
public class InvoiceController {

    private final GovernanceOrchestratorService orchestratorService;
    private final AuditRecordRepository auditRecordRepository;
    private final AuditService auditService;

    public InvoiceController(GovernanceOrchestratorService orchestratorService,
                              AuditRecordRepository auditRecordRepository,
                              AuditService auditService) {
        this.orchestratorService = orchestratorService;
        this.auditRecordRepository = auditRecordRepository;
        this.auditService = auditService;
    }

    /**
     * Screen 1 submit -> runs the FULL governance pipeline (Screens 2, 3, 4
     * data all generated in this single call) and persists the sealed
     * audit record. The frontend then walks the returned payload across
     * Screens 2-4 without further backend calls.
     */
    @PostMapping("/invoices/process")
    public ResponseEntity<Map<String, Object>> processInvoice(@RequestBody InvoiceRequest request) {
        return ResponseEntity.ok(orchestratorService.processInvoice(request));
    }

    /** Screen 5: human reviewer submits Approve / Reject / Request Docs. */
    @PostMapping("/audit/{id}/review")
    public ResponseEntity<Map<String, Object>> submitReview(@PathVariable String id,
                                                              @RequestBody ReviewDecisionRequest decision) {
        AuditRecord record = auditRecordRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Audit record not found: " + id));

        record.setReviewerName(decision.getReviewerName());
        record.setReviewerDecision(decision.getDecision());
        record.setReviewerTimestamp(Instant.now());
        AuditRecord saved = auditRecordRepository.save(record);

        return ResponseEntity.ok(Map.of(
                "auditId", saved.getId(),
                "reviewerName", saved.getReviewerName(),
                "reviewerDecision", saved.getReviewerDecision(),
                "reviewerTimestamp", saved.getReviewerTimestamp().toString()
        ));
    }

    /** Screen 6: full audit report, including hash-integrity verification. */
    @GetMapping("/audit/{id}")
    public ResponseEntity<Map<String, Object>> getAuditReport(@PathVariable String id) {
        AuditRecord record = auditRecordRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Audit record not found: " + id));

        boolean integrityOk = auditService.verifyIntegrity(record);

        Map<String, Object> auditReport = new HashMap<>();
        auditReport.put("id", record.getId());
        auditReport.put("agentId", record.getAgentId());
        auditReport.put("modelVersion", record.getModelVersion() != null ? record.getModelVersion() : "");
        auditReport.put("decisionTimestamp", record.getDecisionTimestamp().toString());
        auditReport.put("taskDescription", record.getTaskDescription());
        auditReport.put("riskLevel", record.getRiskLevel());
        auditReport.put("riskRationale", record.getRiskRationale() != null ? record.getRiskRationale() : "");
        auditReport.put("chosenAction", record.getChosenAction());
        auditReport.put("humanReviewRequired", record.isHumanReviewRequired());
        auditReport.put("reviewerName", record.getReviewerName() != null ? record.getReviewerName() : "");
        auditReport.put("reviewerDecision", record.getReviewerDecision() != null ? record.getReviewerDecision() : "Pending");
        auditReport.put("reviewerTimestamp", record.getReviewerTimestamp() != null ? record.getReviewerTimestamp().toString() : "");
        auditReport.put("recordHash", record.getRecordHash());
        auditReport.put("auditFormat", record.getAuditFormat());
        auditReport.put("suboptimalFlag", record.isSuboptimalFlag());
        auditReport.put("integrityVerified", integrityOk);
        auditReport.put("euAiActStatus", "COMPLIANT");
        return ResponseEntity.ok(auditReport);
    }

    /** Dashboard / human review queue listing (bonus, not a numbered screen but useful). */
    @GetMapping("/audit")
    public ResponseEntity<List<AuditRecord>> listAuditRecords() {
        return ResponseEntity.ok(auditRecordRepository.findAllByOrderByDecisionTimestampDesc());
    }
}
