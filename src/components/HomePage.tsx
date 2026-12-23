import { useMemo, useState } from 'react';
import { ChevronRight, CreditCard, Headphones, ReceiptText, Search, Wallet } from 'lucide-react';
import { GIFT_CARD_CATALOG, type PageId } from '../data/giftCards';
import { BalanceCard } from './BalanceCard';
import { BrandMark } from './BrandMark';

interface HomePageProps {
  availableBalance: number;
  pendingBalance: number;
  isSignedIn: boolean;
  displayName?: string | null;
  onNavigate: (page: PageId) => void;
  onSelectCard: (cardName: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
}

const QUICK_ACTIONS: { label: string; page: PageId; Icon: typeof CreditCard }[] = [
  { label: 'Sell Card', page: 'sell', Icon: CreditCard },
  { label: 'Wallet', page: 'wallet', Icon: Wallet },
  { label: 'History', page: 'transactions', Icon: ReceiptText },
  { label: 'Support', page: 'support', Icon: Headphones },
];

export function HomePage({
  availableBalance,
  pendingBalance,
  isSignedIn,
  displayName,
  onNavigate,
  onSelectCard,
  onOpenAuth,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GIFT_CARD_CATALOG;
    return GIFT_CARD_CATALOG.filter((item) => item.name.toLowerCase().includes(q));
  }, [searchQuery]);

