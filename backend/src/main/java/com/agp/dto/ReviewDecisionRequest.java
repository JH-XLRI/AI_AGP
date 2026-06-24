package com.agp.dto;

public class ReviewDecisionRequest {
    private String reviewerName;
    private String decision; // APPROVE | REJECT | REQUEST_DOCS

    public String getReviewerName() { return reviewerName; }
    public void setReviewerName(String reviewerName) { this.reviewerName = reviewerName; }

    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }
}
