import { useState } from 'react';
import type { PageId } from '../data/giftCards';
import type { WalletTransaction } from '../lib/walletService';

interface HistoryPageProps {
  isSignedIn: boolean;
  transactions: WalletTransaction[];
  loading: boolean;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onNavigate: (page: PageId) => void;
}

type HistoryFilter = 'all' | 'bonus' | 'card_sale' | 'withdrawal';

function formatTxDate(value: WalletTransaction['createdAt']): string {
  if (!value) return 'Just now';
  try {
    const date = typeof value.toDate === 'function' ? value.toDate() : null;
    if (!date || Number.isNaN(date.getTime())) return 'Recorded';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recorded';
  }
}

export function HistoryPage({
  isSignedIn,
  transactions,
  loading,
  onOpenAuth,
  onNavigate,
}: HistoryPageProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const visible =
    filter === 'all' ? transactions : transactions.filter((item) => item.type === filter);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-[18px] p-5 sm:p-8 border border-gv-border/90 shadow-[0_4px_24px_-12px_rgba(11,20,38,0.08)]">
        <div className="mb-6">
          <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-gv-text leading-[1.15]">
            Transaction History
          </h1>
          <p className="text-[14px] text-gv-muted mt-1.5 leading-relaxed">
            Track your welcome bonus, gift card submissions, and payout requests.
          </p>
        </div>

        {!isSignedIn ? (
          <div className="py-10 px-4 text-center border border-dashed border-gv-border rounded-[14px]">
            <p className="text-[15px] font-bold text-gv-text">Sign in to view your history</p>
            <p className="text-sm text-gv-muted mt-1.5 max-w-sm mx-auto">
              Create an account or sign in to track your $15.00 welcome bonus, card sales, and
              wallet activity.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="h-11 px-5 bg-gv-primary hover:bg-gv-primary-hover text-white text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="h-11 px-5 bg-gv-primary-soft hover:bg-[#E1DCFF] text-gv-primary text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
              >
                Sign in
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F9] rounded-[11px] mb-5 w-fit"
              role="tablist"
              aria-label="Filter transactions"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'bonus', label: 'Bonus' },
                  { id: 'card_sale', label: 'Card Sales' },
                  { id: 'withdrawal', label: 'Withdrawals' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-2 text-xs font-semibold rounded-[8px] whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-gv-text shadow-[0_1px_4px_rgba(23,35,61,0.08)]'
                        : 'text-gv-muted hover:text-gv-text'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {loading && (
              <div className="space-y-3" aria-label="Loading transactions">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[68px] rounded-[13px] bg-[#F5F7FB] animate-pulse" />
                ))}
              </div>
            )}

            {!loading && visible.length === 0 && (
              <div className="py-10 px-4 text-center border border-dashed border-gv-border rounded-[14px]">
                <p className="text-[15px] font-bold text-gv-text">No transactions yet</p>
                <p className="text-sm text-gv-muted mt-1.5">
                  Your transactions will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('sell')}
                  className="mt-5 h-11 px-6 bg-gv-primary hover:bg-gv-primary-hover text-white text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
                >
                  Sell a Card
                </button>
              </div>
            )}

            {!loading && visible.length > 0 && (
              <ul className="divide-y divide-[#EEF0F6]">
                {visible.map((item) => {
                  const isBonus = item.type === 'bonus';
                  const isWithdrawal = item.type === 'withdrawal';
                  const amountPrefix = isWithdrawal ? '-' : '+';
                  const amountColor = isBonus
                    ? 'text-[#0E7A6E]'
                    : isWithdrawal
                      ? 'text-gv-text'
                      : 'text-gv-text';
                  const statusColor = isBonus ? 'text-[#0E7A6E]' : 'text-gv-amber';

                  return (
                    <li
                      key={item.id}
                      className="py-4 px-2 -mx-2 rounded-[12px] first:pt-2 last:pb-2 flex items-start justify-between gap-4 transition-colors hover:bg-[#F7F8FD]"
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold tracking-[-0.01em] text-gv-text truncate">
                          {item.title}
                        </p>
                        <p className="text-[12.5px] text-gv-muted mt-1 leading-relaxed">
                          <span>{item.subtitle}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatTxDate(item.createdAt)}</span>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className={`font-display text-[15px] font-bold tabular-nums tracking-[-0.02em] ${amountColor}`}>
                          {amountPrefix}${item.amount.toFixed(2)}
                        </p>
                        <p className={`text-[12px] font-semibold mt-0.5 ${statusColor}`}>{item.status}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
