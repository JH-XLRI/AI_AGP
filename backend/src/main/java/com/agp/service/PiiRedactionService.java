package com.agp.service;

import org.springframework.stereotype.Service;

import java.util.regex.Pattern;

/**
 * Component 5: PII Redaction Gateway (mocked for the prototype).
 *
 * Per the implementation notes: a full LiteLLM/Portkey gateway is out of
 * scope for the demo. This service uses deterministic regex pattern matching
 * (NOT generative AI — matching Section 5.1's "Deterministic" boundary) to
 * replace sensitive identifiers with anonymized tokens before anything is
 * written to the audit log.
 */
@Service
public class PiiRedactionService {

    // PAN: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)
    private static final Pattern PAN_PATTERN = Pattern.compile("\\b[A-Z]{5}[0-9]{4}[A-Z]\\b");

    // Aadhaar: 12 digits, optionally space/hyphen separated in groups of 4
    private static final Pattern AADHAAR_PATTERN = Pattern.compile("\\b\\d{4}[\\s-]?\\d{4}[\\s-]?\\d{4}\\b");

    // Generic bank account number: 9-18 digits
    private static final Pattern ACCOUNT_PATTERN = Pattern.compile("\\b\\d{9,18}\\b");

    // Credit card: 16 digits, optionally grouped
    private static final Pattern CARD_PATTERN = Pattern.compile("\\b(?:\\d{4}[\\s-]?){3}\\d{4}\\b");

    /**
     * Scrubs PII from free text before it is persisted to the audit trail.
     * Mirrors Component 5's behaviour: "replaces them with anonymized tokens
     * (CUSTOMER_001, ACCOUNT_XXXX)".
     */
    public String redact(String text) {
        if (text == null) return null;
        String scrubbed = text;
        scrubbed = CARD_PATTERN.matcher(scrubbed).replaceAll("[REDACTED_CARD]");
        scrubbed = PAN_PATTERN.matcher(scrubbed).replaceAll("[REDACTED_PAN]");
        scrubbed = AADHAAR_PATTERN.matcher(scrubbed).replaceAll("[REDACTED_AADHAAR]");
        scrubbed = ACCOUNT_PATTERN.matcher(scrubbed).replaceAll("[REDACTED_ACCOUNT]");
        return scrubbed;
    }
}
