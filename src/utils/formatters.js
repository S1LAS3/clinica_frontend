export const CLINIC_STATUS_META = {
  normal: {
    label: 'Atendimento Normal',
    shortLabel: 'Aberta',
    bannerBg: 'bg-emerald-50 border-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    text: 'text-emerald-900',
    subtext: 'text-emerald-700',
    defaultMessage: 'A clínica está funcionando normalmente hoje. Compareça com 15 minutos de antecedência.',
  },
  reduzido: {
    label: 'Atendimento Reduzido',
    shortLabel: 'Reduzido',
    bannerBg: 'bg-amber-50 border-amber-200',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    text: 'text-amber-900',
    subtext: 'text-amber-800',
    defaultMessage: 'Atendimento em horário ou capacidade reduzida. Confira os avisos abaixo.',
  },
  fechado: {
    label: 'Clínica Fechada',
    shortLabel: 'Fechada',
    bannerBg: 'bg-rose-50 border-rose-200',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
    text: 'text-rose-900',
    subtext: 'text-rose-800',
    defaultMessage: 'Não há atendimento clínico hoje. Novos agendamentos permanecem disponíveis para datas futuras.',
  },
};

export const APPOINTMENT_STATUS_META = {
  agendado: {
    label: 'Agendado',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  confirmado: {
    label: 'Confirmado',
    className: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  atendido: {
    label: 'Atendido',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  faltou: {
    label: 'Faltou',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function normalizeClinicStatus(status) {
  const key = String(status || 'normal').toLowerCase().trim();
  if (key === 'reduzido' || key === 'reduced') return 'reduzido';
  if (key === 'fechado' || key === 'closed') return 'fechado';
  return 'normal';
}

export function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

export function formatDateBR(value) {
  if (!value) return '—';
  const raw = String(value);
  const datePart = raw.includes('T') ? raw.split('T')[0] : raw;
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? raw : parsed.toLocaleDateString('pt-BR');
}

export function formatDateTimeBR(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return formatDateBR(value);
  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeBR(value) {
  if (!value) return '—';
  return String(value).slice(0, 5);
}
