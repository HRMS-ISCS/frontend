import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Check, Search } from 'lucide-react';

import { formatINR } from '@/lib/format';
import { Alert, Badge, Button, Modal } from '@/components/ui';
import { namesOverlap } from './names';
import { ROW_STATUS } from './rowStatus';

const MAX_RESULTS = 30;

function FigureRows({ rows }) {
  return rows.map(([label, value, strong]) => (
    <div key={label} className={clsx('flex justify-between py-1', strong && 'border-t border-slate-200 pt-2 font-semibold text-slate-900')}>
      <span>{label}</span>
      <span className="tabular">{formatINR(value)}</span>
    </div>
  ));
}

function Breakdown({ figures, workingDays }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <span>Paid days <b className="text-slate-900">{figures.days} / {workingDays}</b></span>
        <span>Gross salary <b className="text-slate-900">{formatINR(figures.total_salary)}</b></span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Earnings</p>
          <FigureRows
            rows={[
              ['Basic', figures.basic],
              ['HRA', figures.hra],
              ['Conveyance', figures.conveyance],
              ['CCA (Sp Allow)', figures.special_allowance],
              ['Total earnings', figures.gross_payable, true],
            ]}
          />
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Deductions</p>
          <FigureRows
            rows={[
              ['PF', figures.pf],
              ['ESI', figures.esi],
              ['Professional tax', figures.professional_tax],
              ['TDS', figures.tds],
              ['Health insurance', figures.medical_insurance],
              ['Total deductions', figures.total_deductions, true],
            ]}
          />
        </div>
      </div>
      <div className="flex justify-between rounded-lg bg-brand-50 px-3 py-2 text-base font-semibold text-brand-800">
        <span>Net salary</span>
        <span className="tabular">{formatINR(figures.net_salary)}</span>
      </div>
    </div>
  );
}

function EmployeeChooser({ row, employees, busy, onAssign }) {
  const [query, setQuery] = useState('');
  const [pending, setPending] = useState(null);

  const options = useMemo(() => {
    const suggested = new Set(row.candidates.map((c) => c.employee_id));
    const q = query.trim().toLowerCase();
    const matches = (e) => !q || e.name.toLowerCase().includes(q) || e.employee_id.toLowerCase().includes(q);
    return [
      ...row.candidates.filter(matches).map((c) => ({ ...c, suggested: true })),
      ...employees.filter((e) => !suggested.has(e.employee_id) && matches(e)),
    ].slice(0, MAX_RESULTS);
  }, [row.candidates, employees, query]);

  const choose = (employee) => {
    if (namesOverlap(row.sheet_name, employee.name)) onAssign(row.sheet_row, employee.employee_id);
    else setPending(employee);
  };

  if (pending) {
    return (
      <Alert tone="warning" title="These names don't match" icon={AlertTriangle}>
        <p>
          The sheet says <b>{row.sheet_name}</b>, but you picked <b>{pending.name}</b> ({pending.employee_id}). Their payslip
          and salary would go to this person.
        </p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="danger" disabled={busy} onClick={() => onAssign(row.sheet_row, pending.employee_id)}>
            Yes, it's the same person
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPending(null)}>
            Choose again
          </Button>
        </div>
      </Alert>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-100 px-3">
        <Search size={14} className="text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search external employees by name or ID"
          className="w-full border-0 py-2.5 text-sm focus:outline-none focus:ring-0"
        />
      </div>
      <ul className="max-h-56 overflow-y-auto py-1 scrollbar-thin">
        {options.length === 0 && <li className="px-3 py-5 text-center text-sm text-slate-500">No matching employee in HRMS</li>}
        {options.map((e) => (
          <li key={e.employee_id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose(e)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-800">{e.name}</span>
                <span className="block text-xs text-slate-500">{e.employee_id}</span>
              </span>
              {e.suggested && <Badge tone="info">Suggested</Badge>}
              {row.match === 'assigned' && row.employee_id === e.employee_id && <Check size={16} className="text-brand-600" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RowDetailsDialog({ row, workingDays, employees, busy, onClose, onAssign, onToggleSkip }) {
  if (!row) return null;
  const automatic = row.match === 'exact_name' || row.match === 'same_words';
  const status = ROW_STATUS[row.status];

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={row.sheet_name}
      description={`Sheet row ${row.sheet_row}`}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={() => onToggleSkip(row.sheet_row)}>
            {row.status === 'skipped' ? 'Include this row' : 'Skip this row'}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Badge tone={status.tone} dot>{status.label}</Badge>
          {row.status === 'needs_employee' && <span className="text-sm text-slate-500">{status.hint}</span>}
        </div>

        {row.errors.length > 0 && (
          <Alert tone="danger" title="Fix these in the register, or skip the row">
            <ul className="list-disc space-y-1 pl-4">{row.errors.map((e) => <li key={e}>{e}</li>)}</ul>
          </Alert>
        )}
        {row.warnings.length > 0 && (
          <Alert tone="warning">
            <ul className="list-disc space-y-1 pl-4">{row.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          </Alert>
        )}

        <section className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-800">HRMS employee</h4>
          {automatic ? (
            <p className="text-sm text-slate-600">
              Matched to <b className="text-slate-900">{row.employee_name}</b> ({row.employee_id})
              {row.match === 'same_words' ? ' · same name, different word order' : ' · same name'}
            </p>
          ) : (
            <>
              {row.match === 'assigned' && (
                <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span>
                    Assigned to <b>{row.employee_name}</b> ({row.employee_id})
                  </span>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAssign(row.sheet_row, null)}>
                    Clear
                  </Button>
                </div>
              )}
              <EmployeeChooser key={row.employee_id || 'none'} row={row} employees={employees} busy={busy} onAssign={onAssign} />
              <p className="text-xs text-slate-500">Not in the list? Add the employee in HRMS first, or skip this row for now.</p>
            </>
          )}
        </section>

        {row.figures && (
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-800">Payslip figures (from the sheet)</h4>
            <Breakdown figures={row.figures} workingDays={workingDays} />
          </section>
        )}
      </div>
    </Modal>
  );
}
