import { Link } from 'react-router-dom';
import { UploadCloud } from 'lucide-react';

import { useAuth } from '@/lib/auth';
import { Button, PageHeader } from '@/components/ui';
import { DocumentsPanel } from '@/features/employees/DocumentsPanel';

export function MyDocumentsPage() {
  const { user } = useAuth();
  return (
    <div>
      <PageHeader
        title="My documents"
        subtitle="Files you uploaded during onboarding and documents HR issued to you."
        actions={
          <Link to="/onboarding?step=3">
            <Button icon={UploadCloud}>Add documents</Button>
          </Link>
        }
      />
      <DocumentsPanel employeeId={user?.employee_id} />
    </div>
  );
}
