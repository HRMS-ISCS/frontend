import { Send } from 'lucide-react';

import { formatINR, MONTHS } from '@/lib/format';
import { Alert, Button, DefinitionList, Modal } from '@/components/ui';

export function ConfirmGenerateDialog({ open, preview, sendEmails, loading, onClose, onConfirm }) {
  if (!open) return null;
  const count = preview.ready_count;
  const skipped = preview.rows.filter((r) => r.status === 'skipped').length;
  const plural = count === 1 ? '' : 's';

  return (
    <Modal
      open
      onClose={loading ? undefined : onClose}
      title={sendEmails ? `Generate and email ${count} payslip${plural}?` : `Generate ${count} payslip${plural}?`}
      footer={
        <>
          <Button variant="secondary" disabled={loading} onClick={onClose}>
            Back to review
          </Button>
          <Button icon={Send} loading={loading} onClick={onConfirm}>
            {sendEmails ? 'Generate and email' : 'Generate'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <DefinitionList
          items={[
            { label: 'Month', value: `${MONTHS[preview.month - 1]} ${preview.year}` },
            { label: 'Working days', value: preview.total_working_days },
            { label: 'Payslips', value: count },
            { label: 'Total net pay', value: formatINR(preview.total_net_salary) },
            { label: 'Skipped rows', value: skipped },
            { label: 'Email to employees', value: sendEmails ? 'Yes' : 'No, store in HRMS only' },
          ]}
        />
        {sendEmails && (
          <Alert tone="warning">
            Each employee receives their payslip by email within a minute. Sent emails cannot be recalled.
          </Alert>
        )}
        {preview.existing_runs.length > 0 && (
          <Alert tone="warning">
            This month was imported before. These payslips replace the earlier ones on employees' Payslips pages.
          </Alert>
        )}
      </div>
    </Modal>
  );
}
