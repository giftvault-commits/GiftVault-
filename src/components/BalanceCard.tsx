interface BalanceCardProps {
  availableBalance: number;
  pendingBalance: number;
  compact?: boolean;
}

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function BalanceCard({
  availableBalance,
  pendingBalance,
  compact = false,
}: BalanceCardProps) {
  const totalBalance = availableBalance + pendingBalance;

  return (
    <div
      className={`relative overflow-hidden rounded-[20px] text-white bg-gradient-to-br from-[#3C31D1] via-[#4F44E3] to-[#685DF0] ring-1 ring-inset ring-white/15 shadow-[0_18px_36px_-16px_rgba(63,52,214,0.6)] ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-7'
      }`}
    >
      <div
        className="pointer-events-none absolute -top-20 -right-14 w-56 h-56 rounded-full bg-white/[0.12] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 w-52 h-52 rounded-full bg-[#10A99A]/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-white/75">
          Total Wallet Balance
        </p>

        <div
          className={`font-display font-bold tabular-nums tracking-[-0.035em] leading-[1.08] mt-2.5 mb-5 ${
            compact ? 'text-[32px] sm:text-[36px]' : 'text-[36px] sm:text-[42px]'
          }`}
        >
          {formatUsd(totalBalance)}
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-white/70 mb-1">
              Available
            </p>
            <p className="font-display text-[17px] sm:text-[18px] font-bold tabular-nums tracking-[-0.02em]">
              {formatUsd(availableBalance)}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-white/70 mb-1">
              Pending
            </p>
            <p className="font-display text-[17px] sm:text-[18px] font-bold tabular-nums tracking-[-0.02em]">
              {formatUsd(pendingBalance)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
