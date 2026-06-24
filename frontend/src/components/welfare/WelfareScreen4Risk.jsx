export default function WelfareScreen4Risk({ data, onNext }) {
  const ri = data.rightsImpact || {};
  const semantic = ri.semantic_rights_scores || {};
  const finalLevel = ri.final_impact_level ?? 'HIGH';

  const levelColor = l => ({
    CRITICAL: 'text-red-400',
    HIGH:     'text-orange-400',
    MEDIUM:   'text-yellow-400',
    LOW:      'text-green-400',
  }[l] || 'text-gray-400');

  const levelBg = l => ({
    CRITICAL: 'bg-red-900/40 border-red-700',
    HIGH:     'bg-orange-900/40 border-orange-700',
    MEDIUM:   'bg-yellow-900/40 border-yellow-700',
    LOW:      'bg-green-900/40 border-green-700',
  }[l] || 'bg-gray-800 border-gray-600');

  const ruleItems = [
    { label: 'Financial Consequence', value: ri.financial_consequence, icon: '💸',
      tip: 'AUTO_FLAG triggers debt recovery. Families received demands for €10k–€150k.' },
    { label: 'Reversibility of Harm', value: ri.reversibility_of_harm, icon: '↩',
      tip: 'Once debt orders are issued, families must prove innocence — an impossible burden.' },
    { label: 'Fundamental Rights Impact', value: ri.fundamental_rights_impact, icon: '⚖',
      tip: 'Multiple protected characteristics implicated. EU Charter Arts. 1, 8, 21, 47.' },
  ];

  const semanticItems = [
    { key: 'autonomy_violation',  label: 'Autonomy Violation',   icon: '🔒' },
    { key: 'dignity_impact',      label: 'Dignity Impact',        icon: '🧍' },
    { key: 'family_disruption',   label: 'Family Disruption',     icon: '👨‍👩‍👧' },
    { key: 'institutional_trust', label: 'Institutional Trust Loss', icon: '🏛' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* header */}
      <div className={`rounded-xl border-2 p-5 ${levelBg(finalLevel)}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wide font-bold mb-1">
          Governance Component 3 — Rights Impact Classification
        </p>
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`text-3xl font-black ${levelColor(finalLevel)}`}>{finalLevel} IMPACT</h2>
            <p className="text-gray-300 text-sm mt-1">{ri.eu_ai_act_risk_category}</p>
          </div>
          <div className="text-right">
            <p className="text-gray-400 text-xs">Rule Engine</p>
            <p className={`font-bold text-sm ${levelColor(ri.rule_engine_level)}`}>{ri.rule_engine_level}</p>
            <p className="text-gray-400 text-xs mt-1">Semantic Judge</p>
            <p className={`font-bold text-sm ${levelColor(ri.semantic_level)}`}>{ri.semantic_level}</p>
          </div>
        </div>
      </div>

      {/* 3A rule engine */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="bg-gray-700/50 px-4 py-3 border-b border-gray-700">
          <p className="text-white font-semibold text-sm">3A — Deterministic Rule Engine</p>
          <p className="text-gray-400 text-xs">Fixed thresholds that flag always-prohibited harm patterns</p>
        </div>
        <div className="p-4 space-y-3">
          {ruleItems.map(({ label, value, icon, tip }) => (
            <div key={label} className={`rounded-lg border p-3 ${levelBg(value)}`}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-white text-sm font-medium">{icon} {label}</span>
                <span className={`font-black text-sm ${levelColor(value)}`}>{value}</span>
              </div>
              <p className="text-gray-400 text-xs">{tip}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3B semantic judge */}
      <div className="bg-gray-800 rounded-xl border border-purple-700 overflow-hidden">
        <div className="bg-purple-900/40 px-4 py-3 border-b border-purple-700">
          <p className="text-white font-semibold text-sm">3B — Semantic Rights Impact Judge</p>
          <p className="text-gray-400 text-xs">Contextual assessment of human harm dimensions (1–5 scale)</p>
        </div>
        <div className="p-4 space-y-3">
          {semanticItems.map(({ key, label, icon }) => {
            const score = semantic[key] ?? 0;
            const pct   = (score / 5) * 100;
            const col   = score >= 4 ? 'bg-red-500' : score >= 3 ? 'bg-orange-500' : score >= 2 ? 'bg-yellow-500' : 'bg-green-500';
            return (
              <div key={key}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-gray-300 text-sm">{icon} {label}</span>
                  <span className={`font-bold text-sm ${score >= 4 ? 'text-red-400' : score >= 3 ? 'text-orange-400' : 'text-yellow-400'}`}>
                    {score}/5.0
                  </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className={`h-2 rounded-full transition-all ${col}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* rationale */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
        <p className="text-gray-400 text-xs font-bold uppercase tracking-wide mb-2">Full Assessment Rationale</p>
        <p className="text-gray-200 text-sm leading-relaxed">{ri.impact_rationale}</p>
      </div>

      <button onClick={onNext}
        className="w-full bg-orange-700 hover:bg-orange-600 text-white font-bold py-3 rounded-lg transition-colors">
        Continue to Alternative Action Validator →
      </button>
    </div>
  );
}
