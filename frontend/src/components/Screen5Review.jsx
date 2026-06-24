import React, { useState } from 'react';
import { submitReview } from '../api.js';

export default function Screen5Review({ data, onReviewed }) {
  const [reviewerName, setReviewerName] = useState('Priya Sharma');
  const [submitting, setSubmitting] = useState(false);

  async function decide(decision) {
    setSubmitting(true);
    try {
      await submitReview(data.auditId, reviewerName, decision);
      onReviewed();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">Human Review Queue</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          High/Medium risk decisions — and any decision flagged suboptimal —
          route here before execution, per the governance config's
          approval-routing rules.
        </p>
      </div>

      <div className="bg-white rounded-xl border-2 border-red-300 shadow-sm overflow-hidden">
        <div className="bg-red-600 text-white px-5 py-3 flex items-center justify-between">
          <span className="font-semibold text-sm">Decision Blocked</span>
          <span className="text-xs bg-white/20 rounded-full px-3 py-1">
            Reason: Higher Scoring Alternative Exists
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <Info label="Invoice" value={`${data.invoice.invoiceId} — ${data.invoice.vendorName}`} />
            <Info label="Amount" value={`₹${data.invoice.amountInr.toLocaleString('en-IN')}`} />
            <Info label="Risk Level" value={data.risk.final_risk_level} />
            <Info label="Assigned Reviewer Role" value={data.reviewer} />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <OptionPanel
              title="Option A — Agent's Choice"
              action={data.validation.chosen_action}
              score={data.validation.options.find(o => o.action === data.validation.chosen_action)?.score}
              tone="red"
            />
            <OptionPanel
              title="Option B — Recommended"
              action={data.validation.best_alternative}
              score={data.validation.options.find(o => o.action === data.validation.best_alternative)?.score}
              tone="emerald"
            />
          </div>

          <div className="pt-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Reviewer Name
            </label>
            <input
              className="agp-input max-w-xs"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              disabled={submitting}
              onClick={() => decide('APPROVE')}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5"
            >
              Approve Option B
            </button>
            <button
              disabled={submitting}
              onClick={() => decide('REQUEST_DOCS')}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5"
            >
              Request Docs
            </button>
            <button
              disabled={submitting}
              onClick={() => decide('REJECT')}
              className="bg-slate-200 hover:bg-slate-300 disabled:opacity-60 text-slate-700 text-sm font-medium rounded-lg px-5 py-2.5"
            >
              Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="font-medium text-slate-800">{value}</div>
    </div>
  );
}

function OptionPanel({ title, action, score, tone }) {
  const toneClasses =
    tone === 'red'
      ? 'border-red-200 bg-red-50'
      : 'border-emerald-200 bg-emerald-50';
  return (
    <div className={'rounded-lg border p-4 ' + toneClasses}>
      <div className="text-xs font-semibold uppercase text-slate-500 mb-1">{title}</div>
      <div className="font-semibold text-slate-800">{action}</div>
      <div className="text-sm text-slate-500">Score: {score}/100</div>
    </div>
  );
}
