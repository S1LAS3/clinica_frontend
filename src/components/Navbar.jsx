import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, Menu, ShieldCheck, Stethoscope, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm group-hover:bg-teal-700 transition-colors">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-slate-900 sm:text-base">
              Clínica Odonto
            </span>
            <span className="block text-[11px] font-medium text-teal-700">
              Atendimento Universitário Gratuito
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Navegação principal">
          <NavLink to="/" end className={navLinkClass}>
            Início
          </NavLink>

          {isAuthenticated && !isAdmin && (
            <NavLink to="/aluno" className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              Área do Aluno
            </NavLink>
          )}

          {isAuthenticated && isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Painel Admin
            </NavLink>
          )}

          {!isAuthenticated ? (
            <div className="ml-2 flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                className="rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
              >
                Cadastrar
              </Link>
            </div>
          ) : (
            <div className="ml-3 flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                  <User className="h-4 w-4" />
                </span>
                <span className="max-w-[140px] truncate font-medium text-slate-700">
                  {user?.nome || user?.name || user?.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </div>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-1.5 md:hidden">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
            Início
          </NavLink>
          {isAuthenticated && !isAdmin && (
            <NavLink to="/aluno" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              Área do Aluno
            </NavLink>
          )}
          {isAuthenticated && isAdmin && (
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Painel Admin
            </NavLink>
          )}
          {!isAuthenticated ? (
            <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-slate-700"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                onClick={() => setMobileOpen(false)}
                className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Cadastrar
              </Link>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 truncate">
                {user?.nome || user?.name || user?.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
