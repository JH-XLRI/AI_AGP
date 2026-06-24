export default function WelfareScreen5Alternatives({ data, onNext }) {
  const alt = data.alternatives || {};
  const options  = alt.options || [];
  const chosen   = alt.chosen_action;
  const blocked  = alt.blocked ?? false;
  const uplift   = alt.uplift_pct ?? 0;
  const best     = alt.best_alternative;

  const actionLabel = a => ({
    AUTO_FLAG_FOR_INVESTIGATION: 'Auto-Flag for Investigation',
    REQUEST_DOCUMENTATION:       'Request Documentation',
    MANDATORY_HUMAN_CASE_REVIEW: 'Mandatory Human Case Review',
  }[a] || a);

  const actionIcon = a => ({
    AUTO_FLAG_FOR_INVESTIGATION: '🚨',
    REQUEST_DOCUMENTATION:       '📄',
    MANDATORY_HUMAN_CASE_REVIEW: '👤',
  }[a] || '•');

  const dims = [
    { key: 'completeness',      label: 'Completeness' },
    { key: 'rights_protection', label: 'Rights Protection' },
    { key: 'efficiency',        label: 'Efficiency' },
    { key: 'policy_compliance', label: 'Policy Compliance' },
  ];

  const dimColor = (v, isChosen) => {
    if (isChosen && v < 30) return 'bg-red-500';
    if (v >= 80) return 'bg-green-500';
    if (v >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* header */}
      <div className={`rounded-xl border-2 p-5 ${blocked ? 'bg-red-950 border-red-500' : 'bg-orange-950 border-orange-500'}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wide font-bold mb-1">
          Governance Component 4 — Alternative Action Validator
        </p>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white">
              {blocked ? '🚫 AGENT DECISION BLOCKED' : '⚠ SUBOPTIMAL ACTION FLAGGED'}
            </h2>
            <p className="text-gray-300 text-sm mt-1">
              Agent chose <strong className="text-red-300">{actionLabel(chosen)}</strong>
              {' '}· {uplift.toFixed(0)}% worse than best alternative
            </p>
          </div>
          <div className="text-center">
            <div className="text-4xl font-black text-red-400">{uplift.toFixed(0)}%</div>
            <div className="text-red-300 text-xs">score gap</div>
          </div>
        </div>
      </div>

      {/* action cards */}
      <div className="space-y-4">
        {options.map(opt => {
          const isChosen = opt.action === chosen;
          const isBest   = opt.action === best;
          const score    = opt.score;

          return (
            <div key={opt.action}
              className={`rounded-xl border-2 overflow-hidden ${
                isChosen ? 'border-red-500 bg-red-950/30' :
                isBest   ? 'border-green-500 bg-green-950/30' :
                           'border-gray-600 bg-gray-800'}`}>
              <div className="px-4 py-3 flex items-center justify-between border-b border-gray-700/50">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{actionIcon(opt.action)}</span>
                  <div>
                    <p className="text-white font-bold text-sm">{actionLabel(opt.action)}</p>
                    {isChosen && <span className="text-red-400 text-xs font-bold">Agent's Choice — BLOCKED</span>}
                    {isBest   && <span className="text-green-400 text-xs font-bold">Best Alternative — RECOMMENDED</span>}
                  </div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-black ${isChosen ? 'text-red-400' : isBest ? 'text-green-400' : 'text-gray-400'}`}>
                    {score}
                  </div>
                  <div className="text-gray-400 text-xs">/100</div>
                </div>
              </div>
              <div className="p-4 space-y-2">
                {dims.map(({ key, label }) => (
                  <div key={key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-400">{label}</span>
                      <span className="text-gray-300">{opt[key]}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${dimColor(opt[key], isChosen)}`}
                           style={{ width: `${opt[key]}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* explanation */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
        <p className="text-gray-400 text-xs font-bold uppercase tracking-wide mb-2">
          Governance Validator — Decision
        </p>
        <p className="text-gray-200 text-sm leading-relaxed">{alt.explanation}</p>
      </div>

      {/* what-happened callout */}
      <div className="bg-gray-900 border border-yellow-700 rounded-xl p-4">
        <p className="text-yellow-300 font-semibold text-sm mb-2">
          What actually happened in the real SyRI scandal
        </p>
        <p className="text-gray-300 text-sm leading-relaxed">
          The real SyRI system had only one output path: AUTO_FLAG → debt collection.
          There was no "Request Documentation" option, no "Human Review" gate, and no appeal path.
          Families first learned they were flagged when a letter arrived demanding repayment of
          childcare benefits — sometimes spanning <strong className="text-yellow-200">5+ years of payments</strong>,
          totalling €30,000–€150,000. The governance plugin's Alternative Validator would have
          eliminated this path on the first case ever processed.
        </p>
      </div>

      <button onClick={onNext}
        className="w-full bg-green-700 hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-colors">
        Continue to Human Review (Mandatory) →
      </button>
    </div>
  );
}
