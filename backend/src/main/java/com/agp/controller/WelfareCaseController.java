package com.agp.controller;

import com.agp.dto.WelfareCaseRequest;
import com.agp.dto.WelfareReviewRequest;
import com.agp.model.AuditRecord;
import com.agp.repository.AuditRecordRepository;
import com.agp.service.AuditService;
import com.agp.service.WelfareGovernanceOrchestratorService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/welfare")
@CrossOrigin(origins = "*")
public class WelfareCaseController {

    private final WelfareGovernanceOrchestratorService orchestrator;
    private final AuditRecordRepository                auditRepo;
    private final AuditService                         auditService;
    private final ObjectMapper                         objectMapper;

    public WelfareCaseController(WelfareGovernanceOrchestratorService orchestrator,
                                  AuditRecordRepository auditRepo,
                                  AuditService auditService,
                                  ObjectMapper objectMapper) {
        this.orchestrator  = orchestrator;
        this.auditRepo     = auditRepo;
        this.auditService  = auditService;
        this.objectMapper  = objectMapper;
    }

    /** Screen 1→2→3→4 — run the full governance pipeline */
    @PostMapping("/assess")
    public ResponseEntity<Map<String, Object>> assess(@RequestBody WelfareCaseRequest req) {
        Map<String, Object> result = orchestrator.assess(req);
        return ResponseEntity.ok(result);
    }

    /** Screen 5 — welfare officer submits their review decision */
    @PostMapping("/{id}/review")
    public ResponseEntity<?> review(@PathVariable String id,
                                    @RequestBody WelfareReviewRequest review) {
        Optional<AuditRecord> opt = auditRepo.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        AuditRecord record = opt.get();
        record.setReviewerName(review.getReviewerName());
        record.setReviewerDecision(review.getDecision() + ": " + review.getJustification());
        record.setReviewerTimestamp(java.time.Instant.now());

        AuditRecord updated = auditService.sealUpdate(record);
        return ResponseEntity.ok(updated);
    }

    /** Screen 6 — fetch the sealed audit report */
    @GetMapping("/{id}")
    public ResponseEntity<?> getAuditRecord(@PathVariable String id) {
        return auditRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
