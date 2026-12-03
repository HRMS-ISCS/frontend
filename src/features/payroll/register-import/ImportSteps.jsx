import clsx from 'clsx';
import { Check } from 'lucide-react';

const STEPS = ['Upload register', 'Review rows', 'Generate payslips'];

export function ImportSteps({ current }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li key={label} className="flex items-center gap-3">
            <span className="flex items-center gap-2">
              <span
                className={clsx(
                  'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                  done && 'bg-emerald-500 text-white',
                  active && 'bg-brand-600 text-white',
                  !done && !active && 'bg-slate-200 text-slate-500',
                )}
              >
                {done ? <Check size={14} /> : step}
              </span>
              <span className={clsx('font-medium', active ? 'text-slate-900' : 'text-slate-500')}>{label}</span>
            </span>
            {step < STEPS.length && <span className="hidden h-px w-8 bg-slate-200 sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}
