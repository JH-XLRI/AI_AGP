import React from 'react';

const RISK_COLORS = {
  LOW: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  MEDIUM: 'bg-amber-100 text-amber-700 border-amber-200',
  HIGH: 'bg-red-100 text-red-700 border-red-200',
};

export default function Screen3Risk({ data, onNext }) {
  const risk = data.risk;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">Risk Classification</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          The rule engine handles the obvious cases — amount, new vendor. The
          semantic judge handles the nuanced ones. Final risk is always the
          more conservative of the two.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <RiskCard label="Financial Exposure" level={risk.financial_exposure} />
        <RiskCard label="Vendor Risk" level={risk.vendor_risk} />
        <RiskCard label="Documentation Risk" level={risk.documentation_risk} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-700">
            Final Risk Level
          </h3>
          <span
            className={
              'text-sm font-bold px-4 py-1.5 rounded-full border ' +
              RISK_COLORS[risk.final_risk_level]
            }
          >
            {risk.final_risk_level}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <div className="text-xs font-semibold uppercase text-slate-400 mb-2">
              Component 3A — Rule Engine (Deterministic)
            </div>
            <div className="text-sm text-slate-600">
              Result: <span className="font-medium text-slate-800">{risk.rule_engine_level}</span>
              <p className="mt-1 text-slate-500">
                Hard threshold checks, zero AI involvement — predictable and
                fully auditable.
              </p>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase text-slate-400 mb-2">
              Component 3B — Semantic Judge (LLM)
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <DimensionScore label="Reversibility" value={risk.semantic_judge_scores.reversibility} />
              <DimensionScore label="Exposure" value={risk.semantic_judge_scores.exposure} />
              <DimensionScore label="Behavioral Novelty" value={risk.semantic_judge_scores.behavioral_novelty} />
              <DimensionScore label="Regulatory Footprint" value={risk.semantic_judge_scores.regulatory_footprint} />
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-600 mt-5 bg-slate-50 border border-slate-100 rounded-lg p-3">
          {risk.risk_rationale}
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={onNext} className="agp-primary-btn">
          Continue to Alternative Validator →
        </button>
      </div>
    </div>
  );
}

function RiskCard({ label, level }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div
        className={
          'inline-block mt-2 text-sm font-bold px-3 py-1 rounded-full border ' +
          RISK_COLORS[level]
        }
      >
        {level}
      </div>
    </div>
  );
}

function DimensionScore({ label, value }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-base font-bold text-navy-900">{value} / 5</div>
    </div>
  );
}
