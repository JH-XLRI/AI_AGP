import React, { useEffect, useState } from 'react';
import { getAuditReport } from '../api.js';

export default function Screen6Audit({ data, onRestart }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAuditReport(data.auditId)
      .then(setReport)
      .finally(() => setLoading(false));
  }, [data.auditId]);

  function exportPdf() {
    window.print();
  }

  if (loading) {
    return <div className="text-sm text-slate-500">Loading audit report…</div>;
  }
  if (!report) {
    return <div className="text-sm text-red-600">Could not load audit report.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Audit Report</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            This record is SHA-256 hashed and (in production) sealed to WORM
            storage. It cannot be altered or deleted. It is the answer when a
            regulator asks why this payment was blocked and who approved it.
          </p>
        </div>
        <span className="bg-emerald-600 text-white text-xs font-bold uppercase tracking-wide px-4 py-2 rounded-full whitespace-nowrap">
          EU AI Act: {report.euAiActStatus}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <Row label="Audit ID" value={report.id} mono />
          <Row label="Agent" value={report.agentId} />
          <Row label="Model Version" value={report.modelVersion} />
          <Row label="Decision Timestamp" value={report.decisionTimestamp} />
          <Row label="Risk Level" value={report.riskLevel} />
          <Row label="Chosen Action" value={report.chosenAction} />
          <Row label="Suboptimal Flag" value={report.suboptimalFlag ? 'Yes — blocked' : 'No'} />
          <Row label="Human Review Required" value={report.humanReviewRequired ? 'Yes' : 'No'} />
          <Row label="Reviewer" value={report.reviewerName || '—'} />
          <Row label="Reviewer Decision" value={report.reviewerDecision} />
          <Row label="Reviewer Timestamp" value={report.reviewerTimestamp || '—'} />
          <Row label="Compliance Template" value={report.auditFormat} />
        </div>

        <div>
          <div className="text-xs font-semibold uppercase text-slate-400 mb-1">
            Task Description (PII-Redacted)
          </div>
          <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3">
            {report.taskDescription}
          </p>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase text-slate-400 mb-1">
            Risk Rationale
          </div>
          <p className="text-sm text-slate-600">{report.riskRationale}</p>
        </div>

        <div className="bg-navy-900 rounded-lg p-4">
          <div className="text-xs text-slate-300 uppercase font-semibold mb-1">
            Cryptographic Seal — SHA-256
          </div>
          <code className="text-emerald-400 text-xs break-all">{report.recordHash}</code>
          <div className="text-xs mt-2">
            Integrity check:{' '}
            <span className={report.integrityVerified ? 'text-emerald-400' : 'text-red-400'}>
              {report.integrityVerified ? 'VERIFIED — no tampering detected' : 'FAILED'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 justify-end">
        <button onClick={exportPdf} className="agp-primary-btn">
          Export PDF
        </button>
        <button
          onClick={onRestart}
          className="bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg px-5 py-2.5 hover:bg-slate-50"
        >
          Process Another Invoice
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={'font-medium text-slate-800' + (mono ? ' font-mono text-xs break-all' : '')}>
        {value}
      </div>
    </div>
  );
}
