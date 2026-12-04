import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resendVerification } from '../api/auth';
import { getErrorMessage } from '../api/axios';

const NAV = [
  { to: '/dashboard', label: 'Garáž' },
  { to: '/map', label: 'Mapa' },
  { to: '/help', label: 'Nápověda' },
  { to: '/reviews', label: 'Recenze' },
  { to: '/account', label: 'Můj účet' },
];

// Upozornění na neověřený e-mail (bez ověření nechodí upozornění na STK a servis)
function VerifyBanner() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  if (!user || user.emailVerified !== false) return null;

  async function resend() {
    setSending(true);
    try {
      setMessage(await resendVerification());
    } catch (err) {
      setMessage(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-[#fff3cd] border-b border-[#e0c97a] text-[#664d03]">
      <div className="max-w-[1100px] mx-auto px-4 py-2 text-sm">
        {message || (
          <>
            Tvůj e-mail <b>{user.email}</b> zatím není ověřený. Bez ověření ti nebudou chodit upozornění.{' '}
            <button onClick={resend} disabled={sending} className="underline font-bold">
              {sending ? 'Posílám...' : 'Poslat ověřovací e-mail znovu'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="bg-[#1f3a5f] text-white">
        <div className="max-w-[1100px] mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link to="/dashboard" className="text-xl font-bold text-white no-underline">AutoApp</Link>
          <nav aria-label="Hlavní navigace" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) => (isActive ? 'text-white font-bold underline' : 'text-[#cfdcec] hover:text-white')}
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-[#cfdcec] hidden sm:inline">{user?.name || user?.email}</span>
            <button onClick={logout} className="bg-white text-[#1f3a5f] px-3 py-1 font-bold hover:bg-[#e6e6e6]">
              Odhlásit
            </button>
          </div>
        </div>
      </header>
      <VerifyBanner />
      <main className="max-w-[1100px] mx-auto px-4 py-5">{children}</main>
      <footer className="max-w-[1100px] mx-auto px-4 py-6 text-xs text-ink-muted border-t border-panel-border mt-8">
        AutoApp – maturitní projekt · <Link to="/help" className="underline">Nápověda</Link>
      </footer>
    </div>
  );
}
