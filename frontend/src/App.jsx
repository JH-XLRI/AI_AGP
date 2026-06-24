import React, { useState } from 'react';
import Screen1Input from './components/Screen1Input.jsx';
import Screen2Reasoning from './components/Screen2Reasoning.jsx';
import Screen3Risk from './components/Screen3Risk.jsx';
import Screen4Validator from './components/Screen4Validator.jsx';
import Screen5Review from './components/Screen5Review.jsx';
import Screen6Audit from './components/Screen6Audit.jsx';
import SyriSimpleApp from './SyriSimpleApp.jsx';
import { processInvoice } from './api.js';

const STEP_LABELS = [
  'Invoice Input',
  'Reasoning Capture',
  'Risk Classification',
  'Alternative Validator',
  'Human Review',
  'Audit Report',
];

export default function App() {
  const [demoMode, setDemoMode] = useState(null); // null = chooser, 'invoice' | 'syri'

  if (demoMode === 'syri') {
    return <SyriSimpleApp onBack={() => setDemoMode(null)} />;
  }

  if (demoMode === null) {
    return <DemoChooser onChoose={setDemoMode} />;
  }

  return <InvoiceDemo onSwitchDemo={() => setDemoMode(null)} />;
}

function DemoChooser({ onChoose }) {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-black text-white">🛡 AGP — Agentic Governance Platform</h1>
        <p className="text-gray-400 mt-2">AI Governance Middleware Prototype · EU AI Act Compliance</p>
      </div>
      <div className="grid grid-cols-2 gap-6 max-w-3xl w-full">
        {/* Invoice Demo */}
        <button onClick={() => onChoose('invoice')}
          className="group bg-gray-800 hover:bg-blue-900 border-2 border-gray-700 hover:border-blue-500 rounded-2xl p-6 text-left transition-all">
          <div className="text-3xl mb-3">🧾</div>
          <h2 className="text-xl font-bold text-white mb-2">Invoice Approval Demo</h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-4">
            An AI agent approves supplier invoices. The governance middleware intercepts the decision,
            captures reasoning, classifies financial risk, and routes to human review.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['Financial Risk', 'Reasoning Capture', 'Audit Trail'].map(t => (
              <span key={t} className="bg-blue-900/60 text-blue-300 text-xs px-2 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
          <p className="text-blue-400 text-sm font-semibold mt-4 group-hover:text-blue-300">Start Invoice Demo →</p>
        </button>

        {/* SyRI Demo */}
        <button onClick={() => onChoose('syri')}
          className="group bg-gray-800 hover:bg-red-900 border-2 border-gray-700 hover:border-red-500 rounded-2xl p-6 text-left transition-all">
          <div className="text-3xl mb-3">🇳🇱</div>
          <h2 className="text-xl font-bold text-white mb-2">SyRI Scandal Demo</h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-4">
            Two separate AI systems: <strong className="text-white">SyRI LLM</strong> makes the biased decision,
            then our <strong className="text-white">Governance Plugin AI</strong> intercepts it, writes an audit log,
            and auto-alerts a human if risk is HIGH.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['SyRI LLM', 'Plugin AI', 'Auto-Alert', 'Audit Log'].map(t => (
              <span key={t} className="bg-red-900/60 text-red-300 text-xs px-2 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
          <p className="text-red-400 text-sm font-semibold mt-4 group-hover:text-red-300">Start SyRI Demo →</p>
        </button>
      </div>
      <p className="text-gray-600 text-xs mt-8">
        Inspired by the Dutch Kinderopvangtoeslag scandal · EU AI Act (Regulation 2024/1689)
      </p>
    </div>
  );
}

function InvoiceDemo({ onSwitchDemo }) {
  const [step, setStep] = useState(1);
  const [governanceResult, setGovernanceResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleInvoiceSubmit(invoiceForm) {
    setLoading(true);
    setError(null);
    try {
      const result = await processInvoice(invoiceForm);
      setGovernanceResult(result);
      setStep(2);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          'Could not reach the governance backend. Is the Spring Boot API running on :8080?'
      );
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setGovernanceResult(null);
    setStep(1);
    setError(null);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 text-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Agentic AI Governance Platform
            </h1>
            <p className="text-xs text-slate-300">
              Governance Middleware Prototype — Invoice Approval Agent Demo
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] uppercase tracking-wider bg-white/10 border border-white/20 rounded-full px-3 py-1">
              EU AI Act Ready
            </span>
            <button onClick={onSwitchDemo}
              className="text-xs bg-white/10 hover:bg-white/20 text-gray-300 px-3 py-1.5 rounded transition-colors">
              ← Switch Demo
            </button>
          </div>
        </div>
        <Stepper step={step} />
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {step === 1 && (
          <Screen1Input onSubmit={handleInvoiceSubmit} loading={loading} />
        )}
        {step === 2 && governanceResult && (
          <Screen2Reasoning
            data={governanceResult}
            onNext={() => setStep(3)}
          />
        )}
        {step === 3 && governanceResult && (
          <Screen3Risk data={governanceResult} onNext={() => setStep(4)} />
        )}
        {step === 4 && governanceResult && (
          <Screen4Validator data={governanceResult} onNext={() => setStep(5)} />
        )}
        {step === 5 && governanceResult && (
          <Screen5Review
            data={governanceResult}
            onReviewed={() => setStep(6)}
          />
        )}
        {step === 6 && governanceResult && (
          <Screen6Audit data={governanceResult} onRestart={reset} />
        )}
      </main>
    </div>
  );
}

function Stepper({ step }) {
  return (
    <div className="max-w-6xl mx-auto px-6 pb-3">
      <ol className="flex flex-wrap gap-2 text-xs">
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1;
          const active = num === step;
          const done = num < step;
          return (
            <li
              key={label}
              className={
                'flex items-center gap-1.5 px-3 py-1.5 rounded-full border ' +
                (active
                  ? 'bg-accent-500 border-accent-500 text-white'
                  : done
                  ? 'bg-white/10 border-white/30 text-white'
                  : 'border-white/10 text-slate-400')
              }
            >
              <span
                className={
                  'w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ' +
                  (active || done ? 'bg-white text-navy-900' : 'bg-white/10')
                }
              >
                {num}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
