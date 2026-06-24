package com.agp.dto;

public class WelfareReviewRequest {
    private String reviewerName;
    private String decision;   // CLEAR | REQUEST_DOCUMENTATION | REFER_SPECIALIST | ESCALATE
    private String justification;

    public String getReviewerName()             { return reviewerName; }
    public void setReviewerName(String v)       { reviewerName = v; }

    public String getDecision()                 { return decision; }
    public void setDecision(String v)           { decision = v; }

    public String getJustification()            { return justification; }
    public void setJustification(String v)      { justification = v; }
}
