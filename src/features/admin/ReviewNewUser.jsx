import { Mail } from 'lucide-react';

import { Alert } from '@/components/ui';
import { ROLE_LABELS } from '@/lib/constants';

/**
 * The last look before a login is created: exactly what will be saved, and who
 * gets the email. Nothing has been sent to the server at this point.
 */
export function ReviewNewUser({ user }) {
  const rows = [
    ['Name', `${user.first_name} ${user.last_name}`],
    ['Work email', user.email],
    ['Username', user.username],
    ['Mobile', user.mobile_number],
    ['Role', ROLE_LABELS[user.role]],
    ...(user.role === 'employee' ? [['Employee ID', user.employee_id || 'Automatic, assigned at Step 1']] : []),
    ['Password', user.send_email ? 'They set their own, from the emailed link' : 'The password you typed'],
  ];
  return (
    <div className="space-y-5">
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[140px_1fr] sm:gap-4">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="break-all text-sm font-semibold text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
      {user.send_email ? (
        <Alert tone="warning" icon={Mail} title={`The login email goes to ${user.email}`}>
          It is sent as soon as you confirm and cannot be called back, so check the address letter by letter.
        </Alert>
      ) : (
        <Alert tone="info">No email is sent. Share the username and password with them yourself.</Alert>
      )}
    </div>
  );
}
