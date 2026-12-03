import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';

import { payrollImportApi } from '@/api';
import { formatINR } from '@/lib/format';
import { Alert, Button, PageHeader, useToast } from '@/components/ui';
import { useEmployees } from '@/components/EmployeePicker';
import { ConfirmGenerateDialog } from './ConfirmGenerateDialog';
import { ImportSteps } from './ImportSteps';
import { PayrollRunStatus } from './PayrollRunStatus';
import { RecentImports } from './RecentImports';
import { RegisterPreview } from './RegisterPreview';
import { RowDetailsDialog } from './RowDetailsDialog';
import { UploadCard } from './UploadCard';

const NO_EMPLOYEES = [];
const AUTO_CHECK_DELAY_MS = 500;

function previousMonth() {
  const now = new Date();
  return now.getMonth() === 0 ? { month: 12, year: now.getFullYear() - 1 } : { month: now.getMonth(), year: now.getFullYear() };
}

export function RegisterImportPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const runId = params.get('run');

  const [period, setPeriod] = useState(previousMonth);
  const [workingDays, setWorkingDays] = useState('');
  const [file, setFile] = useState(null);
  const [sendEmails, setSendEmails] = useState(true);
  const [assignments, setAssignments] = useState({});
  const [skipRows, setSkipRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [openRow, setOpenRow] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const { data: employeeData } = useEmployees();
  const externalEmployees = useMemo(
    () => (employeeData || NO_EMPLOYEES).filter((e) => e.employee_id?.startsWith('ISCSE')).sort((a, b) => a.name.localeCompare(b.name)),
    [employeeData],
  );

  const days = Number(workingDays);
  const daysValid = workingDays !== '' && days > 0 && days <= 31;
  const form = (overrides = {}) => ({ file, ...period, workingDays, sendEmails, assignments, skipRows, ...overrides });

  const check = useMutation({ mutationFn: payrollImportApi.preview });
  const runPreview = (overrides) => check.mutate(form(overrides), { onSuccess: setPreview });

  useEffect(() => {
    if (!file || !daysValid) return undefined;
    const timer = setTimeout(() => runPreview({ assignments: {}, skipRows: [] }), AUTO_CHECK_DELAY_MS);
    return () => clearTimeout(timer);
    // Only the inputs that define the register trigger a fresh check; assignments and skips re-check explicitly.
  }, [file, period.month, period.year, workingDays, daysValid]);

  const generate = useMutation({
    mutationFn: () => payrollImportApi.create(form()),
    onSuccess: (run) => {
      setConfirming(false);
      toast.success(`${run.items.length} payslips queued`, 'Import started');
      queryClient.invalidateQueries({ queryKey: ['payroll-imports'] });
      setParams({ run: String(run.id) });
    },
    onError: (err) => {
      setConfirming(false);
      if (err.payload?.detail?.preview) setPreview(err.payload.detail.preview);
    },
  });

  const changeInput = (setter) => (value) => {
    setter(value);
    setPreview(null);
    setAssignments({});
    setSkipRows([]);
  };
  const assign = (sheetRow, employeeId) => {
    const next = { ...assignments };
    if (employeeId) next[sheetRow] = employeeId;
    else delete next[sheetRow];
    setAssignments(next);
    runPreview({ assignments: next });
  };
  const updateSkips = (next) => {
    setSkipRows(next);
    runPreview({ skipRows: next });
  };
  const toggleSkip = (sheetRow) =>
    updateSkips(skipRows.includes(sheetRow) ? skipRows.filter((r) => r !== sheetRow) : [...skipRows, sheetRow]);
  const skipMany = (rows) => updateSkips([...new Set([...skipRows, ...rows])]);

  const startOver = () => {
    setParams({});
    setFile(null);
    setPreview(null);
    setAssignments({});
    setSkipRows([]);
  };

  if (runId) {
    return (
      <div className="space-y-6">
        <PageHeader title="Payroll Sheet Upload" subtitle="Payslips are generated, checked against the sheet, stored and emailed in the background." />
        <PayrollRunStatus runId={runId} onBack={startOver} />
      </div>
    );
  }

  const step = !preview ? 1 : preview.ready ? 3 : 2;
  const selectedRow = preview?.rows.find((r) => r.sheet_row === openRow) || null;
  const generateError = generate.error && !generate.error.payload?.detail?.preview;

  return (
    <div className="space-y-6 pb-24">
      <PageHeader
        title="Payroll Sheet Upload"
        subtitle="Turn the office's monthly salary register into payslips. Amounts come from the sheet; you only enter the working days."
      />
      <ImportSteps current={step} />

      <UploadCard
        period={period}
        workingDays={workingDays}
        daysError={workingDays !== '' && !daysValid ? 'Between 1 and 31' : undefined}
        file={file}
        sendEmails={sendEmails}
        checking={check.isPending}
        onPeriod={changeInput(setPeriod)}
        onWorkingDays={changeInput(setWorkingDays)}
        onFile={changeInput(setFile)}
        onSendEmails={setSendEmails}
      />

      {check.error && <Alert tone="danger" title="The register could not be checked">{check.error.message}</Alert>}
      {generateError && <Alert tone="danger" title="Payslips were not generated">{generate.error.message}</Alert>}

      {preview && (
        <RegisterPreview preview={preview} busy={check.isPending} onOpenRow={setOpenRow} onToggleSkip={toggleSkip} onSkipRows={skipMany} />
      )}

      {preview && (
        <div className="sticky bottom-4 z-20 mr-16 flex flex-wrap sm:mr-20 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-5 py-3 shadow-pop backdrop-blur">
          <p className="text-sm text-slate-600">
            {preview.ready ? (
              <>
                <b className="text-slate-900">{preview.ready_count}</b> payslip{preview.ready_count === 1 ? '' : 's'} ready ·{' '}
                {formatINR(preview.total_net_salary)} net
              </>
            ) : (
              'Resolve or skip every highlighted row to continue.'
            )}
          </p>
          <Button icon={Send} disabled={!preview.ready || check.isPending} onClick={() => setConfirming(true)}>
            {sendEmails ? 'Generate and email' : 'Generate'} {preview.ready_count} payslip{preview.ready_count === 1 ? '' : 's'}
          </Button>
        </div>
      )}

      {!preview && <RecentImports onOpen={(id) => setParams({ run: String(id) })} />}

      <RowDetailsDialog
        row={selectedRow}
        workingDays={preview?.total_working_days}
        employees={externalEmployees}
        busy={check.isPending}
        onClose={() => setOpenRow(null)}
        onAssign={assign}
        onToggleSkip={toggleSkip}
      />
      <ConfirmGenerateDialog
        open={confirming}
        preview={preview}
        sendEmails={sendEmails}
        loading={generate.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => generate.mutate()}
      />
    </div>
  );
}
