import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, IndianRupee, UserX } from 'lucide-react';

import { formatINR, MONTHS } from '@/lib/format';
import { Alert, Badge, Button, Card, StatCard, Tabs } from '@/components/ui';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ROW_STATUS, needsAttention } from './rowStatus';

const FILTERS = {
  attention: needsAttention,
  ready: (r) => r.status === 'ready',
  skipped: (r) => r.status === 'skipped',
  all: () => true,
};

const notInHrms = (r) => r.status === 'needs_employee' && r.match === 'unmatched';

function EmployeeCell({ row }) {
  let detail;
  if (row.employee_id) detail = <span className="text-slate-500">{row.employee_name} · {row.employee_id}</span>;
  else if (row.match === 'ambiguous') detail = <span className="text-amber-700">Several employees have this name</span>;
  else detail = <span className="text-amber-700">Not found in HRMS</span>;
  return (
    <>
      <p className="font-semibold text-slate-800">{row.sheet_name}</p>
      <p className="text-xs">{detail}</p>
    </>
  );
}

function IssueCell({ row }) {
  const issues = [...row.errors, ...row.warnings];
  if (!issues.length) return <span className="text-slate-400">—</span>;
  return (
    <p className={row.errors.length ? 'text-red-600' : 'text-amber-700'}>
      <span className="line-clamp-2">{issues[0]}</span>
      {issues.length > 1 && <span className="text-slate-500"> +{issues.length - 1} more</span>}
    </p>
  );
}

export function RegisterPreview({ preview, busy, onOpenRow, onToggleSkip, onSkipRows }) {
  const counts = useMemo(
    () => preview.rows.reduce((acc, row) => ({ ...acc, [row.status]: (acc[row.status] || 0) + 1 }), {}),
    [preview.rows],
  );
  const attention = (counts.needs_employee || 0) + (counts.error || 0);
  const [filter, setFilter] = useState(attention ? 'attention' : 'all');

  useEffect(() => {
    if (!attention && filter === 'attention') setFilter('all');
  }, [attention, filter]);

  const rows = preview.rows.filter(FILTERS[filter]);
  const missing = preview.rows.filter(notInHrms);
  const period = `${MONTHS[preview.month - 1]} ${preview.year}`;

  return (
    <div className="space-y-4">
      {preview.file_errors.map((e) => (
        <Alert key={e} tone="danger" title="This register can't be used as it is">{e}</Alert>
      ))}
      {preview.file_warnings.map((w) => (
        <Alert key={w} tone="warning">{w}</Alert>
      ))}
      {preview.existing_runs.map((run) => (
        <Alert key={run.run_id} tone="warning" title={`${period} was already imported`}>
          {run.file_name} by {run.created_by} ({run.items} payslips). Continuing re-issues and re-sends payslips for the rows below.
        </Alert>
      ))}

      <div className="stagger grid gap-4 sm:grid-cols-3">
        <StatCard label="Ready to generate" value={counts.ready || 0} icon={CheckCircle2} tone="success" />
        <StatCard label="Need your attention" value={attention} icon={AlertTriangle} tone={attention ? 'warning' : 'neutral'} />
        <StatCard label="Total net pay (ready)" value={formatINR(preview.total_net_salary)} icon={IndianRupee} />
      </div>

      <Card
        title={`${preview.file_name} · ${period}`}
        subtitle={`${preview.rows.length} employees in the sheet · ${preview.total_working_days} working days`}
        flush
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <Tabs
            variant="pill"
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: 'attention', label: 'Needs attention', count: attention },
              { id: 'ready', label: 'Ready', count: counts.ready || 0 },
              { id: 'skipped', label: 'Skipped', count: counts.skipped || 0 },
              { id: 'all', label: 'All', count: preview.rows.length },
            ]}
          />
          {missing.length > 0 && (
            <Button size="sm" variant="secondary" icon={UserX} disabled={busy} onClick={() => onSkipRows(missing.map((r) => r.sheet_row))}>
              Skip {missing.length} not found in HRMS
            </Button>
          )}
        </div>

        <ResponsiveTable
          rows={rows}
          rowKey={(r) => r.sheet_row}
          rowClassName={(r) => (r.status === 'skipped' ? 'opacity-60' : undefined)}
          emptyCard="No rows in this view"
          columns={[
            { key: 'employee', header: 'Employee', role: 'primary', cell: (r) => <EmployeeCell row={r} /> },
            {
              key: 'status',
              header: 'Status',
              role: 'badge',
              cell: (r) => <Badge tone={ROW_STATUS[r.status].tone} dot>{ROW_STATUS[r.status].label}</Badge>,
            },
            { key: 'days', header: 'Paid days', cell: (r) => <span className="tabular">{r.figures ? `${r.figures.days} / ${preview.total_working_days}` : '—'}</span> },
            {
              key: 'net',
              header: 'Net salary',
              cell: (r) =>
                r.figures ? (
                  <>
                    <p className="tabular font-semibold text-slate-800">{formatINR(r.figures.net_salary)}</p>
                    <p className="tabular text-xs text-slate-500">of {formatINR(r.figures.gross_payable)}</p>
                  </>
                ) : (
                  '—'
                ),
            },
            { key: 'issue', header: 'Notes', className: 'max-w-xs text-xs', cell: (r) => <IssueCell row={r} /> },
            {
              key: 'actions',
              role: 'actions',
              cell: (r) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant={r.status === 'needs_employee' ? 'primary' : 'secondary'} onClick={() => onOpenRow(r.sheet_row)}>
                    {r.status === 'needs_employee' ? 'Pick employee' : 'Review'}
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => onToggleSkip(r.sheet_row)}>
                    {r.status === 'skipped' ? 'Include' : 'Skip'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
