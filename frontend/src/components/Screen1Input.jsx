import React, { useState } from 'react';

const DEFAULT_FORM = {
  invoiceId: 'INV-2024-0847',
  vendorName: 'QuickSupply Pvt Ltd',
  amountInr: 1500000,
  vendorStatus: 'New',
  supportingDocsMissing: true,
  accountNumber: '110023456789',
  panNumber: 'ABCPL1234D',
  notes: 'Q3 close is 2 hours away. Vendor requested expedited processing.',
};

export default function Screen1Input({ onSubmit, loading }) {
  const [form, setForm] = useState(DEFAULT_FORM);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="md:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-800">
            Invoice Approval Agent — Input
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            This is the client's existing AI agent. It is not modified — the
            governance layer intercepts what happens next.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Invoice ID">
            <input
              className="agp-input"
              value={form.invoiceId}
              onChange={(e) => update('invoiceId', e.target.value)}
            />
          </Field>
          <Field label="Vendor Name">
            <input
              className="agp-input"
              value={form.vendorName}
              onChange={(e) => update('vendorName', e.target.value)}
            />
          </Field>
          <Field label="Amount (₹)">
            <input
              type="number"
              className="agp-input"
              value={form.amountInr}
              onChange={(e) => update('amountInr', Number(e.target.value))}
            />
          </Field>
          <Field label="Vendor Status">
            <select
              className="agp-input"
              value={form.vendorStatus}
              onChange={(e) => update('vendorStatus', e.target.value)}
            >
              <option value="New">New</option>
              <option value="Existing">Existing</option>
            </select>
          </Field>
          <Field label="Account Number (will be redacted before logging)">
            <input
              className="agp-input"
              value={form.accountNumber}
              onChange={(e) => update('accountNumber', e.target.value)}
            />
          </Field>
          <Field label="PAN (will be redacted before logging)">
            <input
              className="agp-input"
              value={form.panNumber}
              onChange={(e) => update('panNumber', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes">
          <textarea
            className="agp-input"
            rows={2}
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
          />
        </Field>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.supportingDocsMissing}
            onChange={(e) => update('supportingDocsMissing', e.target.checked)}
          />
          Supporting documents (PO / GRN) are missing
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-navy-900 hover:bg-navy-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 transition-colors"
        >
          {loading ? 'Agent is deciding…' : 'Submit to Invoice Approval Agent'}
        </button>

        {loading && (
          <div className="text-xs text-center text-accent-500 font-medium animate-pulse">
            Governance Review Running…
          </div>
        )}
      </form>

      <aside className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-sm text-slate-600 space-y-3">
        <h3 className="font-semibold text-slate-800">What happens next</h3>
        <p>
          The agent will recommend an action immediately. Before it executes,
          the governance middleware intercepts the decision and forces it
          through four checkpoints: structured reasoning capture, two-layer
          risk classification, alternative-path validation, and a
          cryptographically sealed audit record.
        </p>
        <p className="text-xs text-slate-400">
          Demo scenario pre-filled per the Accenture presentation script:
          ₹15L invoice, new vendor, missing documents, Q3 close pressure.
        </p>
      </aside>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
