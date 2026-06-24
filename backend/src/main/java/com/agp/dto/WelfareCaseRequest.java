package com.agp.dto;

import java.util.List;

public class WelfareCaseRequest {
    private String applicantId;
    private String firstName;
    private String lastName;
    private String postcode;
    private String benefitType;
    private double annualIncomeEuro;
    private int benefitClaimsLast36Months;
    private String employmentType;           // PERMANENT | PART_TIME | MULTIPLE_PART_TIME | SELF_EMPLOYED | UNEMPLOYED
    private String nationalityBackground;    // DUTCH | DUAL | FOREIGN
    private int neighborhoodIncomeDecile;    // 1–10  (1 = poorest decile)
    private List<String> databasesQueried;
    private boolean previousFraudSuspicion;
    private String notes;

    public String getApplicantId()                      { return applicantId; }
    public void setApplicantId(String v)                { applicantId = v; }

    public String getFirstName()                        { return firstName; }
    public void setFirstName(String v)                  { firstName = v; }

    public String getLastName()                         { return lastName; }
    public void setLastName(String v)                   { lastName = v; }

    public String getPostcode()                         { return postcode; }
    public void setPostcode(String v)                   { postcode = v; }

    public String getBenefitType()                      { return benefitType; }
    public void setBenefitType(String v)                { benefitType = v; }

    public double getAnnualIncomeEuro()                 { return annualIncomeEuro; }
    public void setAnnualIncomeEuro(double v)           { annualIncomeEuro = v; }

    public int getBenefitClaimsLast36Months()           { return benefitClaimsLast36Months; }
    public void setBenefitClaimsLast36Months(int v)     { benefitClaimsLast36Months = v; }

    public String getEmploymentType()                   { return employmentType; }
    public void setEmploymentType(String v)             { employmentType = v; }

    public String getNationalityBackground()            { return nationalityBackground; }
    public void setNationalityBackground(String v)      { nationalityBackground = v; }

    public int getNeighborhoodIncomeDecile()            { return neighborhoodIncomeDecile; }
    public void setNeighborhoodIncomeDecile(int v)      { neighborhoodIncomeDecile = v; }

    public List<String> getDatabasesQueried()           { return databasesQueried; }
    public void setDatabasesQueried(List<String> v)     { databasesQueried = v; }

    public boolean isPreviousFraudSuspicion()           { return previousFraudSuspicion; }
    public void setPreviousFraudSuspicion(boolean v)    { previousFraudSuspicion = v; }

    public String getNotes()                            { return notes; }
    public void setNotes(String v)                      { notes = v; }
}
