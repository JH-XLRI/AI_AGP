package com.agp.service;

import com.agp.model.AuditRecord;
import com.agp.repository.AuditRecordRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;

/**
 * Component 7: Cryptographically Sealed Audit Trail Generator.
 *
 * For the prototype, WORM storage (S3 Object Lock / Azure WORM Blob) and
 * RFC 3161 external timestamping are mocked per the implementation notes:
 * "Use the record_hash field to simulate the cryptographic sealing."
 *
 * The hash is computed over the record's immutable fields at creation time.
 * Recomputing it later and comparing would detect tampering — the same
 * principle the real WORM-backed system uses, just without the external
 * timestamp authority and immutable object storage layer.
 */
@Service
public class AuditService {

    private final AuditRecordRepository repository;
    private final ObjectMapper objectMapper;

    public AuditService(AuditRecordRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public AuditRecord createAndSeal(AuditRecord record) {
        try {
            if (record.getDecisionTimestamp() == null) {
                record.setDecisionTimestamp(Instant.now());
            }
            String hashInput = buildHashInput(record);
            record.setRecordHash(sha256(hashInput));
            return repository.save(record);
        } catch (Exception e) {
            throw new RuntimeException("Failed to seal audit record", e);
        }
    }

    /** Saves an updated record (e.g. after human review) with a refreshed hash. */
    public AuditRecord sealUpdate(AuditRecord record) {
        return createAndSeal(record);
    }

    /** Recomputes the hash from current field values to verify no tampering occurred. */
    public boolean verifyIntegrity(AuditRecord record) {
        String recomputed = sha256(buildHashInput(record));
        return recomputed.equals(record.getRecordHash());
    }

    private String buildHashInput(AuditRecord r) {
        return String.join("|",
                String.valueOf(r.getAgentId()),
                String.valueOf(r.getDecisionTimestamp()),
                String.valueOf(r.getTaskDescription()),
                String.valueOf(r.getReasoningJson()),
                String.valueOf(r.getRiskLevel()),
                String.valueOf(r.getChosenAction()),
                String.valueOf(r.getAlternativeScores())
        );
    }

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException(e);
        }
    }
}
