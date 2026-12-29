# Handoff do Frontend — Clínica Odontológica Universitária (MVP)

Este documento resume o estado atual do frontend para que outros agentes possam continuar o desenvolvimento sem precisar re-explorar o projeto do zero.

## 1. Visão Geral e Stack
- **Diretório do projeto**: `/home/silassoares/projects/IHeath/front`
- **Stack**: React 19 + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) + React Router DOM v7 + Axios + Lucide React.
- **Variável de ambiente**: `VITE_API_URL=http://localhost:8000/api` (configurada em `.env` e documentada em `.env.example`).
- **Comandos**:
  - `npm run dev` — servidor de desenvolvimento
  - `npm run build` — build de produção (validado com sucesso; saída em `dist/`)

## 2. Contrato Real da API FastAPI (`http://localhost:8000/api`)
O backend usa nomes de campos em **português** e `application/json`. Pontos críticos já alinhados:

### Autenticação
- `POST /api/auth/login` — envia JSON `{ email, senha }` (não `password` nem `x-www-form-urlencoded`). Retorna `{ access_token, token_type, user }`.
- `POST /api/auth/register` — envia JSON `{ nome, email, telefone, senha, matricula? }` (`telefone` obrigatório, mínimo 8 caracteres).
- `GET /api/auth/me` — requer `Authorization: Bearer <token>`, retorna `UserOut` (`id`, `nome`, `email`, `matricula`, `telefone`, `role`).

### Público
- `GET /api/status` — retorna `{ id, status, mensagem_destaque, atualizado_em }`, onde `status` ∈ `normal | reduzido | fechado`.
- `GET /api/notices` — retorna lista de `NoticeOut` (`id`, `titulo`, `conteudo`, `urgente`, `fixado`, `criado_em`, `autor_id`, `autor_nome`).
- `GET /api/slots/available?data_inicio=YYYY-MM-DD&data_fim=YYYY-MM-DD` — retorna lista de `TimeSlotOut` (`id`, `data`, `horario_inicio`, `horario_fim`, `vagas_totais`, `vagas_ocupadas`, `bloqueado`, `motivo_bloqueio`).

### Área do Aluno (Autenticado)
- `POST /api/appointments` — envia `{ slot_id, tipo_atendimento, observacoes? }`.
  - Enum exato de `tipo_atendimento`: `"Avaliação inicial"`, `"Limpeza"`, `"Dor/Urgência"`, `"Retorno"`.
- `GET /api/appointments/me` — lista agendamentos do usuário logado (`AppointmentOut` com `slot` aninhado).
- `PATCH /api/appointments/{appointment_id}/cancel` — cancela o agendamento.

### Painel Admin (`role === 'admin'`)
- `PUT /api/admin/status` — envia `{ status, mensagem_destaque }`.
- `POST /api/admin/notices` — envia `{ titulo, conteudo, urgente, fixado }`.
- `PUT /api/admin/notices/{notice_id}` — atualiza aviso (`NoticeUpdate`).
- `DELETE /api/admin/notices/{notice_id}` — remove aviso.
- `GET /api/admin/appointments` — aceita query param opcional `data=YYYY-MM-DD`; **sem `data`**, retorna todos os agendamentos.
- `PATCH /api/admin/appointments/{appointment_id}/status` — envia `{ status }` (`confirmado | atendido | faltou | cancelado`).
- `POST /api/admin/slots/generate` — envia `{ data_inicio, data_fim, dias_semana, horario_inicio, horario_fim, duracao_minutos, vagas_por_horario }`.
- `PATCH /api/admin/slots/{slot_id}/toggle-block` — envia `{ bloqueado, motivo_bloqueio }`.

## 3. Arquitetura de Arquivos Criados
- `src/services/api.js`: cliente Axios com `TOKEN_KEY = 'clinica_odonto_token'`, `USER_KEY = 'clinica_odonto_user'`, interceptor de JWT, tratamento de `401` (dispara evento `auth:unauthorized`) e função `getErrorMessage(error)`.
- `src/contexts/AuthContext.jsx`: gerencia `user`, `token`, `loading`, `isAuthenticated`, `isAdmin`, `login`, `register`, `logout`.
- `src/contexts/ToastContext.jsx`: sistema de toasts (`success`, `error`, `warning`, `info`).
- `src/utils/formatters.js`: metadados semânticos de status (`CLINIC_STATUS_META`, `APPOINTMENT_STATUS_META`), `getTodayISO`, `formatDateBR`, `formatDateTimeBR`, `formatTimeBR`.
- `src/components/`:
  - `Layout.jsx`, `Navbar.jsx` (responsiva mobile-first)
  - `ProtectedRoute.jsx` (redireciona não autenticados para `/login` e valida `requiredRole="admin"`)
  - `StatusBadge.jsx`, `LoadingSpinner.jsx`, `EmptyState.jsx`
- `src/pages/`:
  - `HomePage.jsx` (`/`): banner de status em destaque + mural de avisos (fixados/urgentes primeiro) + CTAs.
  - `LoginPage.jsx` (`/login`): login com botões de preenchimento rápido (`aluno@clinica.edu` e `admin@clinica.edu`).
  - `RegisterPage.jsx` (`/cadastro`): cadastro com nome, e-mail, matrícula opcional, telefone obrigatório e senha.
  - `StudentPage.jsx` (`/aluno`): abas **Agendar Horário** (data -> horários livres -> formulário curto -> confirmação) e **Meus Agendamentos** (ativo destacado com cancelar + histórico).
  - `AdminPage.jsx` (`/admin`): controle rápido de status no topo + 3 abas:
    1. **Agenda do Dia / Presenças**: filtro com modos **Por dia**, **Próximos dias** e **Todos** + ações rápidas (*Confirmado*, *Atendido*, *Faltou*, *Cancelar*).
    2. **Gerenciar Avisos**: criar, editar, excluir e marcar urgente/fixado.
    3. **Bloqueios & Grade**: gerar grade para uma data e bloquear/desbloquear horários com motivo.

## 4. Pontos de Atenção / Próximos Passos Sugeridos
- **Geração de grade em lote no Admin**: o backend suporta `data_inicio`, `data_fim` e `dias_semana` (`0=Segunda .. 6=Domingo`), mas a UI atual em `AdminPage.jsx` gera para uma única data (`data_inicio = data_fim = gridForm.date`). Se quiser expandir para intervalo de datas + seleção de dias da semana, basta expor esses campos no formulário de `AdminPage.jsx`.
- **Testes automatizados**: ainda não há suíte de testes (Vitest/Playwright) configurada no frontend; apenas `npm run build` foi executado após cada alteração.
- **Autenticação demo**: os botões de preenchimento rápido em `LoginPage.jsx` preenchem a senha padrão `123456`; caso as senhas de seed no backend sejam outras (ex.: `admin123`), ajustar em `LoginPage.jsx` se desejar.
