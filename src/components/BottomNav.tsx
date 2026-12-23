import { CreditCard, Headphones, Home, ReceiptText, Wallet } from 'lucide-react';
import type { PageId } from '../data/giftCards';

interface BottomNavProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const TABS: { id: PageId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'sell', label: 'Sell', Icon: CreditCard },
  { id: 'wallet', label: 'Wallet', Icon: Wallet },
  { id: 'transactions', label: 'History', Icon: ReceiptText },
  { id: 'support', label: 'Support', Icon: Headphones },
];

export function BottomNav({ activePage, onNavigate }: BottomNavProps) {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 backdrop-blur-md border-t border-gv-border/80 pb-safe"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-5 h-[58px]">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:bg-gv-primary-soft/50 ${
                isActive ? 'text-gv-primary' : 'text-[#6C778E] hover:text-gv-text'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.25 : 1.8} />
              <span className={`text-[10.5px] tracking-[0.01em] leading-tight whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
