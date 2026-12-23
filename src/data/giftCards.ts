export type PageId = 'home' | 'sell' | 'wallet' | 'transactions' | 'support';

export const MIN_SELL_AMOUNT = 25;
export const MIN_WITHDRAWAL_AMOUNT = 25;

export interface GiftCardItem {
  name: string;
  icon: string;
  baseRate: number;
  sellRate: number;
  change: string | null;
  changeDirection: 'up' | 'down' | 'flat';
}

const RATE_MARKUP_USD = 10;

function makeCard(
  name: string,
  slug: string,
  baseRate: number,
  change: string | null = null
): GiftCardItem {
  const changeDirection: 'up' | 'down' | 'flat' =
    change && change.startsWith('+')
      ? 'up'
      : change && change.startsWith('-')
        ? 'down'
        : 'flat';
  return {
    name,
    icon: `/assets/cards/${slug}.png`,
    baseRate,
    sellRate: Math.round((baseRate + RATE_MARKUP_USD) * 100) / 100,
    change,
    changeDirection,
  };
}

export const GIFT_CARD_CATALOG: readonly GiftCardItem[] = [
  makeCard('Chime', 'chime', 9.73, '+0.1%'),
  makeCard('Apple iTunes', 'apple-itunes', 10.98, '-0.27%'),
  makeCard('Steam', 'steam', 10.44, '-1.69%'),
  makeCard('Razer Gold', 'razer-gold', 10.55, '+0.09%'),
  makeCard('Xbox', 'xbox', 8.37, '+0.36%'),
  makeCard('eBay', 'ebay', 7.03, '+5.4%'),
  makeCard('Sephora', 'sephora', 9.1, '+0.11%'),
  makeCard('Google Play', 'google-play', 8.64, null),
  makeCard('Vanilla', 'vanilla', 10.8, '+81.82%'),
  makeCard('American Express', 'american-express', 3.6, '-51.22%'),
  makeCard('VISA', 'visa', 8.1, '-2.17%'),
  makeCard('Nordstrom', 'nordstrom', 6.12, '+3.03%'),
  makeCard('Footlocker', 'footlocker', 9.55, '+0.1%'),
  makeCard('Macys', 'macys', 9.09, '+0.89%'),
  makeCard('Nike', 'nike', 9, '+4.17%'),
  makeCard('Gamestop', 'gamestop', 7.38, '+1.23%'),
  makeCard('PlayStation', 'playstation', 6.48, '+1.41%'),
  makeCard('Roblox', 'roblox', 6.12, '+1.49%'),
  makeCard('CVS Pharmacy', 'cvs-pharmacy', 9.81, '-1.8%'),
  makeCard('Walmart', 'walmart', 6.12, '-2.86%'),
  makeCard('Dollar General', 'dollar-general', 9.99, '+0.91%'),
  makeCard('Target', 'target', 8.82, '+2.08%'),
  makeCard('Amazon', 'amazon', 4.59, '+1.77%'),
  makeCard('DoorDash', 'doordash', 6.3, '-0.16%'),
  makeCard('Green Snake', 'green-snake', 10.18, '+0.99%'),
] as const;

export const GIFT_CARDS: readonly string[] = GIFT_CARD_CATALOG.map((c) => c.name);

export const GIFT_CARD_MAP: Record<string, GiftCardItem> = Object.fromEntries(
  GIFT_CARD_CATALOG.map((card) => [card.name, card])
);

export const CARD_COUNTRIES: readonly { code: string; label: string; fullName: string }[] = [
  { code: 'USA', label: 'United States (USA)', fullName: 'United States' },
] as const;

export const CARD_TYPES: readonly string[] = ['Code', 'Physical'] as const;

export const PROCESSING_SPEEDS: readonly string[] = ['Standard', 'Express'] as const;

export const PAYMENT_METHODS: readonly string[] = [
  'Cash App',
  'PayPal',
  'Payoneer',
  'Swipe',
] as const;

export interface SanitizedSubmission {
  id: string;
  category: string;
  country: string;
  balance: string;
  amount: number;
  cardType: string;
  speed: string;
  codeMasked: string;
  status: string;
  createdAt: string | null;
}

export interface WithdrawalReceipt {
  id: string;
  reference: string;
  method: string;
  amount: number;
  detailsMasked: string;
  status: string;
  createdAt: string;
  isDemo: true;
}

export const SUPPORT_EMAIL = 'giftvaault@gmail.com';

export const SUPPORT_TOPICS: readonly string[] = [
  'Complaint',
  'Withdrawal Help',
  'Card Submission',
  'Account Issue',
  'General Question',
] as const;

export interface SupportReceipt {
  id: string;
  reference: string;
  topic: string;
  email: string;
  messagePreview: string;
  delivered: boolean;
  createdAt: string;
}

export const BRAND_BADGE_STYLES: Record<string, { bg: string; text: string }> = {
  'Google Play': { bg: 'bg-[#E9F5F2]', text: 'text-[#0E7A6E]' },
  'Apple iTunes': { bg: 'bg-[#EEF0F6]', text: 'text-[#24304C]' },
  Amazon: { bg: 'bg-[#FFF3E8]', text: 'text-[#B45E14]' },
  Steam: { bg: 'bg-[#EBF0FA]', text: 'text-[#28457A]' },
  PlayStation: { bg: 'bg-[#EAEFFF]', text: 'text-[#2C45B8]' },
  Xbox: { bg: 'bg-[#EAF5ED]', text: 'text-[#1F6F3D]' },
  Walmart: { bg: 'bg-[#EAF3FF]', text: 'text-[#1E5AA8]' },
  Roblox: { bg: 'bg-[#F0F1F5]', text: 'text-[#2B3345]' },
  'Razer Gold': { bg: 'bg-[#EAF6EE]', text: 'text-[#1D723B]' },
  Target: { bg: 'bg-[#FDEEEF]', text: 'text-[#A62834]' },
  Nike: { bg: 'bg-[#F1F2F6]', text: 'text-[#1E2433]' },
  Sephora: { bg: 'bg-[#F4EFF5]', text: 'text-[#4B2C52]' },
  eBay: { bg: 'bg-[#EEEAFF]', text: 'text-[#4938C7]' },
  DoorDash: { bg: 'bg-[#FDEFE9]', text: 'text-[#B13918]' },
  Chime: { bg: 'bg-[#E8F6F1]', text: 'text-[#127455]' },
  'CVS Pharmacy': { bg: 'bg-[#FCEEEF]', text: 'text-[#9F2B35]' },
  Vanilla: { bg: 'bg-[#FCEEF1]', text: 'text-[#A82745]' },
  'American Express': { bg: 'bg-[#EAF2FA]', text: 'text-[#1C5AA0]' },
  VISA: { bg: 'bg-[#EAF0FB]', text: 'text-[#1A438F]' },
  Nordstrom: { bg: 'bg-[#EEF0F4]', text: 'text-[#202634]' },
  Footlocker: { bg: 'bg-[#F0F2F7]', text: 'text-[#1E2433]' },
  Macys: { bg: 'bg-[#FDEEEF]', text: 'text-[#B32433]' },
  Gamestop: { bg: 'bg-[#EEF0F4]', text: 'text-[#1F2533]' },
  'Dollar General': { bg: 'bg-[#FFF8E3]', text: 'text-[#8C6807]' },
  'Green Snake': { bg: 'bg-[#EAF7EC]', text: 'text-[#1D7A32]' },
};
