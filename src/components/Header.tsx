import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppSection, PlayerProfile } from '../types/tournament';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: User | null;
  player: PlayerProfile | null;
  onSignIn: () => void;
  onSignOut: () => void;
  authLoading: boolean;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'overview', label: 'Обзор' },
  { id: 'teams', label: 'Команды' },
  { id: 'agents', label: 'Свободные игроки' },
  { id: 'player', label: 'Кабинет игрока' },
  { id: 'captain', label: 'Кабинет капитана' },
];

export function Header({
  activeSection,
  onNavigate,
  user,
  player,
  onSignIn,
  onSignOut,
  authLoading,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#100f0c]/95 backdrop-blur-md border-b border-[#55412b]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="font-display text-xl font-bold tracking-wider text-[#f3ecdd] uppercase whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8ad48] rounded"
        >
          ANIMAL <span className="text-[#d8ad48]">PARTY</span>
        </button>

        {/* Zone 2: 5 single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7 h-16" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative h-16 inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8ad48] rounded ${
                  isActive ? 'text-[#f1d581]' : 'text-[#dfd2b9] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#d8ad48]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authLoading}
              title={`Аккаунт: ${player?.nickname || user.displayName || user.email || ''}`}
              className="hidden sm:inline-flex items-center min-h-[40px] px-4 py-2 text-xs font-medium text-[#f3ecdd] bg-[#211a12] hover:bg-[#2c2217] border border-[#745b36] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8ad48]"
            >
              {player ? `${player.nickname} · Выйти` : 'Выйти'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="hidden sm:inline-flex items-center min-h-[40px] px-4 py-2 text-xs font-bold text-[#211810] bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d581]"
            >
              {authLoading ? 'Вход...' : 'Войти'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#59452b] bg-[#17130f] text-[#f3ecdd] hover:text-[#f1d581]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#55412b] bg-[#14110d] px-4 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#d8ad48]/15 text-[#f1d581] border border-[#d8ad48]/40'
                    : 'text-[#dfd2b9] hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#55412b]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-medium text-[#f3ecdd] bg-[#211a12] border border-[#745b36] text-center"
              >
                {player ? `${player.nickname} · Выйти` : 'Выйти из аккаунта'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-bold text-[#211810] bg-[#d8ad48]"
              >
                Войти через Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
