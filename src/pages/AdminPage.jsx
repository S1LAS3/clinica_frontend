import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Edit3,
  Loader2,
  Lock,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import {
  appointmentsApi,
  clinicApi,
  getErrorMessage,
  noticesApi,
  slotsApi,
} from '../services/api';
import {
  CLINIC_STATUS_META,
  formatDateBR,
  formatDateTimeBR,
  formatTimeBR,
  getTodayISO,
  normalizeClinicStatus,
} from '../utils/formatters';
import { AppointmentStatusBadge, ClinicStatusBadge } from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const STATUS_OPTIONS = [
  { value: 'normal', label: 'Normal', activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-800' },
  { value: 'reduzido', label: 'Reduzido', activeClass: 'border-amber-500 bg-amber-50 text-amber-800' },
  { value: 'fechado', label: 'Fechado', activeClass: 'border-rose-500 bg-rose-50 text-rose-800' },
];

export default function AdminPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('schedule');

  // 1. Controle Rápido de Status
  const [clinicStatus, setClinicStatus] = useState('normal');
  const [statusMessage, setStatusMessage] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // 2. Agenda do Dia / Presenças
  const [scheduleMode, setScheduleMode] = useState('day'); // 'day' | 'upcoming' | 'all'
  const [scheduleDate, setScheduleDate] = useState(getTodayISO);
  const [appointments, setAppointments] = useState([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [updatingAptId, setUpdatingAptId] = useState(null);

  // 3. Gerenciar Avisos
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [noticeForm, setNoticeForm] = useState({ title: '', content: '', pinned: false });
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [savingNotice, setSavingNotice] = useState(false);

  // 4. Bloqueio de Horários / Gerar Grade
  const [slotsDate, setSlotsDate] = useState(getTodayISO);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [togglingSlotId, setTogglingSlotId] = useState(null);
  const [gridForm, setGridForm] = useState({
    date: getTodayISO(),
    start_time: '08:00',
    end_time: '12:00',
    interval_minutes: 60,
    capacity: 3,
  });
  const [generatingGrid, setGeneratingGrid] = useState(false);

  // Load initial clinic status
  useEffect(() => {
    clinicApi
      .getStatus()
      .then((res) => {
        const normalized = normalizeClinicStatus(res.data?.status);
        setClinicStatus(normalized);
        setStatusMessage(
          res.data?.mensagem_destaque ||
            res.data?.message ||
            CLINIC_STATUS_META[normalized].defaultMessage
        );
      })
      .catch(() => {});
  }, []);

  const fetchSchedule = useCallback(async (mode, date) => {
    setLoadingSchedule(true);
    try {
      const res = await appointmentsApi.listByDate(mode === 'day' ? date : null);
      let data = Array.isArray(res.data) ? res.data : res.data?.items || [];

      if (mode === 'upcoming') {
        const today = getTodayISO();
        data = data.filter((apt) => (apt.slot?.data || apt.data || '') >= today);
      }

      data = [...data].sort((a, b) => {
        const keyA = `${a.slot?.data || a.data || ''} ${a.slot?.horario_inicio || a.time || ''}`;
        const keyB = `${b.slot?.data || b.data || ''} ${b.slot?.horario_inicio || b.time || ''}`;
        return keyA.localeCompare(keyB);
      });

      setAppointments(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao carregar agenda.'));
    } finally {
      setLoadingSchedule(false);
    }
  }, [toast]);

  const fetchNotices = useCallback(async () => {
    setLoadingNotices(true);
    try {
      const res = await noticesApi.list();
      const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setNotices(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao carregar avisos.'));
    } finally {
      setLoadingNotices(false);
    }
  }, [toast]);

  const fetchSlots = useCallback(async (date) => {
    setLoadingSlots(true);
    try {
      const res = await slotsApi.list(date);
      const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setSlots(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao carregar horários.'));
    } finally {
      setLoadingSlots(false);
    }
  }, [toast]);

  useEffect(() => {
    if (activeTab === 'schedule') fetchSchedule(scheduleMode, scheduleDate);
    if (activeTab === 'notices') fetchNotices();
    if (activeTab === 'slots') fetchSlots(slotsDate);
  }, [activeTab, scheduleMode, scheduleDate, slotsDate, fetchSchedule, fetchNotices, fetchSlots]);

  // Handlers
  const handleSaveStatus = async (e) => {
    e.preventDefault();
    setSavingStatus(true);
    try {
      await clinicApi.updateStatus({
        status: clinicStatus,
        mensagem_destaque: statusMessage.trim(),
      });
      toast.success('Status da clínica atualizado!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao atualizar status da clínica.'));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAppointmentStatus = async (id, nextStatus) => {
    setUpdatingAptId(id);
    try {
      await appointmentsApi.updateStatus(id, nextStatus);
      toast.success(`Presença atualizada para "${nextStatus}".`);
      fetchSchedule(scheduleMode, scheduleDate);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao atualizar status do agendamento.'));
    } finally {
      setUpdatingAptId(null);
    }
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    setSavingNotice(true);
    try {
      const payload = {
        titulo: noticeForm.title.trim(),
        conteudo: noticeForm.content.trim(),
        urgente: noticeForm.pinned,
        fixado: noticeForm.pinned,
      };
      if (editingNoticeId) {
        await noticesApi.update(editingNoticeId, payload);
        toast.success('Aviso atualizado!');
      } else {
        await noticesApi.create(payload);
        toast.success('Aviso publicado no mural!');
      }
      setNoticeForm({ title: '', content: '', pinned: false });
      setEditingNoticeId(null);
      fetchNotices();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao salvar aviso.'));
    } finally {
      setSavingNotice(false);
    }
  };

  const handleEditNotice = (notice) => {
    setEditingNoticeId(notice.id);
    setNoticeForm({
      title: notice.titulo || notice.title || '',
      content: notice.conteudo || notice.content || notice.message || '',
      pinned: Boolean(notice.fixado || notice.urgente || notice.pinned),
    });
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Excluir este aviso permanentemente?')) return;
    try {
      await noticesApi.remove(id);
      toast.success('Aviso removido.');
      fetchNotices();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao excluir aviso.'));
    }
  };

  const handleToggleSlotBlock = async (slot) => {
    const currentlyBlocked = Boolean(slot.bloqueado || slot.is_blocked || slot.blocked);
    setTogglingSlotId(slot.id);
    try {
      await slotsApi.toggleBlock(slot.id, {
        bloqueado: !currentlyBlocked,
        motivo_bloqueio: !currentlyBlocked ? blockReason.trim() || 'Bloqueio administrativo' : null,
      });
      toast.success(!currentlyBlocked ? 'Horário bloqueado.' : 'Horário desbloqueado.');
      fetchSlots(slotsDate);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao alterar bloqueio do horário.'));
    } finally {
      setTogglingSlotId(null);
    }
  };

  const handleGenerateGrid = async (e) => {
    e.preventDefault();
    setGeneratingGrid(true);
    try {
      await slotsApi.generate({
        data_inicio: gridForm.date,
        data_fim: gridForm.date,
        dias_semana: [0, 1, 2, 3, 4, 5, 6],
        horario_inicio: gridForm.start_time,
        horario_fim: gridForm.end_time,
        duracao_minutos: Number(gridForm.interval_minutes),
        vagas_por_horario: Number(gridForm.capacity),
      });
      toast.success('Grade de horários gerada com sucesso!');
      setSlotsDate(gridForm.date);
      fetchSlots(gridForm.date);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao gerar grade de horários.'));
    } finally {
      setGeneratingGrid(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Painel da Recepção</h1>
            <p className="text-xs text-slate-500">
              Controle rápido de funcionamento, agenda do dia, avisos e grade
            </p>
          </div>
        </div>
        <ClinicStatusBadge status={clinicStatus} />
      </div>

      {/* CONTROLE RÁPIDO DE STATUS (Sempre acessível no topo) */}
      <section
        aria-label="Controle rápido de status da clínica"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <form onSubmit={handleSaveStatus} className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex flex-wrap gap-2 shrink-0">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = clinicStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setClinicStatus(opt.value);
                      setStatusMessage(CLINIC_STATUS_META[opt.value].defaultMessage);
                    }}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
                      isSelected
                        ? `${opt.activeClass} ring-2 ring-offset-1 ring-slate-300`
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={statusMessage}
              onChange={(e) => setStatusMessage(e.target.value)}
              placeholder="Mensagem exibida no topo da página inicial..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />

            <button
              type="submit"
              disabled={savingStatus}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60 transition-colors shrink-0"
            >
              {savingStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar Status
            </button>
          </div>
        </form>
      </section>

      {/* NAVEGAÇÃO POR ABAS */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'schedule'
              ? 'bg-teal-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="h-4 w-4" />
          Agenda do Dia / Presenças
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('notices')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'notices'
              ? 'bg-teal-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          Gerenciar Avisos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('slots')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'slots'
              ? 'bg-teal-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CalendarClock className="h-4 w-4" />
          Bloqueios & Grade
        </button>
      </div>

      {/* TAB 1: AGENDA DO DIA / PRESENÇAS */}
      {activeTab === 'schedule' && (
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {[
                  { id: 'day', label: 'Por dia' },
                  { id: 'upcoming', label: 'Próximos dias' },
                  { id: 'all', label: 'Todos' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScheduleMode(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      scheduleMode === opt.id
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {scheduleMode === 'day' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="admin-schedule-date" className="text-sm font-semibold text-slate-700">
                    Data:
                  </label>
                  <input
                    id="admin-schedule-date"
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fetchSchedule(scheduleMode, scheduleDate)}
              disabled={loadingSchedule}
              className="inline-flex items-center gap-1.5 self-start md:self-auto rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingSchedule ? 'animate-spin' : ''}`} />
              Atualizar lista
            </button>
          </div>

          {loadingSchedule ? (
            <LoadingSpinner label="Carregando agendamentos..." />
          ) : appointments.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                scheduleMode === 'day'
                  ? `Nenhum paciente agendado para ${formatDateBR(scheduleDate)}`
                  : scheduleMode === 'upcoming'
                  ? 'Nenhum agendamento para os próximos dias'
                  : 'Nenhum agendamento encontrado'
              }
              description="Altere o filtro acima ou gere novos horários na aba Bloqueios & Grade."
            />
          ) : (
            <div className="space-y-3">
              {appointments.map((apt) => {
                const studentName =
                  apt.user?.nome ||
                  apt.user?.name ||
                  apt.student_name ||
                  apt.patient_name ||
                  apt.user?.email ||
                  'Paciente';
                const dateVal = apt.slot?.data || apt.data || apt.date;
                const timeVal = apt.slot?.horario_inicio || apt.slot?.start_time || apt.time;
                const isBusy = updatingAptId === apt.id;

                return (
                  <div
                    key={apt.id}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                          {scheduleMode !== 'day' && dateVal
                            ? `${formatDateBR(dateVal)} • ${formatTimeBR(timeVal)}`
                            : formatTimeBR(timeVal)}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{studentName}</h3>
                        <AppointmentStatusBadge status={apt.status} />
                      </div>
                      <p className="text-sm text-slate-600">
                        {apt.tipo_atendimento || apt.service_type || 'Atendimento Odontológico'}
                        {apt.observacoes || apt.notes ? ` • Obs.: ${apt.observacoes || apt.notes}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAppointmentStatus(apt.id, 'confirmado')}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirmado
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAppointmentStatus(apt.id, 'atendido')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Atendido
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAppointmentStatus(apt.id, 'faltou')}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        Faltou
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAppointmentStatus(apt.id, 'cancelado')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: GERENCIAR AVISOS */}
      {activeTab === 'notices' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleNoticeSubmit}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit shadow-xs"
          >
            <h2 className="text-base font-bold text-slate-900">
              {editingNoticeId ? 'Editar Aviso' : 'Publicar Novo Aviso'}
            </h2>

            <div>
              <label htmlFor="notice-title" className="block text-sm font-medium text-slate-700 mb-1">
                Título
              </label>
              <input
                id="notice-title"
                type="text"
                required
                value={noticeForm.title}
                onChange={(e) => setNoticeForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex.: Mutirão de Limpeza nesta sexta"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="notice-content" className="block text-sm font-medium text-slate-700 mb-1">
                Mensagem
              </label>
              <textarea
                id="notice-content"
                rows={4}
                required
                value={noticeForm.content}
                onChange={(e) => setNoticeForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Descreva os detalhes do comunicado..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noticeForm.pinned}
                onChange={(e) => setNoticeForm((p) => ({ ...p, pinned: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-sm font-medium text-slate-700">
                Urgente / Fixado no topo do mural
              </span>
            </label>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingNotice}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {savingNotice ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {editingNoticeId ? 'Salvar Alterações' : 'Publicar Aviso'}
              </button>
              {editingNoticeId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoticeId(null);
                    setNoticeForm({ title: '', content: '', pinned: false });
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {loadingNotices ? (
              <LoadingSpinner label="Carregando avisos..." />
            ) : notices.length === 0 ? (
              <EmptyState
                icon={Megaphone}
                title="Nenhum aviso cadastrado"
                description="Use o formulário ao lado para publicar o primeiro comunicado."
              />
            ) : (
              notices.map((notice) => {
                const isPinned = Boolean(notice.fixado || notice.urgente || notice.pinned);
                return (
                  <div
                    key={notice.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900">{notice.titulo || notice.title}</h3>
                        {isPinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            <Pin className="h-3 w-3" />
                            Urgente
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditNotice(notice)}
                          aria-label="Editar aviso"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNotice(notice.id)}
                          aria-label="Excluir aviso"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 whitespace-pre-line">
                      {notice.conteudo || notice.content || notice.message}
                    </p>
                    {(notice.criado_em || notice.created_at) && (
                      <p className="text-xs text-slate-400">
                        {formatDateTimeBR(notice.criado_em || notice.created_at)}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BLOQUEIO DE HORÁRIOS / GERAR GRADE */}
      {activeTab === 'slots' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Gerar Grade */}
          <form
            onSubmit={handleGenerateGrid}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit shadow-xs"
          >
            <h2 className="text-base font-bold text-slate-900">Gerar Novos Horários</h2>
            <p className="text-xs text-slate-500">
              Crie automaticamente a grade de vagas para uma data específica.
            </p>

            <div>
              <label htmlFor="grid-date" className="block text-sm font-medium text-slate-700 mb-1">
                Data
              </label>
              <input
                id="grid-date"
                type="date"
                required
                min={getTodayISO()}
                value={gridForm.date}
                onChange={(e) => setGridForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="grid-start" className="block text-sm font-medium text-slate-700 mb-1">
                  Início
                </label>
                <input
                  id="grid-start"
                  type="time"
                  required
                  value={gridForm.start_time}
                  onChange={(e) => setGridForm((p) => ({ ...p, start_time: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="grid-end" className="block text-sm font-medium text-slate-700 mb-1">
                  Fim
                </label>
                <input
                  id="grid-end"
                  type="time"
                  required
                  value={gridForm.end_time}
                  onChange={(e) => setGridForm((p) => ({ ...p, end_time: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="grid-interval" className="block text-sm font-medium text-slate-700 mb-1">
                  Duração (min)
                </label>
                <input
                  id="grid-interval"
                  type="number"
                  min={15}
                  max={180}
                  step={15}
                  required
                  value={gridForm.interval_minutes}
                  onChange={(e) => setGridForm((p) => ({ ...p, interval_minutes: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="grid-capacity" className="block text-sm font-medium text-slate-700 mb-1">
                  Vagas / horário
                </label>
                <input
                  id="grid-capacity"
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={gridForm.capacity}
                  onChange={(e) => setGridForm((p) => ({ ...p, capacity: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={generatingGrid}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {generatingGrid ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Gerar Grade
            </button>
          </form>

          {/* Bloquear / Desbloquear */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <label htmlFor="slots-filter-date" className="text-sm font-semibold text-slate-700">
                  Grade de:
                </label>
                <input
                  id="slots-filter-date"
                  type="date"
                  value={slotsDate}
                  onChange={(e) => setSlotsDate(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-medium"
                />
              </div>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Motivo do bloqueio (opcional)"
                className="flex-1 sm:max-w-xs rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            {loadingSlots ? (
              <LoadingSpinner label="Carregando horários..." />
            ) : slots.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nenhum horário gerado para esta data"
                description="Use o formulário ao lado para criar a grade de atendimento."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {slots.map((slot) => {
                  const isBlocked = Boolean(slot.bloqueado || slot.is_blocked || slot.blocked);
                  const timeLabel = formatTimeBR(slot.horario_inicio || slot.start_time || slot.time);
                  const isBusy = togglingSlotId === slot.id;

                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between rounded-2xl border p-4 ${
                        isBlocked
                          ? 'border-rose-200 bg-rose-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <p className="text-base font-bold text-slate-900">{timeLabel}</p>
                        <p className="text-xs text-slate-500">
                          {isBlocked
                            ? slot.motivo_bloqueio || slot.block_reason || slot.reason || 'Bloqueado'
                            : `Vagas: ${slot.vagas_ocupadas ?? 0}/${slot.vagas_totais ?? slot.capacity ?? '—'}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleSlotBlock(slot)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                          isBlocked
                            ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isBlocked ? (
                          <Unlock className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {isBlocked ? 'Desbloquear' : 'Bloquear'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
