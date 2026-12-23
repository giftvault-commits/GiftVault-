import { type FormEvent, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { MIN_WITHDRAWAL_AMOUNT, type PageId, type WithdrawalReceipt } from '../data/giftCards';
import {
  PAYMENT_METHOD_CONFIGS,
  PAYMENT_METHOD_MAP,
  validatePaymentDetails,
} from '../data/paymentMethods';
import { recordWithdrawalTransaction, type WalletTransaction } from '../lib/walletService';
import { BalanceCard } from './BalanceCard';

interface WalletPageProps {
  availableBalance: number;
  pendingBalance: number;
  displayPendingBalance?: number;
  userUid: string | null;
  transactions: WalletTransaction[];
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onNavigate: (page: PageId) => void;
  onWithdrawalCreated: (receipt: WithdrawalReceipt) => void;
  onNotify: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function WalletPage({
  availableBalance,
  pendingBalance,
  displayPendingBalance,
  userUid,
  transactions,
  onOpenAuth,
  onNavigate,
  onWithdrawalCreated,
  onNotify,
}: WalletPageProps) {
  const [method, setMethod] = useState('');
  const [amount, setAmount] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<WithdrawalReceipt | null>(null);

  const activeConfig = method ? PAYMENT_METHOD_MAP[method] : null;
  const recentWithdrawals = transactions.filter((t) => t.type === 'withdrawal').slice(0, 5);

  function handleMethodChange(nextMethod: string) {
    setMethod(nextMethod);
    setFieldValues({});
    setFormError(null);
  }

  function handleFieldChange(key: string, value: string) {
    setFieldValues((prev) => ({ ...prev, [key]: value }));
    setFormError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!userUid) {
      onNotify(
        'info',
        'Sign in required',
        'Sign in or create an account to manage your wallet balance.'
      );
      onOpenAuth('signin');
      return;
    }

    if (!method || !activeConfig) {
      setFormError('Please select a payment method.');
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_WITHDRAWAL_AMOUNT) {
      setFormError(
        `Minimum withdrawal amount is $${MIN_WITHDRAWAL_AMOUNT}.00.`
      );
      return;
    }

    if (parsedAmount > availableBalance) {
      setFormError(
        `Insufficient available balance. You can request up to $${availableBalance.toFixed(2)}.`
      );
      return;
    }

    const validation = validatePaymentDetails(method, fieldValues);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method,
          amount: parsedAmount,
          fields: validation.cleaned,
        }),
      });

      const rawText = await response.text();
      let data: { receipt?: WithdrawalReceipt; error?: string } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        data = {};
      }

      if (!response.ok || !data.receipt) {
        const message = data.error || 'Could not submit withdrawal request.';
        setFormError(message);
        onNotify('error', 'Request failed', message);
        return;
      }

      const subtitle = `${data.receipt.reference} · ${data.receipt.detailsMasked}`;
      await recordWithdrawalTransaction(userUid, availableBalance, pendingBalance, {
        txId: data.receipt.id,
        method: data.receipt.method,
        detailsMasked: subtitle,
        amount: data.receipt.amount,
      });

      setSubmittedReceipt(data.receipt);
      onWithdrawalCreated(data.receipt);
      onNotify(
        'success',
        'Withdrawal request submitted',
        `${data.receipt.method} · $${data.receipt.amount.toFixed(2)} · Waiting approval`
      );
      setMethod('');
      setAmount('');
      setFieldValues({});
    } catch {
      const message = 'Could not complete your withdrawal request. Please try again.';
      setFormError(message);
      onNotify('error', 'Request failed', message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
      <div className="lg:col-span-5 space-y-5">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-gv-text leading-[1.15]">
            My Wallet
          </h1>
          <p className="text-[14px] text-gv-muted mt-1.5 leading-relaxed">
            Review your balance and submit payout requests.
          </p>
        </div>

        <BalanceCard
          availableBalance={availableBalance}
          pendingBalance={displayPendingBalance ?? pendingBalance}
          compact
        />

        {recentWithdrawals.length > 0 && (
          <div className="bg-white rounded-[20px] p-5 border border-[#ECEFF6] shadow-[0_4px_20px_-8px_rgba(17,29,56,0.06)]">
            <h2 className="text-[14px] font-bold tracking-[-0.01em] text-gv-text mb-3">
              Withdrawal Requests
            </h2>
            <ul className="divide-y divide-[#F0F2F7]">
              {recentWithdrawals.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gv-text truncate">{item.title}</p>
                    <p className="text-xs text-gv-muted mt-0.5 truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-[14.5px] font-bold text-gv-text tabular-nums tracking-[-0.015em]">
                      ${item.amount.toFixed(2)}
                    </p>
                    <p className="text-[11.5px] text-gv-amber font-semibold mt-0.5">{item.status}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <section className="lg:col-span-7 mt-6 lg:mt-0">
        <div className="bg-white rounded-[20px] p-5 sm:p-8 border border-[#ECEFF6] shadow-[0_4px_20px_-8px_rgba(17,29,56,0.06)]">
          {submittedReceipt ? (
            <div className="py-4">
              <div className="w-12 h-12 rounded-full bg-[#E8F6F2] text-[#0E7A6E] grid place-items-center mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <h2 className="text-[22px] font-extrabold tracking-[-0.025em] text-gv-text">
                Request Submitted
              </h2>
              <p className="text-sm text-gv-muted mt-1.5 leading-relaxed">
                Your withdrawal request has been submitted and is waiting approval. The requested
                amount is held in your pending balance while it is reviewed.
              </p>

              <dl className="mt-6 divide-y divide-[#EEF0F6] border-t border-b border-[#EEF0F6] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-gv-muted">Status</dt>
                  <dd className="font-semibold text-gv-amber inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{submittedReceipt.status}</span>
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-gv-muted">Reference</dt>
                  <dd className="font-mono font-semibold text-gv-text">
                    {submittedReceipt.reference}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-gv-muted">Payment Method</dt>
                  <dd className="font-semibold text-gv-text">{submittedReceipt.method}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-gv-muted">Amount</dt>
                  <dd className="font-display text-[15px] font-bold text-gv-text tabular-nums tracking-[-0.015em]">
                    ${submittedReceipt.amount.toFixed(2)}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-gv-muted">Account</dt>
                  <dd className="font-medium text-gv-text text-right truncate max-w-[260px]">
                    {submittedReceipt.detailsMasked}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('transactions')}
                  className="flex-1 h-11 px-5 bg-gv-primary hover:bg-gv-primary-hover text-white text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
                >
                  View History
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedReceipt(null)}
                  className="flex-1 h-11 px-5 bg-gv-primary-soft hover:bg-[#E1DCFF] text-gv-primary text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
                >
                  New Withdrawal
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-gv-text mb-1">
                Withdraw Funds
              </h2>
              <p className="text-[13.5px] text-gv-muted mb-5 leading-relaxed">
                Choose a payment method and provide the required payout details. Minimum withdrawal
                is ${MIN_WITHDRAWAL_AMOUNT}.00.
              </p>

              {!userUid && (
                <div className="mb-5 rounded-[12px] bg-gv-primary-soft px-4 py-3.5 text-[13px] text-gv-text flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span>Sign in to access your balance and request withdrawals.</span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signin')}
                    className="h-9 px-3.5 bg-gv-primary hover:bg-gv-primary-hover text-white text-xs font-semibold rounded-[9px] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    Sign in
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="wallet-method" className="block text-sm font-semibold text-gv-text mb-2">
                    Select Payment Method
                  </label>
                  <select
                    id="wallet-method"
                    value={method}
                    onChange={(e) => handleMethodChange(e.target.value)}
                    className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
                  >
                    <option value="">Choose payment method</option>
                    {PAYMENT_METHOD_CONFIGS.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {pm.label}
                      </option>
                    ))}
                  </select>
                  {activeConfig && (
                    <p className="text-xs text-gv-muted mt-1.5">
                      {activeConfig.summary} · {activeConfig.processingNote}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="wallet-amount" className="text-sm font-semibold text-gv-text">
                      Withdrawal Amount (USD)
                    </label>
                    {userUid && availableBalance >= MIN_WITHDRAWAL_AMOUNT && (
                      <button
                        type="button"
                        onClick={() => {
                          setAmount(availableBalance.toFixed(2));
                          setFormError(null);
                        }}
                        className="text-xs font-semibold text-gv-primary hover:underline cursor-pointer tabular-nums"
                      >
                        Use max (${availableBalance.toFixed(2)})
                      </button>
                    )}
                  </div>
                  <input
                    id="wallet-amount"
                    type="number"
                    inputMode="decimal"
                    min={MIN_WITHDRAWAL_AMOUNT}
                    step="any"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={`Minimum $${MIN_WITHDRAWAL_AMOUNT}`}
                    className="w-full h-12 px-3.5 text-[15px] font-semibold tabular-nums bg-white border border-gv-border rounded-[10px] text-gv-text placeholder:font-normal placeholder:text-[#8691A6] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
                  />
                  {userUid && availableBalance < MIN_WITHDRAWAL_AMOUNT && (
                    <p className="text-xs text-gv-muted mt-1.5 tabular-nums">
                      Minimum withdrawal is ${MIN_WITHDRAWAL_AMOUNT}.00. You currently have $
                      {availableBalance.toFixed(2)} available.
                    </p>
                  )}
                </div>

                {activeConfig && (
                  <div className="pt-2 space-y-4 border-t border-[#F0F2F7]">
                    {activeConfig.fields.map((field) => (
                      <div key={`${activeConfig.id}-${field.key}`}>
                        <label
                          htmlFor={`wallet-field-${field.key}`}
                          className="block text-sm font-semibold text-gv-text mb-2"
                        >
                          {field.label}
                        </label>
                        <input
                          id={`wallet-field-${field.key}`}
                          type={field.type}
                          maxLength={field.maxLength}
                          value={fieldValues[field.key] || ''}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          autoComplete="off"
                          className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text placeholder:text-[#8A94A8] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {formError && (
                  <p role="alert" className="text-[13px] font-medium text-[#A62834]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-gv-primary hover:bg-gv-primary-hover disabled:opacity-65 disabled:cursor-not-allowed text-white font-semibold text-[15px] tracking-[-0.01em] rounded-[12px] shadow-[0_6px_16px_-6px_rgba(81,70,229,0.55)] cursor-pointer transition-all duration-150 mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gv-primary"
                >
                  {submitting ? 'Submitting Request...' : 'Request Withdrawal'}
                </button>

                <p className="text-xs text-gv-muted pt-1 leading-relaxed">
                  Submitted withdrawal requests move to pending balance and stay waiting approval
                  until reviewed and processed.
                </p>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
