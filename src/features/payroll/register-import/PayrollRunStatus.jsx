import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Loader2, RotateCcw, Trash2, XCircle } from 'lucide-react';

import { payrollImportApi } from '@/api';
import { formatDateTime, formatINR, MONTHS } from '@/lib/format';
import { Alert, Badge, Button, Card, Checkbox, ConfirmDialog, ErrorState, ProgressBar, Skeleton, StatCard, useToast } from '@/components/ui';
import { ResponsiveTable } from '@/components/ResponsiveTable';

const POLL_MS = 3000;

function itemBadge(item, sendEmails) {
  if (item.status === 'done') {
    return item.emailed_at ? <Badge tone="success" dot>Emailed</Badge> : <Badge tone="success" dot>Stored</Badge>;
  }
  if (item.status === 'failed') return <Badge tone="danger" dot>Failed</Badge>;
  if (item.last_error) return <Badge tone="warning" dot>Retrying</Badge>;
  if (item.status === 'pending') return <Badge dot>Queued</Badge>;
  return <Badge tone="info" dot>{sendEmails ? 'Sending' : 'Storing'}</Badge>;
}

function DeleteImportDialog({ run, open, onClose, onDeleted }) {
  const toast = useToast();
  const [withdraw, setWithdraw] = useState(false);
  const issued = run.items.filter((i) => i.status === 'done' || i.status === 'stored' || i.status === 'sending').length;
  const remove = useMutation({
    mutationFn: () => payrollImportApi.remove(run.id, withdraw),
    onSuccess: (res) => {
      const kept = res.payslips_kept.map((k) => `${k.employee_name}: ${k.reason}`).join(' ');
      toast.success(
        withdraw ? `${res.payslips_removed} payslip${res.payslips_removed === 1 ? '' : 's'} withdrawn. ${kept}` : 'Issued payslips were kept.',
        `Import #${run.id} deleted`,
      );
      onDeleted();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={() => remove.mutate()}
      loading={remove.isPending}
      title={`Delete import #${run.id}?`}
      confirmLabel="Delete import"
      message={
        <div className="space-y-3">
          <p>Queued payslips are cancelled. Emails already sent cannot be recalled, and Document Dispatch History keeps its record.</p>
          {issued > 0 && (
            <Checkbox
              checked={withdraw}
              onChange={setWithdraw}
              label={`Also withdraw the ${issued} payslip${issued === 1 ? '' : 's'} this import issued`}
              description="Removes them from employees' Payslips pages. A payslip replaced later by another import or upload is kept."
            />
          )}
        </div>
      }
    />
  );
}

export function PayrollRunStatus({ runId, onBack }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { data: run, error, isLoading, refetch } = useQuery({
    queryKey: ['payroll-imports', runId],
    queryFn: () => payrollImportApi.get(runId),
    refetchInterval: (query) => (query.state.data?.state === 'processing' ? POLL_MS : false),
  });
  const retry = useMutation({
    mutationFn: () => payrollImportApi.retry(runId),
    onSuccess: (res) => {
      toast.success(`${res.requeued} payslip${res.requeued === 1 ? '' : 's'} queued again`);
      queryClient.invalidateQueries({ queryKey: ['payroll-imports'] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const total = run.items.length;
  const done = run.counts.done;
  const failed = run.counts.failed;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBack}>
        All imports
      </Button>
      <div className="stagger grid gap-4 sm:grid-cols-3">
        <StatCard label={run.send_emails ? 'Emailed' : 'Stored'} value={`${done} / ${total}`} icon={CheckCircle2} tone="success" />
        <StatCard label="In progress" value={total - done - failed} icon={Loader2} tone={run.state === 'processing' ? 'brand' : 'neutral'} />
        <StatCard label="Failed" value={failed} icon={XCircle} tone={failed ? 'danger' : 'neutral'} />
      </div>
      <ProgressBar value={total ? ((done + failed) / total) * 100 : 0} tone={failed ? 'warning' : 'brand'} />

      {run.state === 'completed' && (
        <Alert tone="success" title={run.send_emails ? 'All payslips were emailed' : 'All payslips were stored'}>
          {total} payslip{total === 1 ? ' is' : 's are'} on employees' Payslips pages and in Document Dispatch History.
        </Alert>
      )}

      {run.state === 'completed_with_failures' && (
        <Alert
          tone="danger"
          title="Some payslips were not delivered"
          action={
            <Button size="sm" icon={RotateCcw} loading={retry.isPending} onClick={() => retry.mutate()}>
              Retry failed
            </Button>
          }
        >
          Fix the cause shown against each one (for example the employee's email in HRMS), then retry.
        </Alert>
      )}

      <Card
        title={`Import #${run.id} · ${MONTHS[run.month - 1]} ${run.year}`}
        subtitle={`${run.file_name} · ${run.total_working_days} working days · by ${run.created_by} on ${formatDateTime(run.created_at)}`}
        actions={
          <>
            <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setConfirmDelete(true)}>
              Delete import
            </Button>
            <Button variant="secondary" size="sm" onClick={onBack}>New import</Button>
          </>
        }
        flush
      >
        <ResponsiveTable
          rows={run.items}
          rowKey={(i) => i.id}
          columns={[
            {
              key: 'employee',
              header: 'Employee',
              role: 'primary',
              cell: (i) => (
                <>
                  <p className="font-semibold text-slate-800">{i.employee_name}</p>
                  <p className="text-xs text-slate-500">{i.employee_id} · {i.email}</p>
                </>
              ),
            },
            { key: 'status', header: 'Status', role: 'badge', cell: (i) => itemBadge(i, run.send_emails) },
            { key: 'net', header: 'Net salary', cell: (i) => <span className="tabular">{formatINR(i.net_salary)}</span> },
            { key: 'attempts', header: 'Attempts', cell: (i) => i.attempts },
            {
              key: 'detail',
              header: 'Detail',
              className: 'max-w-md text-xs',
              cell: (i) =>
                i.last_error ? (
                  <span className={i.status === 'failed' ? 'text-red-600' : 'text-amber-700'}>
                    {i.last_error}
                    {i.next_attempt_at && i.status !== 'failed' && ` · next try ${formatDateTime(i.next_attempt_at)}`}
                  </span>
                ) : (
                  <span className="text-slate-500">{i.emailed_at ? `Sent ${formatDateTime(i.emailed_at)}` : '—'}</span>
                ),
            },
          ]}
        />
      </Card>

      <DeleteImportDialog
        run={run}
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onDeleted={() => {
          setConfirmDelete(false);
          queryClient.removeQueries({ queryKey: ['payroll-imports', runId] });
          queryClient.invalidateQueries({ queryKey: ['payroll-imports'] });
          onBack();
        }}
      />
    </div>
  );
}
