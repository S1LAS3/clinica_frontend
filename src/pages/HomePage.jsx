import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Megaphone,
  Pin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { clinicApi, getErrorMessage, noticesApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  CLINIC_STATUS_META,
  formatDateTimeBR,
  normalizeClinicStatus,
} from '../utils/formatters';
import { ClinicStatusBadge } from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const STATUS_ICONS = {
  normal: CheckCircle2,
  reduzido: AlertTriangle,
  fechado: XCircle,
};

const STATUS_HEADLINES = {
  normal: 'Sim, a clínica está aberta hoje!',
  reduzido: 'Atenção: atendimento reduzido hoje',
  fechado: 'Clínica fechada para atendimento hoje',
};

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [clinicStatus, setClinicStatus] = useState(null);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPublicData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statusRes, noticesRes] = await Promise.all([
        clinicApi.getStatus(),
        noticesApi.list(),
      ]);
      setClinicStatus(statusRes.data);

      const rawNotices = Array.isArray(noticesRes.data)
        ? noticesRes.data
        : noticesRes.data?.items || [];

      const sorted = [...rawNotices].sort((a, b) => {
        const aPinned = Boolean(a.fixado || a.urgente);
        const bPinned = Boolean(b.fixado || b.urgente);
        if (aPinned !== bPinned) return aPinned ? -1 : 1;
        const dateA = new Date(a.criado_em || 0).getTime();
        const dateB = new Date(b.criado_em || 0).getTime();
        return dateB - dateA;
      });
      setNotices(sorted);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar as informações da clínica.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  const statusKey = normalizeClinicStatus(clinicStatus?.status);
  const meta = CLINIC_STATUS_META[statusKey];
  const StatusIcon = STATUS_ICONS[statusKey];
  const statusMessage = clinicStatus?.mensagem_destaque || clinicStatus?.message || meta.defaultMessage;

  const scheduleTarget = isAuthenticated ? (isAdmin ? '/admin' : '/aluno') : '/login';

  return (
    <div className="space-y-8">
      {/* Banner de Status em Destaque */}
      <section
        aria-label="Status atual da clínica"
        className={`rounded-2xl border p-6 sm:p-8 shadow-sm transition-colors ${meta.bannerBg}`}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                A clínica está aberta hoje?
              </span>
              {!loading && <ClinicStatusBadge status={statusKey} />}
            </div>

            <div className="flex items-start gap-3">
              <StatusIcon className={`h-7 w-7 shrink-0 mt-0.5 ${meta.subtext}`} />
              <div>
                <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${meta.text}`}>
                  {loading ? 'Consultando status da clínica...' : STATUS_HEADLINES[statusKey]}
                </h1>
                <p className={`mt-2 text-sm sm:text-base leading-relaxed ${meta.subtext}`}>
                  {loading ? 'Aguarde um instante.' : statusMessage}
                </p>
                {(clinicStatus?.atualizado_em || clinicStatus?.updated_at) && !loading && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <Clock className="h-3.5 w-3.5" />
                    Atualizado em {formatDateTimeBR(clinicStatus.atualizado_em || clinicStatus.updated_at)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Botões de Ação Claros */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <Link
              to={scheduleTarget}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
            >
              <CalendarPlus className="h-4 w-4" />
              Agendar Atendimento
              <ArrowRight className="h-4 w-4" />
            </Link>

            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/aluno'}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {isAdmin ? <ShieldCheck className="h-4 w-4 text-teal-600" /> : <UserCheck className="h-4 w-4 text-teal-600" />}
                {isAdmin ? 'Ir para Painel Admin' : 'Meus Agendamentos'}
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <UserCheck className="h-4 w-4 text-teal-600" />
                Área do Aluno / Login
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Erro de conexão */}
      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchPublicData}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Mural de Avisos */}
      <section aria-labelledby="mural-avisos-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 id="mural-avisos-heading" className="text-lg font-bold text-slate-900">
                Mural de Avisos
              </h2>
              <p className="text-xs text-slate-500">
                Comunicados importantes e orientações para atendimento
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchPublicData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Carregando mural de avisos..." />
        ) : notices.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Nenhum aviso publicado no momento"
            description="Quando houver comunicados sobre horários, campanhas ou funcionamento, eles aparecerão aqui."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {notices.map((notice) => {
              const isPinned = Boolean(notice.fixado || notice.urgente);

              return (
                <article
                  key={notice.id}
                  className={`rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-sm ${
                    isPinned
                      ? 'border-amber-200 bg-amber-50/60'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-slate-900 leading-snug">
                      {notice.titulo || notice.title}
                    </h3>
                    {isPinned && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200">
                        <Pin className="h-3 w-3" />
                        {notice.urgente ? 'Urgente' : 'Fixado'}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                    {notice.conteudo || notice.content || notice.message}
                  </p>

                  {(notice.criado_em || notice.created_at) && (
                    <p className="mt-3 text-xs text-slate-400">
                      Publicado em {formatDateTimeBR(notice.criado_em || notice.created_at)}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
