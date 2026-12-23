import { type FormEvent, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import {
  CARD_COUNTRIES,
  CARD_TYPES,
  GIFT_CARD_MAP,
  GIFT_CARDS,
  MIN_SELL_AMOUNT,
  PROCESSING_SPEEDS,
  type SanitizedSubmission,
} from '../data/giftCards';
import { recordCardSaleTransaction } from '../lib/walletService';
import { BrandMark } from './BrandMark';

interface SellPageProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  storageConfigured: boolean | null;
  userUid: string | null;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSubmissionCreated: (submission: SanitizedSubmission) => void;
  onNotify: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function SellPage({
  selectedCategory,
  onCategoryChange,
  storageConfigured,
  userUid,
  onOpenAuth,
  onSubmissionCreated,
  onNotify,
}: SellPageProps) {
  const [country, setCountry] = useState<string>(CARD_COUNTRIES[0].code);
  const [amount, setAmount] = useState('');
  const [cardType, setCardType] = useState<string>(CARD_TYPES[0]);
  const [cardCode, setCardCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [speed, setSpeed] = useState<string>(PROCESSING_SPEEDS[0]);
  const [estimateText, setEstimateText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<SanitizedSubmission | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCard = GIFT_CARD_MAP[selectedCategory];
  const parsedAmountPreview = Number(amount);
  const isBelowMinimum =
    amount.trim().length > 0 &&
    Number.isFinite(parsedAmountPreview) &&
    parsedAmountPreview < MIN_SELL_AMOUNT;
  const hasValidAmount =
    amount.trim().length > 0 &&
    Number.isFinite(parsedAmountPreview) &&
    parsedAmountPreview >= MIN_SELL_AMOUNT &&
    parsedAmountPreview <= 100000;
  const estimatedPayout =
    hasValidAmount && activeCard ? parsedAmountPreview * activeCard.sellRate : null;

  const formatUsd = (value: number) =>
    value.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!userUid) {
      onNotify(
        'info',
        'Sign in required',
        'Create an account or sign in so your balance and history stay updated.'
      );
      onOpenAuth('signup');
      return;
    }

    const parsedAmount = Number(amount);
    const trimmedCode = cardCode.trim();

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError(`Please enter a gift card balance of $${MIN_SELL_AMOUNT} or more.`);
      return;
    }

    if (parsedAmount < MIN_SELL_AMOUNT) {
      setFormError(
        `Minimum gift card balance to sell is $${MIN_SELL_AMOUNT}.00. Cards below $${MIN_SELL_AMOUNT} cannot be submitted.`
      );
      return;
    }

    if (parsedAmount > 100000) {
      setFormError('Please enter a gift card balance up to $100,000.');
      return;
    }

    if (!trimmedCode) {
      setFormError('Please enter the gift card code.');
      return;
    }

    setSubmitting(true);
    setEstimateText('Pending review...');

    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          country,
          amount: parsedAmount,
          cardType,
          code: trimmedCode,
          speed,
        }),
      });

      const rawText = await response.text();
      let data: { submission?: SanitizedSubmission; error?: string } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        data = {};
      }

      if (!response.ok || !data.submission) {
        const message = data.error || 'Could not save your submission. Please try again.';
        setEstimateText(null);
        setFormError(message);
        onNotify('error', 'Submission failed', message);
        return;
      }

      const submission = data.submission;
      try {
        await recordCardSaleTransaction(userUid, {
          txId: submission.id,
          category: submission.category,
          country: submission.country,
          cardType: submission.cardType,
          speed: submission.speed,
          codeMasked: submission.codeMasked,
          amount: submission.amount,
        });
      } catch {
        onNotify(
          'info',
          'Card saved for review',
          'Your card was recorded, though adding it to your transaction history failed.'
        );
      }

      setEstimateText('Submitted');
      setLastReceipt(submission);
      onSubmissionCreated(submission);
      onNotify(
        'success',
        'Card submitted for review',
        `${selectedCategory} · ${submission.country} · ${submission.balance}`
      );
      setAmount('');
      setCardCode('');
      setShowCode(false);
    } catch {
      const message = 'Could not reach the server. Please check your connection and try again.';
      setEstimateText(null);
      setFormError(message);
      onNotify('error', 'Network error', message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-[18px] p-5 sm:p-8 border border-gv-border/90 shadow-[0_4px_24px_-12px_rgba(11,20,38,0.08)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-gv-text">
              Sell Gift Card
            </h1>
            <p className="text-sm text-gv-muted mt-1">
              Minimum balance is ${MIN_SELL_AMOUNT}.00 per card.
            </p>
          </div>
          {activeCard && <BrandMark name={activeCard.name} size="lg" />}
        </div>

        {!userUid && (
          <div className="mb-5 rounded-[12px] bg-gv-primary-soft px-4 py-3.5 text-[13px] text-gv-text flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span>Sign in or create an account to link submissions to your wallet balance.</span>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="h-9 px-3.5 bg-gv-primary hover:bg-gv-primary-hover text-white text-xs font-semibold rounded-[9px] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Sign in
            </button>
          </div>
        )}

        {storageConfigured === false && (
          <div className="mb-5 rounded-[12px] bg-[#FFF8EB] px-4 py-3 text-[13px] text-[#7A4B0F] leading-relaxed">
            Live JSONBin storage is not configured yet. Add{' '}
            <span className="font-mono font-semibold">JSONBIN_BIN_ID</span> and{' '}
            <span className="font-mono font-semibold">JSONBIN_MASTER_KEY</span> to your server
            secrets to save submissions.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="sell-category" className="block text-sm font-semibold text-gv-text mb-2">
              Gift Card Category
            </label>
            <select
              id="sell-category"
              value={selectedCategory}
              onChange={(e) => {
                onCategoryChange(e.target.value);
                setEstimateText(null);
              }}
              className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
            >
              {GIFT_CARDS.map((card) => (
                <option key={card} value={card}>
                  {card}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sell-country" className="block text-sm font-semibold text-gv-text mb-2">
                Country
              </label>
              <select
                id="sell-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              >
                {CARD_COUNTRIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-amount" className="block text-sm font-semibold text-gv-text mb-2">
                Gift Card Balance (USD)
              </label>
              <input
                id="sell-amount"
                type="number"
                inputMode="decimal"
                min={MIN_SELL_AMOUNT}
                step="any"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setFormError(null);
                  if (estimateText === 'Submitted') setEstimateText(null);
                }}
                placeholder={`Minimum $${MIN_SELL_AMOUNT}`}
                aria-invalid={isBelowMinimum}
                className={`w-full h-12 px-3.5 text-[15px] font-semibold tabular-nums bg-white border rounded-[10px] text-gv-text placeholder:font-normal placeholder:text-[#8691A6] focus:outline-none focus:ring-3 transition-all ${
                  isBelowMinimum
                    ? 'border-[#C64551] focus:border-[#A62834] focus:ring-[#C64551]/15'
                    : 'border-gv-border focus:border-gv-primary focus:ring-gv-primary/12'
                }`}
              />
              {isBelowMinimum && (
                <p className="text-xs font-medium text-[#A62834] mt-1.5">
                  Must be ${MIN_SELL_AMOUNT}.00 or above to sell.
                </p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sell-type" className="block text-sm font-semibold text-gv-text mb-2">
                Card Type
              </label>
              <select
                id="sell-type"
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
                className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              >
                {CARD_TYPES.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-speed" className="block text-sm font-semibold text-gv-text mb-2">
                Processing Speed
              </label>
              <select
                id="sell-speed"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              >
                {PROCESSING_SPEEDS.map((speedOption) => (
                  <option key={speedOption} value={speedOption}>
                    {speedOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sell-code" className="block text-sm font-semibold text-gv-text mb-2">
              Gift Card Code
            </label>
            <div className="relative">
              <input
                id="sell-code"
                type={showCode ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={cardCode}
                onChange={(e) => {
                  setCardCode(e.target.value);
                  setFormError(null);
                }}
                placeholder="Enter the card code"
                className="w-full h-12 pl-3.5 pr-12 text-[15px] font-mono bg-white border border-gv-border rounded-[11px] text-gv-text placeholder:font-sans placeholder:text-[#8A94A8] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCode((prev) => !prev)}
                aria-label={showCode ? 'Hide card code' : 'Show card code'}
                className="w-11 h-11 absolute right-0.5 top-1/2 -translate-y-1/2 grid place-items-center text-gv-muted hover:text-gv-text cursor-pointer rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary"
              >
                {showCode ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>

          <div className="rounded-[12px] bg-[#F5F4FF] border border-[#E1DDFF] px-5 py-4 mt-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#555F78]">
              {estimateText ? 'Submission Status' : `Current Sell Rate · ${selectedCategory}`}
            </p>
            <p className="font-display text-[26px] font-bold tracking-[-0.03em] text-gv-primary mt-1 tabular-nums">
              {estimateText ?? (activeCard ? `$${activeCard.sellRate.toFixed(2)}` : 'Rate unavailable')}
            </p>
            {!estimateText && activeCard && (
              <p className="text-[12.5px] text-[#555F78] mt-1 tabular-nums">
                {activeCard.change ? `Market change: ${activeCard.change} · ` : ''}
                Minimum balance ${MIN_SELL_AMOUNT}.00
              </p>
            )}

            {!estimateText && activeCard && (
              <div className="mt-4 pt-3.5 border-t border-[#DED9FF] flex items-end justify-between gap-4">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#555F78]">
                    Estimated Payout
                  </p>
                  <p className="text-[12.5px] text-[#555F78] mt-0.5 tabular-nums">
                    {hasValidAmount
                      ? `${formatUsd(parsedAmountPreview)} × $${activeCard.sellRate.toFixed(2)}`
                      : isBelowMinimum
                        ? `Minimum balance is $${MIN_SELL_AMOUNT}.00`
                        : `Enter $${MIN_SELL_AMOUNT} or more to calculate`}
                  </p>
                </div>
                <p
                  className={`font-display text-[24px] font-extrabold tracking-[-0.03em] tabular-nums ${
                    estimatedPayout !== null ? 'text-gv-text' : 'text-[#9099AD]'
                  }`}
                >
                  {estimatedPayout !== null ? formatUsd(estimatedPayout) : '—'}
                </p>
              </div>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-[13px] font-medium text-[#A62834]">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || isBelowMinimum}
            className="w-full h-12 bg-gv-primary hover:bg-gv-primary-hover disabled:opacity-55 disabled:cursor-not-allowed text-white font-semibold text-[15px] tracking-[-0.01em] rounded-[12px] shadow-[0_6px_16px_-6px_rgba(81,70,229,0.55)] cursor-pointer transition-all duration-150 mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gv-primary"
          >
            {submitting
              ? 'Submitting...'
              : isBelowMinimum
                ? `Minimum $${MIN_SELL_AMOUNT} Required`
                : 'Submit Card'}
          </button>

          <p className="text-xs text-gv-muted pt-1">
            Only cards with a balance of ${MIN_SELL_AMOUNT}.00 or above are accepted. Submitted
            cards are not added to your wallet balance until review is approved, and codes stay
            masked in transaction history.
          </p>
        </form>

        {lastReceipt && (
          <div className="mt-6 pt-5 border-t border-[#ECEFF5]">
            <p className="text-sm font-semibold text-gv-text">Latest submission receipt</p>
            <p className="text-[13px] text-gv-muted mt-1 leading-relaxed">
              {lastReceipt.category} · {lastReceipt.country} ·{' '}
              <span className="font-display font-bold text-gv-text tabular-nums">
                {lastReceipt.balance}
              </span>{' '}
              · Code{' '}
              <span className="font-mono text-gv-text">{lastReceipt.codeMasked}</span> ·{' '}
              <span className="text-gv-amber font-medium">{lastReceipt.status}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
