package com.agp.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Mirrors the audit_records schema from Section 6.5 of the spec:
 * id, agent_id, model_version, decision_timestamp, task_description,
 * reasoning_json (JSONB), risk_level, risk_rationale, chosen_action,
 * alternative_scores (JSONB), human_review_required, reviewer_name,
 * reviewer_decision, reviewer_timestamp, record_hash (SHA-256), audit_format.
 *
 * JSONB columns are stored as TEXT in H2 (no native JSONB support) and
 * (de)serialized as JSON strings by the service layer.
 */
@Entity
@Table(name = "audit_records")
public class AuditRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "agent_id", nullable = false)
    private String agentId;

    @Column(name = "model_version")
    private String modelVersion;

    @Column(name = "decision_timestamp", nullable = false)
    private Instant decisionTimestamp;

    @Column(name = "task_description", length = 2000)
    private String taskDescription;

    @Lob
    @Column(name = "reasoning_json")
    private String reasoningJson;

    @Column(name = "risk_level", nullable = false)
    private String riskLevel; // LOW | MEDIUM | HIGH

    @Lob
    @Column(name = "risk_rationale")
    private String riskRationale;

    @Column(name = "chosen_action")
    private String chosenAction;

    @Lob
    @Column(name = "alternative_scores")
    private String alternativeScores; // JSON array

    @Column(name = "human_review_required")
    private boolean humanReviewRequired;

    @Column(name = "reviewer_name")
    private String reviewerName;

    @Column(name = "reviewer_decision")
    private String reviewerDecision; // APPROVE | REJECT | REQUEST_DOCS | null

    @Column(name = "reviewer_timestamp")
    private Instant reviewerTimestamp;

    @Column(name = "record_hash", nullable = false, length = 64)
    private String recordHash; // SHA-256 hex digest

    @Column(name = "audit_format")
    private String auditFormat; // e.g. EU_AI_ACT

    @Column(name = "suboptimal_flag")
    private boolean suboptimalFlag;

    // --- Getters / setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAgentId() { return agentId; }
    public void setAgentId(String agentId) { this.agentId = agentId; }

    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

    public Instant getDecisionTimestamp() { return decisionTimestamp; }
    public void setDecisionTimestamp(Instant decisionTimestamp) { this.decisionTimestamp = decisionTimestamp; }

    public String getTaskDescription() { return taskDescription; }
    public void setTaskDescription(String taskDescription) { this.taskDescription = taskDescription; }

    public String getReasoningJson() { return reasoningJson; }
    public void setReasoningJson(String reasoningJson) { this.reasoningJson = reasoningJson; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public String getRiskRationale() { return riskRationale; }
    public void setRiskRationale(String riskRationale) { this.riskRationale = riskRationale; }

    public String getChosenAction() { return chosenAction; }
    public void setChosenAction(String chosenAction) { this.chosenAction = chosenAction; }

    public String getAlternativeScores() { return alternativeScores; }
    public void setAlternativeScores(String alternativeScores) { this.alternativeScores = alternativeScores; }

    public boolean isHumanReviewRequired() { return humanReviewRequired; }
    public void setHumanReviewRequired(boolean humanReviewRequired) { this.humanReviewRequired = humanReviewRequired; }

    public String getReviewerName() { return reviewerName; }
    public void setReviewerName(String reviewerName) { this.reviewerName = reviewerName; }

    public String getReviewerDecision() { return reviewerDecision; }
    public void setReviewerDecision(String reviewerDecision) { this.reviewerDecision = reviewerDecision; }

    public Instant getReviewerTimestamp() { return reviewerTimestamp; }
    public void setReviewerTimestamp(Instant reviewerTimestamp) { this.reviewerTimestamp = reviewerTimestamp; }

    public String getRecordHash() { return recordHash; }
    public void setRecordHash(String recordHash) { this.recordHash = recordHash; }

    public String getAuditFormat() { return auditFormat; }
    public void setAuditFormat(String auditFormat) { this.auditFormat = auditFormat; }

    public boolean isSuboptimalFlag() { return suboptimalFlag; }
    public void setSuboptimalFlag(boolean suboptimalFlag) { this.suboptimalFlag = suboptimalFlag; }
}
