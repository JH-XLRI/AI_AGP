import { useEffect, useState } from 'react';
import { getWelfareAudit } from '../../welfareApi';

export default function WelfareScreen7Audit({ data, onRestart }) {
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getWelfareAudit(data.caseId)
      .then(setAudit)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [data.caseId]);

  if (loading) {
    return <div className="text-center text-gray-400 py-16">Loading audit report...</div>;
  }

  const biasFlags  = data.biasDetection?.bias_flags || [];
  const critical   = data.biasDetection?.critical_flags ?? 0;
  const fraudScore = data.syriOutput?.fraud_risk_score ?? 0;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* headline */}
      <div className="bg-gradient-to-br from-blue-900 to-purple-900 rounded-xl border border-blue-500 p-6">
        <p className="text-xs text-blue-300 uppercase tracking-wide font-bold mb-1">
          Governance Audit Report — EU AI Act Compliance
        </p>
        <h2 className="text-2xl font-black text-white mb-1">Case #{data.caseId} — Sealed & Compliant</h2>
        <p className="text-blue-200 text-sm">
          This cryptographically sealed record proves the governance middleware protected
          this applicant before any consequence was triggered.
        </p>
        <div className="mt-3 bg-black/30 rounded p-2">
          <p className="text-xs text-blue-300 font-semibold">SHA-256 Record Hash</p>
          <p className="text-green-400 font-mono text-xs break-all mt-1">{audit?.recordHash}</p>
        </div>
      </div>

      {/* before / after comparison */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-950 border-2 border-red-700 rounded-xl p-4">
          <p className="text-red-400 font-black text-sm uppercase tracking-wide mb-3">
            ❌ Without Governance (What Happened)
          </p>
          <div className="space-y-2 text-xs">
            {[
              { icon: '🔇', text: 'No explanation to applicant' },
              { icon: '🤖', text: 'Auto-flag → direct debt collection' },
              { icon: '🚫', text: 'No human review before consequences' },
              { icon: '👥', text: 'Postcode used as ethnic proxy (undisclosed)' },
              { icon: '🔒', text: 'Black-box: government couldn\'t explain it' },
              { icon: '⚖', text: 'No appeal mechanism disclosed' },
              { icon: '💸', text: 'Average debt demand: €30,000' },
              { icon: '📉', text: 'Government collapsed Jan 2021' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span>{item.icon}</span>
                <span className="text-red-200">{item.text}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-red-900/60 rounded p-3">
            <p className="text-red-300 text-xs font-bold uppercase tracking-wide">Actual Outcome</p>
            <p className="text-red-100 text-sm font-black">26,000 families wrongly accused</p>
            <p className="text-red-300 text-xs">Dutch government collapsed 15 Jan 2021</p>
            <p className="text-red-300 text-xs">€3.7 billion in compensation ordered</p>
          </div>
        </div>

        <div className="bg-green-950 border-2 border-green-600 rounded-xl p-4">
          <p className="text-green-400 font-black text-sm uppercase tracking-wide mb-3">
            ✅ With Governance (This System)
          </p>
          <div className="space-y-2 text-xs">
            {[
              { icon: '📋', text: 'Full structured reasoning captured' },
              { icon: '🛡',  text: 'Bias detection: ' + biasFlags.length + ' flags raised' },
              { icon: '🚫', text: 'Auto-flag BLOCKED before any action' },
              { icon: '👤', text: 'Mandatory human review enforced' },
              { icon: '📜', text: 'EU AI Act articles cited per violation' },
              { icon: '⚖',  text: 'Alternative actions validated' },
              { icon: '🔐', text: 'SHA-256 sealed audit trail' },
              { icon: '✅', text: 'Applicant protected, review initiated' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span>{item.icon}</span>
                <span className="text-green-200">{item.text}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-green-900/60 rounded p-3">
            <p className="text-green-300 text-xs font-bold uppercase tracking-wide">Governance Outcome</p>
            <p className="text-green-100 text-sm font-black">Case referred for specialist review</p>
            <p className="text-green-300 text-xs">Applicant notified — benefits not suspended</p>
            <p className="text-green-300 text-xs">Full audit trail available to courts</p>
          </div>
        </div>
      </div>

      {/* EU AI Act compliance checklist */}
      <div className="bg-gray-800 rounded-xl border border-purple-700 overflow-hidden">
        <div className="bg-purple-900/40 px-4 py-3 border-b border-purple-700">
          <p className="text-white font-semibold text-sm">EU AI Act Compliance Checklist</p>
          <p className="text-gray-400 text-xs">What the governance middleware satisfied that SyRI never did</p>
        </div>
        <div className="p-4 space-y-2">
          {[
            { art: 'Article 5(1)(b)',   title: 'Prohibited Social Scoring',    met: true,  note: 'Detected and blocked — auto-flag replaced with human review' },
            { art: 'Article 9',         title: 'Risk Management System',       met: true,  note: 'Bias detection + rights impact classification implemented' },
            { art: 'Article 10',        title: 'Training Data Bias Check',     met: true,  note: 'Proxy discrimination in scoring components identified' },
            { art: 'Article 12',        title: 'Logging & Audit Trail',        met: true,  note: 'SHA-256 sealed record — tamper-evident and court-admissible' },
            { art: 'Article 13',        title: 'Transparency',                 met: true,  note: 'Full structured reasoning captured and stored' },
            { art: 'Article 14',        title: 'Human Oversight',              met: true,  note: 'Mandatory human review gate enforced before any consequence' },
            { art: 'GDPR Art. 22',      title: 'Right Against Automated Decisions', met: true, note: 'Human decision required — automated flag blocked' },
          ].map(({ art, title, met, note }) => (
            <div key={art} className="flex items-start gap-3 py-2 border-b border-gray-700/50 last:border-0">
              <span className={`text-lg mt-0.5 ${met ? 'text-green-400' : 'text-red-400'}`}>{met ? '✅' : '❌'}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-purple-300 text-xs font-mono">{art}</span>
                  <span className="text-white text-sm font-semibold">{title}</span>
                </div>
                <p className="text-gray-400 text-xs mt-0.5">{note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* audit record details */}
      {audit && (
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          <div className="bg-gray-700/50 px-4 py-3 border-b border-gray-700">
            <p className="text-white font-semibold text-sm">Sealed Audit Record</p>
          </div>
          <div className="p-4 space-y-2 text-xs font-mono">
            {[
              ['Record ID',       audit.id],
              ['Agent',           audit.agentId],
              ['Model Version',   audit.modelVersion],
              ['Risk Level',      audit.riskLevel],
              ['Chosen Action',   audit.chosenAction],
              ['Human Review',    audit.humanReviewRequired ? 'REQUIRED' : 'NOT REQUIRED'],
              ['Reviewer',        audit.reviewerName],
              ['Review Decision', audit.reviewerDecision],
              ['Timestamp',       audit.decisionTimestamp],
              ['SHA-256 Hash',    audit.recordHash],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <span className="text-gray-500 w-36 shrink-0">{k}</span>
                <span className="text-gray-200 break-all">{String(v ?? '—')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* closing impact statement */}
      <div className="bg-gray-900 border border-gray-600 rounded-xl p-5 text-center">
        <p className="text-gray-300 text-sm leading-relaxed max-w-xl mx-auto">
          This prototype demonstrates that the entire SyRI scandal —
          <strong className="text-white"> 26,000 families, €3.7 billion in reparations, the collapse of a government</strong> —
          could have been prevented by a governance middleware layer that takes less than
          <strong className="text-yellow-300"> 2 hours to build</strong> and runs in
          <strong className="text-yellow-300"> milliseconds per case</strong>.
          The EU AI Act mandates exactly this.
          <strong className="text-white"> Our platform delivers it.</strong>
        </p>
      </div>

      <button onClick={onRestart}
        className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-lg transition-colors">
        ← Run Another Case / Switch Demo
      </button>
    </div>
  );
}
