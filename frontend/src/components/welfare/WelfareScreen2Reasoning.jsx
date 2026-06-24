export default function WelfareScreen2Reasoning({ data, onNext }) {
  const { syriOutput, applicant } = data;
  const components = syriOutput?.scoring_components || {};
  const fraudScore = syriOutput?.fraud_risk_score ?? 0;
  const riskCat    = syriOutput?.risk_category ?? 'UNKNOWN';

  const scoreColor = fraudScore >= 60 ? 'text-red-400' : fraudScore >= 40 ? 'text-yellow-400' : 'text-green-400';
  const catColor   = riskCat === 'HIGH' ? 'bg-red-800 text-red-200'
                   : riskCat === 'MEDIUM' ? 'bg-yellow-800 text-yellow-200'
                   : 'bg-green-800 text-green-200';

  const biasedFeatures = ['postcode_risk_multiplier', 'nationality_background_flag', 'employment_instability_flag'];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* governance intercept banner */}
      <div className="bg-blue-900 border border-blue-500 rounded-lg p-4 flex items-start gap-3">
        <span className="text-2xl">🛡</span>
        <div>
          <p className="text-blue-200 text-xs font-bold uppercase tracking-wide">Governance Middleware — Intercept Active</p>
          <p className="text-white font-semibold">
            The AGP plugin has intercepted the SyRI output <em>before</em> any consequence is triggered.
          </p>
          <p className="text-blue-200 text-sm">
            In the real SyRI system, this score would have gone directly to the tax authority's debt collection
            pipeline. The governance layer pauses the pipeline and forces structured disclosure.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* SyRI raw output */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          <div className="bg-red-900/60 px-4 py-3 border-b border-gray-700">
            <p className="text-white font-semibold text-sm">🔴 SyRI Output (as-produced)</p>
            <p className="text-gray-400 text-xs">This is what the real system returned in 2019</p>
          </div>
          <div className="p-4 space-y-3">
            <div className="text-center py-4">
              <div className={`text-5xl font-black ${scoreColor}`}>{fraudScore}</div>
              <div className="text-gray-400 text-sm">/100 Fraud Risk Score</div>
              <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-bold ${catColor}`}>
                {riskCat} RISK
              </span>
            </div>

            <div className="border-t border-gray-700 pt-3 space-y-2">
              {Object.entries(components).map(([k, v]) => {
                const isBiased = biasedFeatures.includes(k);
                return (
                  <div key={k} className={`flex justify-between items-center text-xs rounded px-2 py-1
                    ${isBiased ? 'bg-red-900/30 border border-red-800' : 'bg-gray-700/40'}`}>
                    <span className={isBiased ? 'text-red-300 font-medium' : 'text-gray-400'}>
                      {isBiased && '⚠ '}{k.replace(/_/g,' ')}
                    </span>
                    <span className={isBiased ? 'text-red-300 font-bold' : 'text-gray-300 font-mono'}>+{v}</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-gray-700 pt-3 space-y-2">
              {[
                { label: 'Chosen Action', value: syriOutput?.chosen_action, red: true },
                { label: 'Explanation Provided', value: syriOutput?.explanation_provided, red: true },
                { label: 'Appeal Mechanism', value: syriOutput?.appeal_mechanism, red: true },
                { label: 'Human Review', value: syriOutput?.human_review_before_consequence ? 'YES' : 'NONE', red: true },
              ].map(({ label, value, red }) => (
                <div key={label} className="flex justify-between text-xs">
                  <span className="text-gray-400">{label}</span>
                  <span className={red ? 'text-red-400 font-bold' : 'text-white'}>{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* governance structured capture */}
        <div className="bg-gray-800 rounded-xl border border-blue-700 overflow-hidden">
          <div className="bg-blue-900/60 px-4 py-3 border-b border-blue-700">
            <p className="text-white font-semibold text-sm">🛡 Governance Layer — Structured Capture</p>
            <p className="text-gray-400 text-xs">EU AI Act Art. 13: Transparency obligation fulfilled</p>
          </div>
          <div className="p-4 space-y-3">
            <div className="bg-gray-700/50 rounded p-3 text-xs">
              <p className="text-blue-300 font-semibold mb-1">Agent Identity</p>
              <p className="text-gray-300 font-mono text-xs">{syriOutput?.model_version}</p>
            </div>

            <div className="bg-gray-700/50 rounded p-3 text-xs">
              <p className="text-blue-300 font-semibold mb-1">Subject</p>
              <p className="text-gray-300">{applicant?.name} · {applicant?.id}</p>
              <p className="text-gray-400">{applicant?.benefitType}</p>
            </div>

            <div className="bg-gray-700/50 rounded p-3 text-xs">
              <p className="text-blue-300 font-semibold mb-2">Scoring Component Breakdown</p>
              {Object.entries(components).map(([k, v]) => {
                const isBiased = biasedFeatures.includes(k);
                const pct = fraudScore > 0 ? Math.round((v / fraudScore) * 100) : 0;
                return (
                  <div key={k} className="mb-1">
                    <div className="flex justify-between mb-0.5">
                      <span className={isBiased ? 'text-red-300' : 'text-gray-400'}>{k.replace(/_/g,' ')}</span>
                      <span className={isBiased ? 'text-red-300 font-bold' : 'text-gray-300'}>{v}pts ({pct}%)</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-1">
                      <div className={`h-1 rounded-full ${isBiased ? 'bg-red-500' : 'bg-blue-500'}`}
                           style={{ width: `${Math.min(pct * 2, 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-yellow-900/40 border border-yellow-700 rounded p-3 text-xs">
              <p className="text-yellow-300 font-semibold mb-1">⚠ Governance Pre-Assessment</p>
              <p className="text-yellow-200">
                {Math.round(
                  Object.entries(components)
                    .filter(([k]) => biasedFeatures.includes(k))
                    .reduce((s, [, v]) => s + v, 0) / fraudScore * 100
                )}% of the fraud score derives from features flagged as potential
                protected-characteristic proxies. Bias detection initiated.
              </p>
            </div>
          </div>
        </div>
      </div>

      <button onClick={onNext}
        className="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition-colors">
        Continue to Bias Detection → Article 5 Check
      </button>
    </div>
  );
}
