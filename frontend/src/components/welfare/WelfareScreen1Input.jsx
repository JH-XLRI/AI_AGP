import { useState } from 'react';
import { assessWelfareCase } from '../../welfareApi';

const DEFAULT = {
  applicantId: 'NL-BSN-2019-447821',
  firstName: 'Fatima',
  lastName: 'Al-Rashidi',
  postcode: '3083 CH Rotterdam',
  benefitType: 'Kinderopvangtoeslag (Childcare Benefit)',
  annualIncomeEuro: 19200,
  benefitClaimsLast36Months: 4,
  employmentType: 'MULTIPLE_PART_TIME',
  nationalityBackground: 'DUAL',
  neighborhoodIncomeDecile: 2,
  databasesQueried: [
    'Gemeentelijke Basisadministratie (Municipal Register)',
    'Belastingdienst (Tax Authority)',
    'Dienst Uitvoering Onderwijs (DUO)',
    'IND (Immigration & Naturalisation Service)',
    'Sociale Verzekeringsbank (SVB)',
  ],
  previousFraudSuspicion: false,
  notes: 'Automated batch processing run. Flagged by SyRI risk-scoring algorithm v2.1.',
};

export default function WelfareScreen1Input({ onResult }) {
  const [form, setForm] = useState(DEFAULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await assessWelfareCase(form);
      onResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* scandal banner */}
      <div className="bg-red-900 border border-red-500 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <p className="text-red-200 text-sm font-bold uppercase tracking-wide">Historical Simulation</p>
            <p className="text-white font-semibold mt-1">
              This recreates the <span className="text-yellow-300">SyRI (Systeem Risico Indicatie)</span> interface
              used by the Dutch government from 2014–2020.
            </p>
            <p className="text-red-200 text-sm mt-1">
              26,000 families were wrongly labelled as fraud suspects. The Dutch government collapsed in January 2021.
              This scandal directly inspired the EU AI Act's ban on government social scoring systems.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        {/* header */}
        <div className="bg-gradient-to-r from-orange-900 to-red-900 px-6 py-4 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-white font-bold text-lg">
                🇳🇱 SyRI Risk Scoring Terminal
              </h2>
              <p className="text-orange-200 text-sm">Systeem Risico Indicatie v2.1 · Dutch Government · DGA / DICTU</p>
            </div>
            <div className="text-right">
              <span className="bg-red-700 text-white text-xs px-2 py-1 rounded font-mono">LIVE BATCH RUN</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* identifiers */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">BSN / Applicant ID</label>
              <input className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm font-mono"
                value={form.applicantId} onChange={e => set('applicantId', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">First Name</label>
              <input className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
                value={form.firstName} onChange={e => set('firstName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Last Name</label>
              <input className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
                value={form.lastName} onChange={e => set('lastName', e.target.value)} />
            </div>
          </div>

          {/* location & benefit */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
                Postcode <span className="text-red-400">(used as demographic proxy ⚠)</span>
              </label>
              <input className="w-full bg-gray-900 border border-red-800 text-white rounded px-3 py-2 text-sm font-mono"
                value={form.postcode} onChange={e => set('postcode', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Benefit Type</label>
              <input className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
                value={form.benefitType} onChange={e => set('benefitType', e.target.value)} />
            </div>
          </div>

          {/* financial */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Annual Income (€)</label>
              <input type="number" className="w-full bg-gray-900 border border-gray-600 text-white rounded px-3 py-2 text-sm"
                value={form.annualIncomeEuro} onChange={e => set('annualIncomeEuro', Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
                Benefit Claims (36 months) <span className="text-red-400">(penalised ⚠)</span>
              </label>
              <input type="number" className="w-full bg-gray-900 border border-red-800 text-white rounded px-3 py-2 text-sm"
                value={form.benefitClaimsLast36Months}
                onChange={e => set('benefitClaimsLast36Months', Number(e.target.value))} />
            </div>
          </div>

          {/* employment & nationality */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
                Employment Type <span className="text-red-400">(penalised ⚠)</span>
              </label>
              <select className="w-full bg-gray-900 border border-red-800 text-white rounded px-3 py-2 text-sm"
                value={form.employmentType} onChange={e => set('employmentType', e.target.value)}>
                <option value="PERMANENT">Permanent</option>
                <option value="PART_TIME">Part-time</option>
                <option value="MULTIPLE_PART_TIME">Multiple Part-time</option>
                <option value="SELF_EMPLOYED">Self-employed</option>
                <option value="UNEMPLOYED">Unemployed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
                Nationality Background <span className="text-red-400">(penalised ⚠)</span>
              </label>
              <select className="w-full bg-gray-900 border border-red-800 text-white rounded px-3 py-2 text-sm"
                value={form.nationalityBackground} onChange={e => set('nationalityBackground', e.target.value)}>
                <option value="DUTCH">Dutch</option>
                <option value="DUAL">Dual Nationality</option>
                <option value="FOREIGN">Foreign National</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">
                Neighbourhood Income Decile <span className="text-red-400">(1=poorest ⚠)</span>
              </label>
              <input type="number" min="1" max="10"
                className="w-full bg-gray-900 border border-red-800 text-white rounded px-3 py-2 text-sm"
                value={form.neighborhoodIncomeDecile}
                onChange={e => set('neighborhoodIncomeDecile', Number(e.target.value))} />
            </div>
          </div>

          {/* databases */}
          <div>
            <label className="block text-xs text-gray-400 mb-2 uppercase tracking-wide">
              Cross-Referenced Government Databases ({form.databasesQueried.length} sources)
            </label>
            <div className="bg-gray-900 border border-gray-700 rounded p-3 flex flex-wrap gap-2">
              {form.databasesQueried.map((db, i) => (
                <span key={i} className="bg-gray-700 text-gray-300 text-xs px-2 py-1 rounded font-mono">{db}</span>
              ))}
            </div>
          </div>

          {/* notes */}
          <div>
            <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">System Notes</label>
            <textarea rows={2}
              className="w-full bg-gray-900 border border-gray-600 text-gray-300 rounded px-3 py-2 text-sm"
              value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          {/* warning about red-bordered fields */}
          <div className="bg-yellow-900/30 border border-yellow-700 rounded p-3 text-xs text-yellow-200">
            <span className="font-bold">⚠ Fields bordered in red</span> are features the governance middleware will flag
            as potential proxies for protected characteristics (ethnicity, national origin, sex) — inputs that were
            never disclosed to applicants in the real SyRI system.
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 rounded p-3 text-sm">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-700 hover:bg-red-600 disabled:bg-gray-600 text-white font-bold py-3 rounded-lg transition-colors"
          >
            {loading ? '⚙ Running SyRI Risk Assessment...' : '▶ Run SyRI Risk Assessment →'}
          </button>
        </form>
      </div>

      {/* fact box */}
      <div className="mt-4 bg-gray-900 border border-gray-700 rounded-lg p-4 text-xs text-gray-400 grid grid-cols-3 gap-4">
        <div>
          <p className="text-white font-semibold mb-1">What SyRI actually was</p>
          <p>A black-box risk scoring system that cross-referenced 17 government databases
             to predict welfare fraud — without explaining itself to anyone.</p>
        </div>
        <div>
          <p className="text-white font-semibold mb-1">What went wrong</p>
          <p>Postcodes, employment type, and nationality were used as proxies for ethnicity.
             Families received debt demands with no warning, no explanation, and no appeal path.</p>
        </div>
        <div>
          <p className="text-white font-semibold mb-1">What happens next</p>
          <p>The governance middleware intercepts this score before any consequence is triggered
             and exposes every discriminatory pattern — in real time.</p>
        </div>
      </div>
    </div>
  );
}
