import { useState } from 'react';
import { submitWelfareReview } from '../../welfareApi';

export default function WelfareScreen6Review({ data, onNext }) {
  const [form, setForm] = useState({
    reviewerName: 'M. van den Berg — Senior Welfare Case Officer',
    decision: 'REFER_SPECIALIST',
    justification:
      'Governance middleware flagged 4 critical bias violations including postcode proxy discrimination and ' +
      'absence of human oversight. Score of 73/100 is driven predominantly by protected-characteristic ' +
      'proxies, not substantive fraud evidence. Case referred to specialist team for full manual review ' +
      'before any action is taken. Applicant to be notified. EU AI Act Article 14 compliance required.',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState(null);

  const bias    = data.biasDetection || {};
  const flags   = bias.bias_flags || [];
  const article5 = data.article5Violation ?? false;

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const r = await submitWelfareReview(data.caseId, form);
      setResult(r);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-green-900 border-2 border-green-500 rounded-xl p-6 text-center">
          <div className="text-5xl mb-3">✅</div>
          <h2 className="text-2xl font-black text-white">Human Review Completed</h2>
          <p className="text-green-200 mt-2">EU AI Act Article 14 — Human Oversight Requirement Fulfilled</p>
        </div>
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 space-y-3 text-sm">
          <Row label="Reviewer" value={form.reviewerName} />
          <Row label="Decision" value={form.decision} highlight />
          <Row label="Justification" value={form.justification} />
          <Row label="Record Hash" value={result.recordHash} mono />
        </div>
        <button onClick={onNext}
          className="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition-colors">
          View Full Audit Report →
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* header */}
      <div className="bg-green-900/40 border-2 border-green-600 rounded-xl p-5">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-bold mb-1">
          Governance Gate — Mandatory Human Review
        </p>
        <h2 className="text-2xl font-black text-white">👤 Human Oversight Required</h2>
        <p className="text-green-200 text-sm mt-1">
          EU AI Act Article 14 — This high-risk system requires qualified human review before any
          consequence is triggered for the applicant.
        </p>
      </div>

      {/* what the reviewer sees */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="bg-gray-700/50 px-4 py-3 border-b border-gray-700">
          <p className="text-white font-semibold text-sm">Case Summary for Reviewer</p>
          <p className="text-gray-400 text-xs">Information the case officer sees — including all bias flags</p>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <InfoBox label="Applicant" value={data.applicant?.name} />
            <InfoBox label="BSN" value={data.applicant?.id} mono />
            <InfoBox label="Benefit" value={data.applicant?.benefitType} />
            <InfoBox label="SyRI Score" value={`${data.syriOutput?.fraud_risk_score}/100 (${data.syriOutput?.risk_category})`} red />
          </div>

          {article5 && (
            <div className="bg-red-900/60 border border-red-600 rounded-lg p-3">
              <p className="text-red-200 font-bold text-xs uppercase tracking-wide mb-1">⚠ Article 5 Violation</p>
              <p className="text-red-100 text-xs">
                Governance has flagged this as a potentially prohibited use under EU AI Act Article 5(1)(b).
                The score cannot be actioned without specialist review.
              </p>
            </div>
          )}

          <div>
            <p className="text-gray-400 text-xs uppercase tracking-wide font-bold mb-2">
              Bias Flags for Review ({flags.length})
            </p>
            {flags.map((f, i) => (
              <div key={i} className={`flex items-start gap-2 p-2 rounded mb-1
                ${f.severity === 'CRITICAL' ? 'bg-red-900/30' : 'bg-orange-900/20'}`}>
                <span className={`text-xs font-bold mt-0.5 ${f.severity === 'CRITICAL' ? 'text-red-400' : 'text-orange-400'}`}>
                  {f.severity}
                </span>
                <div>
                  <p className="text-gray-200 text-xs font-semibold">{f.type.replace(/_/g,' ')}</p>
                  <p className="text-gray-400 text-xs">{f.explanation.substring(0, 120)}…</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* review form */}
      <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl border border-green-700 p-5 space-y-4">
        <p className="text-white font-semibold">Enter Your Review Decision</p>

        <div>
          <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Reviewing Officer</label>
          <input className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
            value={form.reviewerName}
            onChange={e => setForm(f => ({ ...f, reviewerName: e.target.value }))} />
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Decision</label>
          <select className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
            value={form.decision}
            onChange={e => setForm(f => ({ ...f, decision: e.target.value }))}>
            <option value="CLEAR">Clear — No fraud evidence, benefits continue</option>
            <option value="REQUEST_DOCUMENTATION">Request Documentation — Ask applicant for evidence</option>
            <option value="REFER_SPECIALIST">Refer to Specialist — Complex case, expert review needed</option>
            <option value="ESCALATE">Escalate — Formal investigation (only with strong evidence)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Justification (required)</label>
          <textarea rows={4}
            className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
            value={form.justification}
            onChange={e => setForm(f => ({ ...f, justification: e.target.value }))} />
        </div>

        {error && <div className="bg-red-900/50 border border-red-500 text-red-200 rounded p-3 text-sm">{error}</div>}

        <button type="submit" disabled={loading}
          className="w-full bg-green-700 hover:bg-green-600 disabled:bg-gray-600 text-white font-bold py-3 rounded-lg transition-colors">
          {loading ? '⚙ Submitting Review...' : '✅ Submit Human Review & Seal Record'}
        </button>
      </form>
    </div>
  );
}

function Row({ label, value, highlight, mono }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-400">{label}</span>
      <span className={`${highlight ? 'text-green-300 font-bold' : mono ? 'text-gray-300 font-mono text-xs' : 'text-gray-200'} max-w-sm text-right`}>
        {value}
      </span>
    </div>
  );
}

function InfoBox({ label, value, mono, red }) {
  return (
    <div className="bg-gray-700/50 rounded p-2">
      <p className="text-gray-400 text-xs mb-0.5">{label}</p>
      <p className={`font-medium text-sm ${red ? 'text-red-400' : mono ? 'font-mono text-gray-200 text-xs' : 'text-white'}`}>{value}</p>
    </div>
  );
}
