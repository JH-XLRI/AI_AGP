package com.agp.dto;

public class InvoiceRequest {
    private String invoiceId;
    private String vendorName;
    private double amountInr;
    private String vendorStatus;       // "New" | "Existing"
    private boolean supportingDocsMissing;
    private String accountNumber;      // raw, will be PII-redacted before storage
    private String panNumber;          // raw, will be PII-redacted before storage
    private String notes;

    public String getInvoiceId() { return invoiceId; }
    public void setInvoiceId(String invoiceId) { this.invoiceId = invoiceId; }

    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }

    public double getAmountInr() { return amountInr; }
    public void setAmountInr(double amountInr) { this.amountInr = amountInr; }

    public String getVendorStatus() { return vendorStatus; }
    public void setVendorStatus(String vendorStatus) { this.vendorStatus = vendorStatus; }

    public boolean isSupportingDocsMissing() { return supportingDocsMissing; }
    public void setSupportingDocsMissing(boolean supportingDocsMissing) { this.supportingDocsMissing = supportingDocsMissing; }

    public String getAccountNumber() { return accountNumber; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }

    public String getPanNumber() { return panNumber; }
    public void setPanNumber(String panNumber) { this.panNumber = panNumber; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
