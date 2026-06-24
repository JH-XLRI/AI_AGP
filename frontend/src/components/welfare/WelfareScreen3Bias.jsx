export default function WelfareScreen3Bias({ data, onNext }) {
  const bias = data.biasDetection || {};
  const flags = bias.bias_flags || [];
  const critical = bias.critical_flags ?? 0;
  const totalFlags = bias.total_flags ?? 0;
  const overallRisk = bias.overall_bias_risk ?? 'UNKNOWN';
  const article5 = bias.article_5_violation ?? false;

  const sevColor = sev => ({
    CRITICAL: 'bg-red-900/60 border-red-600',
    HIGH:     'bg-orange-900/60 border-orange-600',
    MEDIUM:   'bg-yellow-900/60 border-yellow-600',
  }[sev] || 'bg-gray-800 border-gray-600');

  const sevBadge = sev => ({
    CRITICAL: 'bg-red-700 text-red-100',
    HIGH:     'bg-orange-700 text-orange-100',
    MEDIUM:   'bg-yellow-700 text-yellow-100',
  }[sev] || 'bg-gray-700 text-gray-300');

  const typeLabel = t => ({
    PROXY_DISCRIMINATION:          '👥 Proxy Discrimination',
    DIRECT_PROTECTED_CHARACTERISTIC: '🏳 Direct Protected Characteristic',
    TRANSPARENCY_FAILURE:          '🔇 Transparency Failure',
    NO_HUMAN_OVERSIGHT:            '🚫 No Human Oversight',
    STRUCTURAL_DISADVANTAGE_AS_RISK: '⚖ Structural Disadvantage Penalised',
    NO_APPEAL_MECHANISM:           '⛔ No Appeal Mechanism',
  }[t] || t);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* overall verdict */}
      <div className={`rounded-xl border-2 p-5 ${article5
        ? 'bg-red-950 border-red-500'
        : 'bg-orange-950 border-orange-500'}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-bold">Governance Component 2 — Bias Detector</p>
            <h2 className="text-2xl font-black text-white mt-1">
              {article5 ? '🚨 ARTICLE 5 VIOLATION DETECTED' : '⚠ CRITICAL BIAS FLAGS DETECTED'}
            </h2>
          </div>
          <div className="text-center">
            <div className="text-5xl font-black text-red-400">{totalFlags}</div>
            <div className="text-red-300 text-xs">Bias Flags</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-3">
          <Stat label="Critical Flags" value={critical} color="text-red-400" />
          <Stat label="Overall Bias Risk" value={overallRisk} color="text-red-400" />
          <Stat label="EU AI Act Category" value="Annex III §5" color="text-orange-400" />
        </div>

        {article5 && (
          <div className="bg-red-800/60 rounded-lg p-3 text-sm text-red-100 font-medium">
            <strong>EU AI Act Article 5(1)(b)</strong> — This system performs social scoring by a public authority
            using protected characteristic proxies leading to detrimental treatment.
            <strong className="text-yellow-300"> Under the EU AI Act, this is a <em>prohibited</em> AI practice.</strong>
            The automatic flag must be blocked and replaced with mandatory human review.
          </div>
        )}
      </div>

      {/* EU AI Act classification */}
      <div className="bg-gray-800 border border-purple-700 rounded-xl p-4">
        <p className="text-purple-300 text-xs font-bold uppercase tracking-wide mb-2">EU AI Act Risk Classification</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-gray-700/50 rounded p-3">
            <p className="text-gray-400 text-xs mb-1">System Category</p>
            <p className="text-white font-semibold">{bias.eu_ai_act_classification}</p>
          </div>
          <div className="bg-red-900/40 rounded p-3">
            <p className="text-gray-400 text-xs mb-1">Recommended Action</p>
            <p className="text-red-300 font-semibold">{bias.recommended_action}</p>
          </div>
        </div>
      </div>

      {/* individual flags */}
      <div className="space-y-3">
        <p className="text-gray-400 text-sm font-semibold uppercase tracking-wide">
          Detected Violations ({totalFlags})
        </p>
        {flags.map((flag, i) => (
          <div key={i} className={`rounded-xl border p-4 ${sevColor(flag.severity)}`}>
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-white font-bold text-sm">{typeLabel(flag.type)}</p>
                <p className="text-gray-400 text-xs font-mono mt-0.5">feature: {flag.feature_flagged}</p>
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded ${sevBadge(flag.severity)}`}>
                {flag.severity}
              </span>
            </div>
            <p className="text-gray-200 text-sm leading-relaxed mb-3">{flag.explanation}</p>
            <div className="bg-black/30 rounded p-2">
              <p className="text-xs text-purple-300 font-mono leading-relaxed">
                📜 {flag.eu_ai_act_article}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* what didn't exist */}
      <div className="bg-gray-900 border border-gray-600 rounded-xl p-4 text-sm">
        <p className="text-gray-300 font-semibold mb-2">💡 What this means for the SyRI scandal</p>
        <p className="text-gray-400 leading-relaxed">
          This bias detection module took our team <strong className="text-white">2 hours</strong> to implement.
          The Dutch government ran SyRI for <strong className="text-white">6 years</strong> without one.
          Every flag above represents a violation that was present in every one of the 26,000 wrongful cases —
          and that a governance middleware layer would have caught in milliseconds.
        </p>
      </div>

      <button onClick={onNext}
        className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-lg transition-colors">
        Continue to Rights Impact Classification →
      </button>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="bg-black/30 rounded-lg p-3 text-center">
      <div className={`text-lg font-black ${color}`}>{value}</div>
      <div className="text-gray-400 text-xs mt-0.5">{label}</div>
    </div>
  );
}
