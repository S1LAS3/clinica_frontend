# Clínica Odontológica Universitária — Frontend (MVP)

Interface web responsiva (mobile-first) para gerenciamento e agendamento de atendimentos gratuitos em uma clínica odontológica universitária, integrada a uma API REST em FastAPI.

## Funcionalidades

- **Página Inicial Pública (`/`)**
  - **Banner de Status em Destaque**: informa em tempo real se a clínica está em *Atendimento Normal*, *Atendimento Reduzido* ou *Fechada*.
  - **Mural de Avisos**: exibe comunicados com avisos fixados/urgentes no topo seguidos pelos demais em ordem cronológica.
  - Ações rápidas para agendamento e acesso à área do aluno/login.

- **Autenticação (`/login` e `/cadastro`)**
  - Login e cadastro de novos usuários com validação de formulário e feedback visual.
  - Botões de preenchimento rápido para demonstração (`aluno@clinica.edu` e `admin@clinica.edu`).
  - Redirecionamento automático conforme o perfil (`admin` → `/admin`, aluno → `/aluno`).

- **Área do Aluno (`/aluno`)**
  - **Agendar Horário**: escolha de data, visualização de horários disponíveis com vagas restantes, formulário curto de atendimento e confirmação visual na tela.
  - **Meus Agendamentos**: destaque para agendamentos ativos com opção de cancelamento e listagem do histórico anterior.

- **Painel Administrativo (`/admin`)**
  - **Controle Rápido de Status**: alteração imediata entre *Normal*, *Reduzido* e *Fechado* com mensagem de destaque.
  - **Agenda do Dia / Presenças**: visualização por dia específico, próximos dias ou todos os agendamentos, com ações rápidas para marcar *Confirmado*, *Atendido*, *Faltou* ou *Cancelar*.
  - **Gerenciar Avisos**: criação, edição, exclusão e marcação de avisos como urgentes/fixados.
  - **Bloqueios & Grade**: geração de grade de horários e bloqueio/desbloqueio de horários específicos com motivo.

## Tecnologias Utilizadas

- [React 19](https://react.dev/)
- [Vite 6](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [React Router DOM v7](https://reactrouter.com/)
- [Axios](https://axios-http.com/) (com interceptor de JWT)
- [Lucide React](https://lucide.dev/)

## Estrutura do Projeto

```text
src/
├── components/       # Navbar, Layout, ProtectedRoute, badges, loading e estados vazios
├── contexts/         # AuthContext e ToastContext
├── pages/            # HomePage, LoginPage, RegisterPage, StudentPage e AdminPage
├── services/         # Cliente Axios e funções de API (api.js)
├── utils/            # Formatadores de data/hora e metadados de status
├── App.jsx           # Definição de rotas e providers
├── index.css         # Configuração do Tailwind CSS
└── main.jsx          # Ponto de entrada da aplicação
```

## Como Executar Localmente

### Pré-requisitos
- Node.js (v18+ recomendado)
- Backend FastAPI em execução (padrão: `http://localhost:8000/api`)

### Passos

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure as variáveis de ambiente a partir do exemplo:
   ```bash
   cp .env.example .env
   ```
   Edite o arquivo `.env` caso sua API esteja em outro endereço:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

### Scripts Disponíveis

- `npm run dev` — inicia o servidor de desenvolvimento Vite
- `npm run build` — gera o bundle de produção em `dist/`
- `npm run preview` — pré-visualiza o build de produção localmente
