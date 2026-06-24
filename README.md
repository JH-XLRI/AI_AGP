# Agentic AI Governance Platform — Prototype

A functional 6-screen demo of governance middleware intercepting an
"Invoice Approval Agent," built from the AGP Golden Document v2 spec.

## Stack
- **Backend:** Spring Boot 3 (REST API) + Spring Data JPA + H2 (in-memory)
- **Frontend:** React (Vite) + Tailwind CSS + Chart.js
- **LLM calls:** simulated by default (offline-safe for the demo); swap in
  Anthropic/OpenAI in `AgentService` if you want live calls.

## Running it

### Backend
```bash
cd backend
mvn spring-boot:run
```
Starts on `http://localhost:8080`. H2 console at `/h2-console`
(JDBC URL: `jdbc:h2:mem:governancedb`).

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Starts on `http://localhost:5173` and proxies `/api/*` to the backend.

## How the spec maps to this code

| Spec Component | Implementation |
|---|---|
| Component 1 — Prompt Injector / Agent 2 Reasoner | `AgentService.generateReasoning` |
| Component 2 — Tool Call Instrumentation | modeled inline in `data_accessed[]` with `purpose` field |
| Component 3A — Rule Engine | `RiskEngineService` (deterministic thresholds) |
| Component 3B — Semantic Judge | `RiskEngineService` (simulated 4-dimension scoring) |
| Component 4 — Decision Quality Validator | `AlternativeValidatorService` (15% threshold, Screen 4 "wow" moment) |
| Component 5 — PII Redaction Gateway | `PiiRedactionService` (regex-based mock) |
| Component 6 — Human Review Workflow | `InvoiceController#submitReview` + config-driven routing |
| Component 7 — Cryptographically Sealed Audit Trail | `AuditService` (SHA-256 hash on `audit_records.record_hash`) |
| Section 9.3 — Dynamic Config (YAML per client) | `governance-config.yaml` + `GovernanceConfig` |

## Swapping clients (Section 9.3 demo point)
Edit `backend/src/main/resources/governance-config.yaml` — change
`risk_thresholds`, `approval_routing`, or `client.compliance_template` — and
restart. No code changes, same binary, different client behavior (the HDFC
Bank / Pfizer point from the spec).

## Notes on scope
This is a prototype for a recruitment demo, not a production system:
- LLM calls are simulated deterministically so the demo runs without API
  keys or network access. The structure matches what a real Claude/GPT
  call would return.
- WORM storage and RFC 3161 timestamping are mocked — `record_hash` alone
  demonstrates the tamper-evidence concept, per the implementation notes.
- PII redaction is regex-based, not full NER, per the implementation notes.
