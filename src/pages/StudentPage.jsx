import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { appointmentsApi, getErrorMessage, slotsApi } from '../services/api';
import { formatDateBR, formatTimeBR, getTodayISO } from '../utils/formatters';
import { AppointmentStatusBadge } from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const SERVICE_TYPES = [
  'Avaliação inicial',
  'Limpeza',
  'Dor/Urgência',
  'Retorno',
];

const ACTIVE_STATUSES = new Set(['agendado', 'confirmado']);

function getRemainingSpots(slot) {
  if (typeof slot.vagas_totais === 'number' && typeof slot.vagas_ocupadas === 'number') {
    return Math.max(0, slot.vagas_totais - slot.vagas_ocupadas);
  }
  if (typeof slot.remaining_spots === 'number') return slot.remaining_spots;
  return slot.bloqueado ? 0 : 1;
}

export default function StudentPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('book');

  // Booking tab state
  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [notes, setNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // My appointments tab state
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [cancelingId, setCancelingId] = useState(null);

  const fetchSlots = useCallback(async (date) => {
    if (!date) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    try {
      const res = await slotsApi.list(date);
      const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setSlots(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao carregar horários disponíveis.'));
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [toast]);

  const fetchAppointments = useCallback(async () => {
    setLoadingAppointments(true);
    try {
      const res = await appointmentsApi.myAppointments();
      const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setAppointments(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao carregar seus agendamentos.'));
    } finally {
      setLoadingAppointments(false);
    }
  }, [toast]);

  useEffect(() => {
    if (activeTab === 'book') {
      fetchSlots(selectedDate);
    } else {
      fetchAppointments();
    }
  }, [activeTab, selectedDate, fetchSlots, fetchAppointments]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast.warning('Selecione um horário disponível primeiro.');
      return;
    }

    setBookingSubmitting(true);
    try {
      const payload = {
        slot_id: selectedSlot.id,
        tipo_atendimento: serviceType,
        ...(notes.trim() ? { observacoes: notes.trim() } : {}),
      };
      const res = await appointmentsApi.create(payload);
      setConfirmedBooking({
        ...(res.data || {}),
        date: res.data?.slot?.data || selectedSlot.data || selectedDate,
        time: res.data?.slot?.horario_inicio || selectedSlot.horario_inicio,
        service_type: res.data?.tipo_atendimento || serviceType,
      });
      setSelectedSlot(null);
      setNotes('');
      toast.success('Agendamento confirmado com sucesso!');
      fetchSlots(selectedDate);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Não foi possível concluir o agendamento.'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancel = async (appointmentId) => {
    if (!window.confirm('Deseja realmente cancelar este agendamento?')) return;
    setCancelingId(appointmentId);
    try {
      await appointmentsApi.cancel(appointmentId);
      toast.success('Agendamento cancelado.');
      fetchAppointments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Não foi possível cancelar o agendamento.'));
    } finally {
      setCancelingId(null);
    }
  };

  const { activeAppointments, pastAppointments } = useMemo(() => {
    const active = [];
    const past = [];
    for (const apt of appointments) {
      const status = String(apt.status || '').toLowerCase();
      if (ACTIVE_STATUSES.has(status)) {
        active.push(apt);
      } else {
        past.push(apt);
      }
    }
    return { activeAppointments: active, pastAppointments: past };
  }, [appointments]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Área do Aluno</h1>
          <p className="text-sm text-slate-500">
            Olá, <span className="font-medium text-slate-700">{user?.nome || user?.name || user?.email}</span>. Agende ou acompanhe seus atendimentos gratuitos.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => {
            setActiveTab('book');
            setConfirmedBooking(null);
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'book'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Agendar Horário
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('my')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'my'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarCheck2 className="h-4 w-4" />
          Meus Agendamentos
        </button>
      </div>

      {/* TAB 1: AGENDAR HORÁRIO */}
      {activeTab === 'book' && (
        <div className="space-y-6">
          {confirmedBooking ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-emerald-950">Agendamento Confirmado!</h2>
                <p className="text-sm text-emerald-800">
                  Seu horário foi reservado. Chegue com 15 minutos de antecedência portando documento com foto.
                </p>
              </div>
              <div className="mx-auto max-w-md rounded-xl border border-emerald-200 bg-white p-4 text-left text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Data:</span>
                  <span className="font-semibold text-slate-900">{formatDateBR(confirmedBooking.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Horário:</span>
                  <span className="font-semibold text-slate-900">{formatTimeBR(confirmedBooking.time)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Atendimento:</span>
                  <span className="font-semibold text-slate-900">{confirmedBooking.service_type}</span>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('my')}
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
                >
                  Ver Meus Agendamentos
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  Fazer outro agendamento
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Seleção de Data e Horários */}
              <div className="lg:col-span-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">1. Escolha a data e o horário</h2>
                    <p className="text-xs text-slate-500">
                      Selecione um dia para visualizar as vagas disponíveis
                    </p>
                  </div>
                  <div>
                    <label htmlFor="booking-date" className="block text-xs font-medium text-slate-600 mb-1">
                      Data do atendimento
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={getTodayISO()}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                </div>

                {loadingSlots ? (
                  <LoadingSpinner label="Buscando horários livres..." />
                ) : slots.length === 0 ? (
                  <EmptyState
                    icon={Clock}
                    title="Nenhum horário disponível para esta data"
                    description="Tente selecionar outro dia ou confira o mural de avisos na página inicial."
                  />
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    {slots.map((slot) => {
                      const remaining = getRemainingSpots(slot);
                      const isBlocked = Boolean(slot.bloqueado || slot.is_blocked || slot.blocked);
                      const unavailable = isBlocked || remaining <= 0;
                      const isSelected = selectedSlot?.id === slot.id;
                      const timeLabel = formatTimeBR(slot.horario_inicio || slot.start_time || slot.time);

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={unavailable}
                          onClick={() => setSelectedSlot(slot)}
                          className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            unavailable
                              ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                              : isSelected
                              ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                              : 'border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/30'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="text-base font-bold text-slate-900">{timeLabel}</span>
                            {isSelected && <CheckCircle2 className="h-4 w-4 text-teal-600" />}
                          </div>
                          <span
                            className={`mt-1 text-xs font-medium ${
                              isBlocked
                                ? 'text-rose-600'
                                : remaining === 0
                                ? 'text-slate-500'
                                : 'text-teal-700'
                            }`}
                          >
                            {isBlocked
                              ? 'Bloqueado'
                              : remaining === 0
                              ? 'Sem vagas'
                              : `${remaining} ${remaining === 1 ? 'vaga restante' : 'vagas restantes'}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Formulário Curto */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs h-fit">
                <h2 className="text-base font-bold text-slate-900">2. Dados do atendimento</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preencha as informações básicas para concluir
                </p>

                <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
                    <span className="text-xs font-medium text-slate-500 block">Horário selecionado</span>
                    {selectedSlot ? (
                      <span className="font-semibold text-teal-700">
                        {formatDateBR(selectedSlot.data || selectedSlot.date || selectedDate)} às{' '}
                        {formatTimeBR(selectedSlot.horario_inicio || selectedSlot.start_time || selectedSlot.time)}
                      </span>
                    ) : (
                      <span className="text-slate-400">Nenhum horário selecionado</span>
                    )}
                  </div>

                  <div>
                    <label htmlFor="service-type" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Tipo de atendimento
                    </label>
                    <select
                      id="service-type"
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      {SERVICE_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="booking-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Observação <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <textarea
                      id="booking-notes"
                      rows={3}
                      maxLength={300}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex.: Primeira consulta, disponibilidade apenas no início do horário..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Não informe dados médicos sensíveis ou histórico clínico neste campo.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={!selectedSlot || bookingSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {bookingSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Confirmando...
                      </>
                    ) : (
                      'Confirmar Agendamento'
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MEUS AGENDAMENTOS */}
      {activeTab === 'my' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Seus Agendamentos</h2>
            <button
              type="button"
              onClick={fetchAppointments}
              disabled={loadingAppointments}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingAppointments ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>

          {loadingAppointments ? (
            <LoadingSpinner label="Carregando seus agendamentos..." />
          ) : appointments.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Você ainda não possui agendamentos"
              description="Escolha uma data e horário na aba Agendar Horário para marcar seu atendimento."
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
                >
                  Agendar agora
                </button>
              }
            />
          ) : (
            <div className="space-y-6">
              {/* Agendamento Ativo Destacado */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-teal-700">
                  Agendamento Ativo
                </h3>
                {activeAppointments.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                    Nenhum agendamento ativo no momento.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {activeAppointments.map((apt) => {
                      const dateVal = apt.slot?.data || apt.slot?.date || apt.date;
                      const timeVal = apt.slot?.horario_inicio || apt.slot?.start_time || apt.time;
                      return (
                        <div
                          key={apt.id}
                          className="rounded-2xl border-2 border-teal-500/40 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                <Calendar className="h-4 w-4 text-teal-600" />
                                {formatDateBR(dateVal)} às {formatTimeBR(timeVal)}
                              </span>
                              <AppointmentStatusBadge status={apt.status} />
                            </div>
                            <p className="text-sm font-medium text-slate-700">
                              {apt.tipo_atendimento || apt.service_type || 'Atendimento Odontológico'}
                            </p>
                            {(apt.observacoes || apt.notes) && (
                              <p className="flex items-start gap-1.5 text-xs text-slate-500">
                                <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                {apt.observacoes || apt.notes}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={cancelingId === apt.id}
                            onClick={() => handleCancel(apt.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors"
                          >
                            {cancelingId === apt.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )}
                            Cancelar Agendamento
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Histórico Anterior */}
              {pastAppointments.length > 0 && (
                <section className="space-y-3">
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    <History className="h-4 w-4" />
                    Histórico Anterior
                  </h3>
                  <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    {pastAppointments.map((apt) => {
                      const dateVal = apt.slot?.data || apt.slot?.date || apt.date;
                      const timeVal = apt.slot?.horario_inicio || apt.slot?.start_time || apt.time;
                      return (
                        <div
                          key={apt.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {formatDateBR(dateVal)} • {formatTimeBR(timeVal)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {apt.tipo_atendimento || apt.service_type || 'Atendimento Odontológico'}
                            </p>
                          </div>
                          <AppointmentStatusBadge status={apt.status} />
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
