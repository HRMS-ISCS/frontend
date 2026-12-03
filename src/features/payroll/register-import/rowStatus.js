export const ROW_STATUS = {
  ready: { tone: 'success', label: 'Ready' },
  needs_employee: { tone: 'warning', label: 'Pick employee', hint: 'Choose who this row belongs to, or skip it.' },
  error: { tone: 'danger', label: 'Fix the sheet' },
  skipped: { tone: 'neutral', label: 'Skipped' },
};

export const needsAttention = (row) => row.status === 'needs_employee' || row.status === 'error';
