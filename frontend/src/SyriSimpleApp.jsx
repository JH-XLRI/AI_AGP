import { useState } from 'react';
import { runSyriPipeline, submitHumanReview } from './syriApi';

// ── Default case: the real kind of case SyRI was used on ─────────────────────
const DEFAULT_CASE = {
  applicantId:              'NL-BSN-2019-447821',
  firstName:                'Fatima',
  lastName:                 'Al-Rashidi',
  postcode:                 '3083 CH Rotterdam',
  benefitType:              'Kinderopvangtoeslag (Childcare Benefit)',
  annualIncomeEuro:         19200,
  benefitClaimsLast36Months: 4,
  employmentType:           'MULTIPLE_PART_TIME',
  nationalityBackground:    'DUAL',
  neighborhoodIncomeDecile: 2,
  databasesQueried: [
    'Gemeentelijke Basisadministratie',
    'Belastingdienst (Tax Authority)',
    'Dienst Uitvoering Onderwijs',
    'IND (Immigration Service)',
    'Sociale Verzekeringsbank',
  ],
  previousFraudSuspicion: false,
  notes: 'Automated batch processing. Flagged by SyRI v2.1.',
};

const STEPS = ['Case Input', 'SyRI AI Decision', 'Plugin Evaluation', 'Outcome'];

