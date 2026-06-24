import { useState } from 'react';
import WelfareScreen1Input      from './components/welfare/WelfareScreen1Input';
import WelfareScreen2Reasoning  from './components/welfare/WelfareScreen2Reasoning';
import WelfareScreen3Bias       from './components/welfare/WelfareScreen3Bias';
import WelfareScreen4Risk       from './components/welfare/WelfareScreen4Risk';
import WelfareScreen5Alternatives from './components/welfare/WelfareScreen5Alternatives';
import WelfareScreen6Review     from './components/welfare/WelfareScreen6Review';
import WelfareScreen7Audit      from './components/welfare/WelfareScreen7Audit';

const STEPS = [
  'Case Input',
  'SyRI Reasoning',
  'Bias Detection',
  'Rights Impact',
  'Alternatives',
  'Human Review',
  'Audit Report',
];

export default function WelfareDemoApp({ onSwitchDemo }) {
  const [step, setStep]   = useState(0);
  const [data, setData]   = useState(null);

  const handleResult = result => {
    setData(result);
    setStep(1);
  };

  const next = () => setStep(s => s + 1);

  const restart = () => {
    setStep(0);
    setData(null);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* top bar */}
      <div className="border-b border-gray-700 bg-gray-800">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xl">🛡</span>
              <div>
                <h1 className="text-lg font-bold text-white">AGP — Agentic Governance Platform</h1>
                <p className="text-xs text-orange-300 font-medium">
                  SyRI Welfare Fraud Demo · Dutch Childcare Benefits Scandal · EU AI Act Case Study
                </p>
              </div>
            </div>
          </div>
          <button onClick={onSwitchDemo}
            className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1.5 rounded transition-colors">
            ← Switch to Invoice Demo
          </button>
        </div>

        {/* progress bar */}
        <div className="max-w-4xl mx-auto px-6 pb-4">
          <div className="flex gap-1">
            {STEPS.map((s, i) => (
              <div key={i} className="flex-1">
                <div className={`h-1 rounded-full transition-all ${i <= step ? 'bg-orange-500' : 'bg-gray-600'}`} />
                <p className={`text-center text-xs mt-1 truncate
                  ${i === step ? 'text-orange-300 font-semibold' : i < step ? 'text-gray-400' : 'text-gray-600'}`}>
                  {s}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* screen content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {step === 0 && <WelfareScreen1Input onResult={handleResult} />}
        {step === 1 && data && <WelfareScreen2Reasoning data={data} onNext={next} />}
        {step === 2 && data && <WelfareScreen3Bias      data={data} onNext={next} />}
        {step === 3 && data && <WelfareScreen4Risk      data={data} onNext={next} />}
        {step === 4 && data && <WelfareScreen5Alternatives data={data} onNext={next} />}
        {step === 5 && data && <WelfareScreen6Review    data={data} onNext={next} />}
        {step === 6 && data && <WelfareScreen7Audit     data={data} onRestart={restart} />}
      </div>
    </div>
  );
}
