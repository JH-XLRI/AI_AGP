package com.agp.repository;

import com.agp.model.AuditRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditRecordRepository extends JpaRepository<AuditRecord, String> {
    List<AuditRecord> findAllByOrderByDecisionTimestampDesc();
}
