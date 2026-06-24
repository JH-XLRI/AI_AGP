import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export default function Screen4Validator({ data, onNext }) {
  const v = data.validation;
  const labels = v.options.map((o) => o.action);
  const scores = v.options.map((o) => o.score);
  const chosenIndex = v.options.findIndex((o) => o.action === v.chosen_action);

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Decision Quality Score (/100)',
        data: scores,
        backgroundColor: scores.map((_, i) =>
          i === chosenIndex ? '#EF4444' : '#16A34A'
        ),
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, max: 100 } },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">
          Alternative Validator — AI Auditing AI
        </h2>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          The agent chose to approve. A second, independent AI evaluated all
          options and found a better alternative. This is what human
          oversight under EU AI Act Article 14 looks like in practice.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <Bar data={chartData} options={chartOptions} />
      </div>

      <div
        className={
          'rounded-xl border p-5 ' +
          (v.flagged_suboptimal
            ? 'bg-red-50 border-red-200'
            : 'bg-emerald-50 border-emerald-200')
        }
      >
        <div className="flex items-center gap-2 mb-2">
          <span
            className={
              'text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full ' +
              (v.flagged_suboptimal
                ? 'bg-red-600 text-white'
                : 'bg-emerald-600 text-white')
            }
          >
            {v.flagged_suboptimal ? 'Suboptimal — Blocked' : 'Validated'}
          </span>
          {v.flagged_suboptimal && (
            <span className="text-sm text-red-700 font-medium">
              Best alternative scores {v.uplift_pct}% higher (threshold: {v.suboptimal_threshold_pct}%)
            </span>
          )}
        </div>
        <p className="text-sm text-slate-700">{v.explanation}</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {v.options.map((o) => (
          <div
            key={o.action}
            className={
              'rounded-xl border p-4 ' +
              (o.action === v.chosen_action
                ? 'border-red-300 bg-red-50/40'
                : o.action === v.best_alternative
                ? 'border-emerald-300 bg-emerald-50/40'
                : 'border-slate-200 bg-white')
            }
          >
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold text-sm text-slate-800">{o.action}</div>
              <div className="text-lg font-bold text-navy-900">{o.score}</div>
            </div>
            {o.action === v.chosen_action && (
              <div className="text-[11px] text-red-600 font-medium mb-2">Agent's choice</div>
            )}
            {o.action === v.best_alternative && (
              <div className="text-[11px] text-emerald-600 font-medium mb-2">Recommended alternative</div>
            )}
            <ul className="text-xs text-slate-500 space-y-1">
              <li>Completeness: {o.completeness}</li>
              <li>Risk Minimization: {o.risk_minimization}</li>
              <li>Efficiency: {o.efficiency}</li>
              <li>Policy Compliance: {o.policy_compliance}</li>
            </ul>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button onClick={onNext} className="agp-primary-btn">
          Route to Human Review →
        </button>
      </div>
    </div>
  );
}
