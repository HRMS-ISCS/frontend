import { useQuery } from '@tanstack/react-query';
import { ChevronRight, History } from 'lucide-react';

import { payrollImportApi } from '@/api';
import { formatDateTime, MONTHS } from '@/lib/format';
import { Badge, Card } from '@/components/ui';

function stateBadge(run) {
  if (run.state === 'processing') return <Badge tone="info" dot>In progress</Badge>;
  if (run.state === 'completed_with_failures') return <Badge tone="danger" dot>{run.counts.failed} failed</Badge>;
  return <Badge tone="success" dot>{run.counts.done} {run.send_emails ? 'emailed' : 'stored'}</Badge>;
}

export function RecentImports({ onOpen }) {
  const { data: runs = [] } = useQuery({
    queryKey: ['payroll-imports', 'list'],
    queryFn: () => payrollImportApi.list({ limit: 12 }),
  });
  if (!runs.length) return null;

  return (
    <Card title="Recent imports" subtitle="Open one to see each payslip's status, retry failures or delete it" icon={History} flush>
      <ul className="divide-y divide-slate-100">
        {runs.map((run) => (
          <li key={run.id}>
            <button type="button" onClick={() => onOpen(run.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {MONTHS[run.month - 1]} {run.year}
                  <span className="font-normal text-slate-500"> · {run.file_name}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Import #{run.id} · {run.created_by} · {formatDateTime(run.created_at)}
                </p>
              </div>
              {stateBadge(run)}
              <ChevronRight size={16} className="shrink-0 text-slate-400" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
