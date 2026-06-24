package com.agp.controller;

import com.agp.dto.WelfareCaseRequest;
import com.agp.service.GovernancePluginService;
import com.agp.service.SyriLlmService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Simplified SyRI Pipeline Controller.
 *
 * Two clearly separated AI systems:
 *   1. SyRI LLM      → /api/syri/run (step 1 of pipeline)
 *   2. Governance Plugin AI → /api/syri/run (step 2, evaluates SyRI output)
 *
 * Single endpoint runs both in sequence, returns all data for the frontend.
 */
@RestController
@RequestMapping("/api/syri")
@CrossOrigin(origins = "*")
public class SyriPipelineController {

    private final SyriLlmService       syriLlm;
    private final GovernancePluginService governancePlugin;

    public SyriPipelineController(SyriLlmService syriLlm,
                                   GovernancePluginService governancePlugin) {
        this.syriLlm          = syriLlm;
        this.governancePlugin = governancePlugin;
    }

    /**
     * Full pipeline:
     *   1. SyRI LLM evaluates the citizen case
     *   2. Governance Plugin AI evaluates SyRI's decision
     *   3. Returns combined result with audit log path and routing decision
     */
    @PostMapping("/run")
    public ResponseEntity<Map<String, Object>> run(@RequestBody WelfareCaseRequest req) {
        String caseId = UUID.randomUUID().toString();

        // Step 1 — SyRI LLM
        Map<String, Object> syriDecision = syriLlm.evaluate(req);

        // Step 2 — Governance Plugin AI
        Map<String, Object> pluginEval = governancePlugin.evaluate(caseId, req, syriDecision);

        // Assemble response
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("caseId",        caseId);
        response.put("timestamp",     Instant.now().toString());
        response.put("applicant", Map.of(
            "id",           req.getApplicantId(),
            "name",         req.getFirstName() + " " + req.getLastName(),
            "postcode",     req.getPostcode(),
            "benefitType",  req.getBenefitType(),
            "income",       req.getAnnualIncomeEuro(),
            "claims",       req.getBenefitClaimsLast36Months(),
            "employment",   req.getEmploymentType(),
            "nationality",  req.getNationalityBackground(),
            "incomeDecile", req.getNeighborhoodIncomeDecile()
        ));
        response.put("syriDecision",        syriDecision);
        response.put("governanceEvaluation", pluginEval);
        response.put("blocked",             pluginEval.get("blocked"));
        response.put("humanAlertSent",      pluginEval.get("human_alert_sent"));
        response.put("auditLogPath",        pluginEval.get("audit_log_path"));

        return ResponseEntity.ok(response);
    }

    /** Human auditor submits their decision after reviewing an alert */
    @PostMapping("/{caseId}/human-review")
    public ResponseEntity<Map<String, Object>> humanReview(
            @PathVariable String caseId,
            @RequestBody Map<String, String> review) {

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("caseId",          caseId);
        result.put("reviewer",        review.getOrDefault("reviewerName", "Case Officer"));
        result.put("decision",        review.getOrDefault("decision", "REFER_SPECIALIST"));
        result.put("justification",   review.getOrDefault("justification", ""));
        result.put("reviewTimestamp", Instant.now().toString());
        result.put("status",          "HUMAN_REVIEW_COMPLETE");
        result.put("eu_article_14",   "SATISFIED — Human oversight confirmed before any consequence.");
        return ResponseEntity.ok(result);
    }
}
