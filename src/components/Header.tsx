import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, Wallet } from 'lucide-react';
import type { PageId } from '../data/giftCards';

interface HeaderProps {
  activePage: PageId;
  user: User | null;
  displayName?: string | null;
  onNavigate: (page: PageId) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'sell', label: 'Sell' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'transactions', label: 'History' },
  { id: 'support', label: 'Support' },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'GV').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Header({
  activePage,
  user,
  displayName,
  onNavigate,
  onOpenAuth,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const effectiveName = displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';

  return (
    <header className="sticky top-0 z-40 h-[60px] bg-white/90 backdrop-blur-md border-b border-gv-border/80">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 font-display text-[19px] sm:text-[20px] font-extrabold tracking-[-0.03em] leading-none whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary rounded-md py-1"
          aria-label="GiftVault home"
        >
          <img
            src="/assets/logo-mark.png"
            alt=""
            width={30}
            height={30}
            className="w-[30px] h-[30px] rounded-[8px] object-cover shrink-0 ring-1 ring-[#000D35]/12 shadow-[0_2px_6px_rgba(0,13,53,0.16)]"
          />
          <span>
            <span className="text-gv-text">Gift</span>
            <span className="text-gv-primary">Vault</span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-[14px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary rounded-sm ${
                  isActive
                    ? 'font-semibold text-gv-text'
                    : 'font-medium text-gv-muted hover:text-gv-text'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[12px] h-[2.5px] rounded-full bg-gv-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative shrink-0 flex items-center gap-2.5" ref={menuRef}>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="h-9 pl-1 pr-2.5 rounded-full bg-[#F3F4FA] hover:bg-[#E9EBF6] border border-gv-border/70 flex items-center gap-2 shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary"
                aria-label="Account menu"
                aria-expanded={menuOpen}
              >
                <span className="w-7 h-7 rounded-full bg-gv-primary text-white font-display font-bold text-[11px] grid place-items-center">
                  {getInitials(effectiveName, user.email)}
                </span>
                <span className="hidden sm:inline text-[13px] font-semibold text-gv-text max-w-[110px] truncate">
                  {effectiveName.split(/\s+/)[0]}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-[14px] shadow-[0_16px_40px_-12px_rgba(11,20,38,0.2)] border border-gv-border p-1.5 z-50">
                  <div className="px-3 py-2.5 border-b border-[#F0F2F7]">
                    <p className="text-[13.5px] font-semibold text-gv-text truncate">{effectiveName}</p>
                    <p className="text-[12px] text-gv-muted truncate mt-0.5">{user.email}</p>
                  </div>

                  <div className="pt-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('wallet');
                      }}
                      className="w-full h-9.5 px-3 rounded-[9px] text-[13.5px] font-medium text-gv-text hover:bg-[#F5F7FB] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <Wallet className="w-4 h-4 text-gv-muted" />
                      <span>My Wallet</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full h-9.5 px-3 rounded-[9px] text-[13.5px] font-medium text-[#A62834] hover:bg-[#FCEEEF] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="hidden sm:inline-flex items-center justify-center h-9 px-3.5 text-[13.5px] font-semibold text-gv-text hover:text-gv-primary whitespace-nowrap shrink-0 cursor-pointer transition-colors rounded-[9px]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="h-9 px-4 bg-gv-primary hover:bg-gv-primary-hover text-white text-[13px] font-semibold rounded-[9px] shadow-[0_2px_10px_-3px_rgba(81,70,229,0.55)] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gv-primary"
              >
                <span className="sm:hidden">Sign in</span>
                <span className="hidden sm:inline">Get started</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