  const firstName = displayName ? displayName.trim().split(/\s+/)[0] : '';

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-10 lg:items-start">
      {/* Left column: Headline, Balance, Quick Actions, Trust Facts, Banner */}
      <div className="lg:col-span-5 lg:sticky lg:top-[84px] space-y-5">
        <section>
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-0.035em] text-gv-text leading-[1.12]">
            {isSignedIn && firstName
              ? `Welcome back, ${firstName}`
              : 'Turn unused gift cards into cash.'}
          </h1>
          <p className="text-[14.5px] sm:text-[15.5px] text-gv-muted mt-2 leading-relaxed">
            {isSignedIn
              ? 'Check live rates, submit a card, or track your payouts.'
              : 'Transparent rates across 25 major brands with fast review and dedicated support.'}
          </p>
        </section>

        <BalanceCard
          availableBalance={availableBalance}
          pendingBalance={pendingBalance}
        />

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3" role="group" aria-label="Quick actions">
          {QUICK_ACTIONS.map(({ label, page, Icon }) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className="min-h-[78px] bg-white rounded-[14px] px-2 py-3 border border-gv-border/80 flex flex-col items-center justify-center gap-2 shadow-[0_1px_2px_rgba(11,20,38,0.03)] cursor-pointer transition-all duration-150 hover:-translate-y-0.5 hover:border-[#CFD5E6] hover:shadow-[0_10px_24px_-10px_rgba(11,20,38,0.12)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary"
            >
              <span className="w-9 h-9 rounded-full bg-gv-primary-soft text-gv-primary grid place-items-center">
                <Icon className="w-[17px] h-[17px]" strokeWidth={2.1} />
              </span>
              <span className="text-[11.5px] sm:text-[12px] font-semibold text-gv-text whitespace-nowrap">
                {label}
              </span>
            </button>
          ))}
        </div>

        <dl className="grid grid-cols-3 divide-x divide-gv-border/90 py-1">
          <div className="pr-3">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-gv-muted">
              Brands
            </dt>
            <dd className="font-display text-[19px] font-bold text-gv-text tabular-nums tracking-[-0.02em] mt-0.5">
              {GIFT_CARD_CATALOG.length}
            </dd>
          </div>
          <div className="px-3">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-gv-muted">
              Minimum
            </dt>
            <dd className="font-display text-[19px] font-bold text-gv-text tabular-nums tracking-[-0.02em] mt-0.5">
              $25
            </dd>
          </div>
          <div className="pl-3">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-gv-muted">
              Payouts
            </dt>
            <dd className="font-display text-[19px] font-bold text-gv-text tabular-nums tracking-[-0.02em] mt-0.5">
              4 methods
            </dd>
          </div>
        </dl>

        <section className="bg-white rounded-[16px] p-5 sm:p-6 border border-gv-border/80 shadow-[0_2px_12px_-6px_rgba(11,20,38,0.06)]">
          <h2 className="font-display text-[16.5px] font-bold text-gv-text tracking-[-0.02em]">
            {isSignedIn ? 'Your GiftVault account is active' : 'Claim a $15.00 welcome bonus'}
          </h2>
          <p className="text-[13.5px] text-gv-muted mt-1.5 leading-relaxed">
            {isSignedIn
              ? 'Submit cards with a $25 minimum balance and track every payout directly in your history.'
              : 'Create a free account with email or Google and receive a one-time $15.00 bonus credited to your wallet.'}
          </p>
          {!isSignedIn && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="h-10 px-4 bg-gv-primary hover:bg-gv-primary-hover text-white text-[13px] font-semibold rounded-[9px] cursor-pointer transition-colors whitespace-nowrap shadow-[0_4px_12px_-4px_rgba(81,70,229,0.55)]"
              >
                Create free account
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="h-10 px-2 text-[13px] font-semibold text-gv-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                Sign in
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Right column: Live Gift Card Rate Board */}
      <section className="lg:col-span-7 mt-9 lg:mt-0">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-[21px] sm:text-[23px] font-extrabold text-gv-text tracking-[-0.03em]">
              Gift Card Rates
            </h2>
            <p className="text-[13.5px] text-gv-muted mt-0.5">
              Select a brand below to submit your card for review.
            </p>
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className="w-4 h-4 text-gv-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands..."
              aria-label="Filter gift card brands"
              className="w-full h-10 pl-9 pr-3 text-[13.5px] bg-white border border-gv-border rounded-[10px] text-gv-text placeholder:text-[#8691A6] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
            />
          </div>
        </div>

        <div className="bg-white rounded-[18px] overflow-hidden border border-gv-border/90 shadow-[0_4px_24px_-12px_rgba(11,20,38,0.08)]">
          <div className="px-4 sm:px-5 py-2.5 bg-[#F8F9FC] border-b border-[#EBEEF5] flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-gv-muted">
            <span>Brand</span>
            <span className="pr-7">Sell Rate (USD)</span>
          </div>

          {filteredCards.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-[15.5px] font-bold text-gv-text">No matching brands found</p>
              <p className="text-[13.5px] text-gv-muted mt-1">
                Try clearing your search to view all {GIFT_CARD_CATALOG.length} supported cards.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 h-9.5 px-4 text-[13px] font-semibold text-gv-primary bg-gv-primary-soft rounded-[9px] hover:bg-[#E1DCFF] cursor-pointer transition-colors"
              >
                Show all brands
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F2F8]">
              {filteredCards.map((card) => {
                const changeClass =
                  card.changeDirection === 'up'
                    ? 'text-[#0B7A6E]'
                    : card.changeDirection === 'down'
                      ? 'text-[#B42336]'
                      : 'text-gv-muted';

                return (
                  <li key={card.name}>
                    <button
                      type="button"
                      onClick={() => onSelectCard(card.name)}
                      className="group w-full min-h-[66px] px-4 sm:px-5 py-3 flex items-center justify-between gap-4 text-left cursor-pointer transition-colors duration-150 hover:bg-[#F7F8FC] active:bg-[#F0F2F9] focus-visible:outline-none focus-visible:bg-gv-primary-soft/50"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <BrandMark name={card.name} size="md" />
                        <span className="text-[14.5px] sm:text-[15px] font-semibold tracking-[-0.012em] text-gv-text truncate group-hover:text-gv-primary transition-colors">
                          {card.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="block font-display text-[15px] font-bold text-gv-text tabular-nums tracking-[-0.02em]">
                            ${card.sellRate.toFixed(2)}
                          </span>
                          <span className={`block text-[12px] font-medium mt-0.5 tabular-nums ${changeClass}`}>
                            {card.change ?? '0.00%'}
                          </span>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-[#A4AEC2] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-gv-primary"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