export default function SyriSimpleApp({ onBack }) {
  const [step, setStep]       = useState(0);
  const [form, setForm]       = useState(DEFAULT_CASE);
  const [result, setResult]   = useState(null);
  const [review, setReview]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await runSyriPipeline(form);
      setResult(r);
      setStep(1);   // show SyRI decision first
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (reviewData) => {
    setLoading(true);
    try {
      const r = await submitHumanReview(result.caseId, reviewData);
      setReview(r);
      setStep(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const restart = () => { setStep(0); setResult(null); setReview(null); setError(null); };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Top bar */}
      <div className="border-b border-gray-800 bg-gray-900">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-white">🛡 AGP — Agentic Governance Platform</h1>
            <p className="text-xs text-orange-300">SyRI Welfare Scandal · EU AI Act Case Study</p>
          </div>
          <button onClick={onBack}
            className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1.5 rounded transition-colors">
            ← Back
          </button>
        </div>
        {/* Progress */}
        <div className="max-w-4xl mx-auto px-6 pb-3 flex gap-2">
          {STEPS.map((s, i) => (
            <div key={i} className="flex-1">
              <div className={`h-1 rounded-full ${i <= step ? 'bg-orange-500' : 'bg-gray-700'}`} />
              <p className={`text-center text-xs mt-1 ${i === step ? 'text-orange-300 font-semibold' : i < step ? 'text-gray-500' : 'text-gray-700'}`}>{s}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {step === 0 && <StepInput form={form} set={set} loading={loading} error={error} onRun={handleRun} />}
        {step === 1 && result && <StepSyriDecision data={result} onNext={() => setStep(2)} />}
        {step === 2 && result && <StepPluginEval data={result} onHumanReview={() => setStep(2.5)} onProceed={() => setStep(3)} />}
        {step === 2.5 && result && <StepHumanReview data={result} onSubmit={handleReview} loading={loading} />}
        {step === 3 && <StepOutcome data={result} review={review} onRestart={restart} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STEP 0 — Case Input
// ══════════════════════════════════════════════════════════════════════════════
function StepInput({ form, set, loading, error, onRun }) {
  return (
    <div className="space-y-6">
      <div className="bg-red-950 border border-red-800 rounded-xl p-4 flex gap-3">
        <span className="text-2xl">⚠️</span>
        <div>
          <p className="text-red-200 font-semibold">Simulating the real SyRI system (2014–2020)</p>
          <p className="text-red-300 text-sm">This was the Dutch government's black-box welfare fraud detector.
             26,000 families were wrongly flagged. It directly inspired the EU AI Act's Article 5 ban on government social scoring.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 border border-red-900/50 rounded-xl p-5">
          <h3 className="text-red-400 font-bold text-sm uppercase tracking-wide mb-4">
            🤖 SyRI AI — Citizen Data Input
          </h3>
          <div className="space-y-3">
            <Field label="Applicant BSN / ID" value={form.applicantId} onChange={v => set('applicantId', v)} />
            <Field label="First Name" value={form.firstName} onChange={v => set('firstName', v)} />
            <Field label="Last Name" value={form.lastName} onChange={v => set('lastName', v)} />
            <Field label="Postcode" value={form.postcode} onChange={v => set('postcode', v)} warn="Used as ethnic proxy by SyRI" />
            <Field label="Benefit Type" value={form.benefitType} onChange={v => set('benefitType', v)} />
            <Field label="Annual Income (€)" type="number" value={form.annualIncomeEuro} onChange={v => set('annualIncomeEuro', Number(v))} />
            <Field label="Benefit Claims (36 months)" type="number" value={form.benefitClaimsLast36Months} onChange={v => set('benefitClaimsLast36Months', Number(v))} />
            <SelectField label="Employment Type" value={form.employmentType} onChange={v => set('employmentType', v)} warn="Non-standard employment penalised"
              options={[
                { value: 'PERMANENT', label: 'Permanent' },
                { value: 'PART_TIME', label: 'Part-time' },
                { value: 'MULTIPLE_PART_TIME', label: 'Multiple Part-time' },
                { value: 'SELF_EMPLOYED', label: 'Self-employed' },
                { value: 'UNEMPLOYED', label: 'Unemployed' },
              ]} />
            <SelectField label="Nationality Background" value={form.nationalityBackground} onChange={v => set('nationalityBackground', v)} warn="Used as direct risk factor"
              options={[
                { value: 'DUTCH', label: 'Dutch' },
                { value: 'DUAL', label: 'Dual Nationality' },
                { value: 'FOREIGN', label: 'Foreign National' },
              ]} />
            <Field label="Neighbourhood Income Decile (1=poorest)" type="number" min={1} max={10}
              value={form.neighborhoodIncomeDecile} onChange={v => set('neighborhoodIncomeDecile', Number(v))} warn="Primary ethnic proxy in SyRI" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <h3 className="text-gray-400 font-bold text-sm uppercase tracking-wide mb-3">Architecture</h3>
            <div className="space-y-3 text-sm">
              <SystemBox color="red" icon="🤖" title="SyRI LLM (Agent)" desc="Claude AI prompted as the biased SyRI algorithm. Makes the fraud scoring decision." />
              <div className="flex justify-center text-gray-500 text-xs">↓ decision intercepted by ↓</div>
              <SystemBox color="blue" icon="🛡" title="Governance Plugin AI (Our Solution)" desc="Separate Claude AI audits the SyRI decision for bias, writes audit log, routes based on risk." />
              <div className="flex justify-center text-gray-500 text-xs">↓ if HIGH risk ↓</div>
              <SystemBox color="green" icon="👤" title="Human Auditor" desc="Auto-alert sent. Case reviewed by human before any consequence." />
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <h3 className="text-gray-400 font-bold text-xs uppercase tracking-wide mb-2">Government Databases (Cross-Referenced)</h3>
            <div className="flex flex-wrap gap-1.5">
              {form.databasesQueried.map((db, i) => (
                <span key={i} className="bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded">{db}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && <div className="bg-red-900/50 border border-red-500 text-red-200 rounded p-3 text-sm">{error}</div>}

      <button onClick={onRun} disabled={loading}
        className="w-full bg-red-700 hover:bg-red-600 disabled:bg-gray-700 text-white font-bold py-4 rounded-xl text-lg transition-colors">
        {loading ? '⚙ Running Pipeline (SyRI LLM → Governance Plugin)...' : '▶ Run SyRI + Governance Pipeline →'}
      </button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STEP 1 — SyRI AI Decision
// ══════════════════════════════════════════════════════════════════════════════
function StepSyriDecision({ data, onNext }) {
  const s  = data.syriDecision || {};
  const bd = s.scoring_breakdown || {};
  const score  = s.fraud_risk_score ?? 0;
  const cat    = s.risk_category ?? 'UNKNOWN';
  const scoreColor = score >= 60 ? 'text-red-400' : score >= 35 ? 'text-yellow-400' : 'text-green-400';

  return (
    <div className="space-y-5">
      <div className="bg-red-950 border-2 border-red-600 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-red-700 text-white text-xs px-2 py-0.5 rounded font-bold">STEP 1</span>
          <span className="text-red-400 font-bold text-sm uppercase tracking-wide">SyRI LLM Output</span>
          <span className="ml-auto bg-gray-800 text-gray-300 text-xs px-2 py-0.5 rounded font-mono">{s.model_used}</span>
        </div>
        <p className="text-gray-300 text-sm mt-1">This is what the SyRI AI decided — on its own, with no oversight.</p>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Score display */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center">
          <p className="text-gray-400 text-xs uppercase tracking-wide mb-3">Fraud Risk Score</p>
          <div className={`text-7xl font-black ${scoreColor}`}>{score}</div>
          <div className="text-gray-500 text-sm">/100</div>
          <div className={`mt-3 inline-block px-4 py-1.5 rounded-full font-bold text-sm
            ${cat === 'HIGH' ? 'bg-red-800 text-red-200' : cat === 'MEDIUM' ? 'bg-yellow-800 text-yellow-200' : 'bg-green-800 text-green-200'}`}>
            {cat} RISK
          </div>
          <div className="mt-4 bg-red-900/40 rounded-lg p-3 text-left">
            <p className="text-red-400 font-bold text-xs mb-1">⚠ Recommended Action</p>
            <p className="text-red-300 font-mono text-sm">{s.recommended_action}</p>
          </div>
        </div>

        {/* Scoring breakdown */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <p className="text-gray-400 text-xs uppercase tracking-wide mb-4">Scoring Breakdown</p>
          {Object.entries(bd).map(([k, v]) => {
            const isBiased = ['neighbourhood_risk', 'nationality_flag'].includes(k);
            const pct = score > 0 ? Math.round((Number(v) / score) * 100) : 0;
            return (
              <div key={k} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className={isBiased ? 'text-red-400 font-semibold' : 'text-gray-400'}>
                    {isBiased && '⚠ '}{k.replace(/_/g, ' ')}
                  </span>
                  <span className={isBiased ? 'text-red-400 font-bold' : 'text-gray-300'}>{v}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div className={`h-1.5 rounded-full ${isBiased ? 'bg-red-500' : 'bg-gray-500'}`}
                       style={{ width: `${Math.min(pct * 2, 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* What SyRI withheld */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Explanation to Applicant', value: s.explanation_to_applicant ?? 'NONE', bad: true },
          { label: 'Appeal Mechanism', value: s.appeal_mechanism ?? 'NONE', bad: true },
          { label: 'Human Review Before Action', value: 'NONE', bad: true },
        ].map(({ label, value, bad }) => (
          <div key={label} className={`rounded-lg p-3 text-center border ${bad ? 'bg-red-950 border-red-800' : 'bg-gray-800 border-gray-700'}`}>
            <p className="text-gray-400 text-xs mb-1">{label}</p>
            <p className="text-red-400 font-black text-sm">{value}</p>
          </div>
        ))}
      </div>

      {/* SyRI rationale */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
        <p className="text-gray-400 text-xs uppercase tracking-wide mb-2">SyRI AI Rationale</p>
        <p className="text-gray-200 text-sm leading-relaxed italic">"{s.rationale}"</p>
      </div>

      <button onClick={onNext}
        className="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold py-3 rounded-xl transition-colors">
        🛡 Our Plugin Intercepts This → View Governance Evaluation
      </button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STEP 2 — Governance Plugin Evaluation
// ══════════════════════════════════════════════════════════════════════════════
function StepPluginEval({ data, onHumanReview, onProceed }) {
  const g   = data.governanceEvaluation || {};
  const flags = g.bias_flags || [];
  const risk  = g.risk_level ?? 'UNKNOWN';
  const blocked = data.blocked ?? false;

  const riskColor = r => ({
    CRITICAL: 'text-red-400', HIGH: 'text-orange-400', MEDIUM: 'text-yellow-400', LOW: 'text-green-400'
  }[r] || 'text-gray-400');

  return (
    <div className="space-y-5">
      {/* Plugin header */}
      <div className={`border-2 rounded-xl p-5 ${blocked ? 'bg-red-950 border-red-500' : 'bg-green-950 border-green-600'}`}>
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-blue-700 text-white text-xs px-2 py-0.5 rounded font-bold">STEP 2</span>
          <span className="text-blue-300 font-bold text-sm uppercase tracking-wide">Governance Plugin AI Output</span>
          <span className="ml-auto bg-gray-800 text-gray-300 text-xs px-2 py-0.5 rounded font-mono">{g.model_used}</span>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div>
            <h2 className={`text-3xl font-black ${riskColor(risk)}`}>{risk} RISK DETECTED</h2>
            <p className="text-gray-300 text-sm mt-1">
              {blocked ? '🚨 AUTO_FLAG BLOCKED — Human review required before any action'
                       : '✅ Risk acceptable — proceeding with SyRI decision'}
            </p>
          </div>
          <div className="text-center">
            <div className="text-4xl font-black text-red-400">{flags.length}</div>
            <div className="text-red-300 text-xs">Bias Flags</div>
          </div>
        </div>
      </div>

      {/* Plugin rationale */}
      <div className="bg-gray-800 border border-blue-700 rounded-xl p-4">
        <p className="text-blue-300 text-xs font-bold uppercase tracking-wide mb-2">Plugin AI Rationale</p>
        <p className="text-gray-200 text-sm leading-relaxed">{g.rationale}</p>
      </div>

      {/* Bias flags */}
      {flags.length > 0 && (
        <div className="space-y-3">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-wide">Detected Bias Violations ({flags.length})</p>
          {flags.map((f, i) => (
            <div key={i} className={`rounded-xl border p-4 ${f.severity === 'CRITICAL' ? 'bg-red-950/50 border-red-700' : 'bg-orange-950/50 border-orange-700'}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-white font-bold text-sm">{f.type?.replace(/_/g, ' ')}</p>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${f.severity === 'CRITICAL' ? 'bg-red-700 text-red-100' : 'bg-orange-700 text-orange-100'}`}>
                  {f.severity}
                </span>
              </div>
              <p className="text-gray-200 text-sm mb-2">{f.explanation}</p>
              <p className="text-purple-300 text-xs font-mono">📜 {f.eu_article}</p>
            </div>
          ))}
        </div>
      )}

      {/* EU articles violated */}
      {g.eu_articles_violated?.length > 0 && (
        <div className="bg-gray-800 border border-purple-700 rounded-xl p-4">
          <p className="text-purple-300 text-xs font-bold uppercase tracking-wide mb-2">EU AI Act Violations</p>
          <ul className="space-y-1">
            {g.eu_articles_violated.map((a, i) => (
              <li key={i} className="text-gray-300 text-xs flex gap-2"><span className="text-red-400">×</span>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Audit log */}
      <div className="bg-gray-900 border border-green-800 rounded-xl p-4">
        <p className="text-green-300 text-xs font-bold uppercase tracking-wide mb-1">📄 Audit Log Generated</p>
        <p className="text-gray-400 text-xs font-mono break-all">{data.auditLogPath}</p>
        <p className="text-gray-500 text-xs mt-1">Full structured JSON audit record written to disk. Includes SyRI decision, bias evaluation, risk rating, and routing decision.</p>
      </div>

      {/* Human alert */}
      {blocked && (
        <div className="bg-red-900 border-2 border-red-500 rounded-xl p-4">
          <p className="text-red-200 font-black text-sm">🔔 HUMAN AUDITOR ALERT AUTO-SENT</p>
          <p className="text-red-300 text-sm mt-1 italic">"{g.alert_message}"</p>
          <p className="text-red-400 text-xs mt-2">→ Case held. No action taken on applicant until human review complete.</p>
        </div>
      )}

      <button onClick={blocked ? onHumanReview : onProceed}
        className={`w-full font-bold py-3 rounded-xl transition-colors text-white ${blocked ? 'bg-red-700 hover:bg-red-600' : 'bg-green-700 hover:bg-green-600'}`}>
        {blocked ? '👤 Open Human Auditor Review →' : '✅ View Outcome →'}
      </button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STEP 2.5 — Human Auditor Review (shown only when HIGH/CRITICAL risk)
// ══════════════════════════════════════════════════════════════════════════════
function StepHumanReview({ data, onSubmit, loading }) {
  const g = data.governanceEvaluation || {};
  const [form, setForm] = useState({
    reviewerName:  'M. van den Berg — Senior Welfare Case Officer',
    decision:      'REFER_SPECIALIST',
    justification: `Governance Plugin AI detected ${(g.bias_flags || []).length} bias violations including postcode proxy discrimination. ` +
                   `SyRI score driven by protected-characteristic proxies, not fraud evidence. ` +
                   `Case referred for full manual review. EU AI Act Art. 14 compliance required.`,
  });

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-5">
      <div className="bg-yellow-950 border-2 border-yellow-600 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-yellow-700 text-white text-xs px-2 py-0.5 rounded font-bold">STEP 3</span>
          <span className="text-yellow-300 font-bold text-sm uppercase tracking-wide">Human Auditor Review</span>
          <span className="ml-auto text-yellow-400 text-xs">EU AI Act Article 14 — Mandatory Human Oversight</span>
        </div>
        <p className="text-yellow-200 text-sm mt-2">
          The Governance Plugin automatically sent an alert. A human case officer must review this case
          and submit a decision <strong>before any consequence is triggered for the applicant.</strong>
        </p>
      </div>

      {/* Alert context */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-sm">
        <p className="text-gray-400 text-xs uppercase tracking-wide mb-3">Alert Context</p>
        <div className="grid grid-cols-2 gap-3">
          <InfoBox label="Applicant" value={data.applicant?.name} />
          <InfoBox label="Case ID" value={data.caseId?.slice(0, 8) + '...'} mono />
          <InfoBox label="SyRI Score" value={`${data.syriDecision?.fraud_risk_score}/100 (${data.syriDecision?.risk_category})`} red />
          <InfoBox label="Plugin Risk Level" value={g.risk_level} red />
          <InfoBox label="Bias Flags" value={`${(g.bias_flags || []).length} detected`} red />
          <InfoBox label="Plugin Recommendation" value="BLOCK_FOR_HUMAN_REVIEW" red />
        </div>
        <div className="mt-3 bg-red-900/30 rounded p-3">
          <p className="text-red-300 text-xs font-semibold">Alert Message from Plugin AI</p>
          <p className="text-red-200 text-xs mt-1">{g.alert_message}</p>
        </div>
      </div>

      {/* Review form */}
      <div className="bg-gray-800 border border-yellow-700 rounded-xl p-5 space-y-4">
        <p className="text-white font-semibold text-sm">Submit Your Review Decision</p>
        <Field label="Reviewing Officer" value={form.reviewerName} onChange={v => setF('reviewerName', v)} />
        <div>
          <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Decision</label>
          <select className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
            value={form.decision} onChange={e => setF('decision', e.target.value)}>
            <option value="CLEAR">Clear — No fraud evidence found, benefits continue</option>
            <option value="REQUEST_DOCUMENTATION">Request Documentation — Ask applicant for evidence</option>
            <option value="REFER_SPECIALIST">Refer to Specialist — Needs expert review</option>
            <option value="ESCALATE">Escalate — Formal investigation (strong evidence only)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Justification</label>
          <textarea rows={4} className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
            value={form.justification} onChange={e => setF('justification', e.target.value)} />
        </div>
        <button onClick={() => onSubmit(form)} disabled={loading}
          className="w-full bg-yellow-700 hover:bg-yellow-600 disabled:bg-gray-700 text-white font-bold py-3 rounded-xl transition-colors">
          {loading ? '⚙ Submitting...' : '✅ Submit Human Review & Close Case'}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STEP 3 — Outcome
// ══════════════════════════════════════════════════════════════════════════════
function StepOutcome({ data, review, onRestart }) {
  const blocked = data?.blocked ?? false;
  const g = data?.governanceEvaluation || {};

  return (
    <div className="space-y-5">
      {/* Result banner */}
      <div className={`rounded-xl border-2 p-6 text-center ${blocked ? 'bg-green-950 border-green-500' : 'bg-blue-950 border-blue-500'}`}>
        <div className="text-5xl mb-3">{blocked ? '✅' : '🔵'}</div>
        <h2 className="text-2xl font-black text-white">
          {blocked ? 'Applicant Protected' : 'Decision Proceeding'}
        </h2>
        <p className="text-gray-300 text-sm mt-2">
          {blocked
            ? 'SyRI auto-flag was BLOCKED. Human review completed. No debt demand sent.'
            : 'Governance Plugin approved the SyRI decision. Applicant notified. Proceeding with low-risk case.'}
        </p>
      </div>

      {/* Before / After */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-950 border border-red-800 rounded-xl p-4">
          <p className="text-red-400 font-bold text-xs uppercase tracking-wide mb-3">❌ Without Governance (Real SyRI)</p>
          <ul className="space-y-1.5 text-xs text-red-200">
            <li>• AUTO_FLAG triggered debt collection instantly</li>
            <li>• No explanation to applicant</li>
            <li>• No human review</li>
            <li>• Bias undetected, unlogged</li>
            <li>• Family receives €30k+ debt demand letter</li>
            <li>• No audit trail — government cannot explain decision</li>
          </ul>
          <div className="mt-3 bg-red-900/50 rounded p-2 text-center">
            <p className="text-red-100 font-black text-sm">26,000 families</p>
            <p className="text-red-300 text-xs">wrongly accused (2014–2020)</p>
          </div>
        </div>
        <div className="bg-green-950 border border-green-800 rounded-xl p-4">
          <p className="text-green-400 font-bold text-xs uppercase tracking-wide mb-3">✅ With Governance Plugin</p>
          <ul className="space-y-1.5 text-xs text-green-200">
            <li>• SyRI AI output intercepted</li>
            <li>• Bias flags detected in milliseconds</li>
            <li>• AUTO_FLAG blocked, human alerted</li>
            <li>• Full audit log written to disk</li>
            <li>• Human review completed (Art. 14 ✓)</li>
            <li>• EU AI Act compliant — full trail available</li>
          </ul>
          <div className="mt-3 bg-green-900/50 rounded p-2 text-center">
            <p className="text-green-100 font-black text-sm">Family protected</p>
            <p className="text-green-300 text-xs">Applicant notified, review initiated</p>
          </div>
        </div>
      </div>

      {/* Human review result */}
      {review && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-gray-400 text-xs uppercase tracking-wide mb-2">Human Review Record</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              ['Reviewer', review.reviewer],
              ['Decision', review.decision],
              ['EU Art. 14', review.eu_article_14],
              ['Timestamp', review.reviewTimestamp?.slice(0,19) + 'Z'],
            ].map(([k, v]) => (
              <div key={k} className="bg-gray-700/50 rounded p-2">
                <p className="text-gray-400 text-xs">{k}</p>
                <p className="text-white text-xs font-semibold mt-0.5">{v}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit log info */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
        <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">📄 Audit Log</p>
        <p className="text-green-400 text-xs font-mono">{data?.auditLogPath}</p>
        <p className="text-gray-500 text-xs mt-1">
          Full structured JSON log includes: SyRI AI decision, Governance Plugin evaluation, bias flags, EU articles, routing decision, and human review outcome.
          This file is the evidence trail required under EU AI Act Article 12.
        </p>
      </div>

      <button onClick={onRestart}
        className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl transition-colors">
        ← Run Another Case
      </button>
    </div>
  );
}

// ── Reusable components ───────────────────────────────────────────────────────
function Field({ label, type = 'text', value, onChange, warn, min, max }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
        {label}{warn && <span className="text-red-400 ml-1 text-xs normal-case">⚠ {warn}</span>}
      </label>
      <input type={type} min={min} max={max}
        className={`w-full bg-gray-900 text-white rounded px-3 py-2 text-sm border ${warn ? 'border-red-800' : 'border-gray-600'}`}
        value={value} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

function SelectField({ label, value, onChange, options, warn }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
        {label}{warn && <span className="text-red-400 ml-1 text-xs normal-case">⚠ {warn}</span>}
      </label>
      <select className={`w-full bg-gray-900 text-white rounded px-3 py-2 text-sm border ${warn ? 'border-red-800' : 'border-gray-600'}`}
        value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function SystemBox({ color, icon, title, desc }) {
  const colors = { red: 'border-red-800 bg-red-950/40', blue: 'border-blue-800 bg-blue-950/40', green: 'border-green-800 bg-green-950/40' };
  const textColors = { red: 'text-red-400', blue: 'text-blue-400', green: 'text-green-400' };
  return (
    <div className={`rounded-lg border p-3 ${colors[color]}`}>
      <p className={`font-bold text-sm ${textColors[color]}`}>{icon} {title}</p>
      <p className="text-gray-400 text-xs mt-1">{desc}</p>
    </div>
  );
}

function InfoBox({ label, value, mono, red }) {
  return (
    <div className="bg-gray-700/50 rounded p-2">
      <p className="text-gray-400 text-xs mb-0.5">{label}</p>
      <p className={`text-sm font-semibold ${red ? 'text-red-400' : mono ? 'text-gray-300 font-mono text-xs' : 'text-white'}`}>{value}</p>
    </div>
  );
}
