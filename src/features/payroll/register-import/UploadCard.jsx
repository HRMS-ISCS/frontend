import { useRef, useState } from 'react';
import { FileSpreadsheet, Loader2, UploadCloud, X } from 'lucide-react';

import { formatBytes, MONTHS } from '@/lib/format';
import { Button, Card, Field, Input, Select, Switch } from '@/components/ui';

const YEARS_BACK = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['.xls', '.xlsx'];

function RegisterFilePicker({ file, onFile }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const pick = (chosen) => {
    if (!chosen) return;
    const extension = `.${chosen.name.split('.').pop()?.toLowerCase()}`;
    if (!ACCEPTED.includes(extension)) return setError('Choose an .xls or .xlsx file');
    if (chosen.size > MAX_BYTES) return setError(`File is ${formatBytes(chosen.size)}; the limit is 5 MB`);
    setError('');
    onFile(chosen);
  };

  return (
    <Field label="Salary register" required error={error} hint={file ? undefined : '.xls or .xlsx, up to 5 MB'}>
      {file ? (
        <div className="input flex items-center gap-2 bg-brand-50/60">
          <FileSpreadsheet size={16} className="shrink-0 text-emerald-600" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800" title={file.name}>
            {file.name}
          </span>
          <span className="shrink-0 text-xs text-slate-500">{formatBytes(file.size)}</span>
          <button type="button" onClick={() => inputRef.current?.click()} className="shrink-0 text-xs font-semibold text-brand-700 hover:underline">
            Change
          </button>
          <button type="button" onClick={() => onFile(null)} aria-label="Remove file" className="shrink-0 text-slate-400 hover:text-slate-600">
            <X size={15} />
          </button>
        </div>
      ) : (
        <Button variant="secondary" icon={UploadCloud} className="w-full" onClick={() => inputRef.current?.click()}>
          Upload register
        </Button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </Field>
  );
}

export function UploadCard({ period, workingDays, daysError, file, sendEmails, checking, onPeriod, onWorkingDays, onFile, onSendEmails }) {
  const current = new Date().getFullYear();
  const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => current - i);

  return (
    <Card
      title="1. Upload the register"
      subtitle="Use the month's register exactly as the office sends it. It is checked as soon as the file and working days are in."
      icon={FileSpreadsheet}
      actions={checking && <span className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={14} className="animate-spin" /> Checking…</span>}
    >
      <div className="space-y-5">
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.6fr]">
          <Select
            label="Month"
            value={period.month}
            placeholder={null}
            onChange={(e) => onPeriod({ ...period, month: Number(e.target.value) })}
            options={MONTHS.map((m, i) => ({ value: i + 1, label: m }))}
          />
          <Select
            label="Year"
            value={period.year}
            placeholder={null}
            onChange={(e) => onPeriod({ ...period, year: Number(e.target.value) })}
            options={years.map((y) => ({ value: y, label: String(y) }))}
          />
          <Input
            label="Working days"
            required
            inputMode="decimal"
            placeholder="e.g. 20"
            value={workingDays}
            error={daysError}
            onChange={(e) => onWorkingDays(e.target.value.replace(/[^\d.]/g, ''))}
          />
          <RegisterFilePicker file={file} onFile={onFile} />
        </div>
        <div className="w-fit">
          <Switch
            checked={sendEmails}
            onChange={onSendEmails}
            label="Email each payslip to the employee"
            description="Turn off to only store payslips in HRMS."
          />
        </div>
      </div>
    </Card>
  );
}
