import { APPOINTMENT_STATUS_META, CLINIC_STATUS_META, normalizeClinicStatus } from '../utils/formatters';

export function ClinicStatusBadge({ status }) {
  const key = normalizeClinicStatus(status);
  const meta = CLINIC_STATUS_META[key];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeBg}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function AppointmentStatusBadge({ status }) {
  const key = String(status || 'agendado').toLowerCase();
  const meta = APPOINTMENT_STATUS_META[key] || {
    label: status || 'Agendado',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  );
}
