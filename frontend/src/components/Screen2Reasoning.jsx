import React from 'react';

export default function Screen2Reasoning({ data, onNext }) {
  const r = data.reasoning;

  return (
    <div className="space-y-6">
      <ScreenHeader
        title="Reasoning Capture"
        subtitle="This is not a log dump. This is structured reasoning the agent was forced to produce before it could act — what EU AI Act Article 13 requires."
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <Block label="Goal">
          <p className="text-sm text-slate-700">{r.goal}</p>
        </Block>

        <Block label="Data Accessed + Why">
          <ul className="space-y-2">
            {r.data_accessed.map((d, i) => (
              <li key={i} className="text-sm bg-slate-50 rounded-lg p-3 border border-slate-100">
                <span className="font-medium text-slate-800">{d.source}: </span>
                <span className="text-slate-600">{d.purpose}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block label="Alternatives Considered">
          <ul className="grid sm:grid-cols-3 gap-3">
            {r.alternatives_considered.map((a, i) => (
              <li
                key={i}
                className="text-sm rounded-lg p-3 border border-slate-200 bg-slate-50"
              >
                <div className="font-medium text-slate-800">{a.action}</div>
                <div className="text-slate-500 text-xs mt-1">{a.description}</div>
              </li>
            ))}
          </ul>
        </Block>

        <Block label="Rules Applied">
          <div className="flex flex-wrap gap-2">
            {r.rules_applied.map((rule, i) => (
              <span
                key={i}
                className="text-xs bg-navy-900/5 text-navy-900 border border-navy-900/10 rounded-full px-3 py-1"
              >
                {rule}
              </span>
            ))}
          </div>
        </Block>

        <Block label="Confidence">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold text-navy-900">
              {Math.round(r.confidence * 100)}%
            </div>
            <p className="text-sm text-slate-600">{r.confidence_reason}</p>
          </div>
        </Block>

        <div className="text-xs text-slate-400 border-t border-slate-100 pt-3">
          Model: {r.model_version}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={onNext} className="agp-primary-btn">
          Continue to Risk Classification →
        </button>
      </div>
    </div>
  );
}

function ScreenHeader({ title, subtitle }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-3xl">{subtitle}</p>
    </div>
  );
}

function Block({ label, children }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
        {label}
      </div>
      {children}
    </div>
  );
}
