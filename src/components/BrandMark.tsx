import type { ReactNode } from 'react';

interface BrandMarkProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-11 h-11',
};

function renderMark(name: string): { bg: string; ring?: string; content: ReactNode } {
  switch (name) {
    case 'Chime':
      return {
        bg: '#1EC677',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M27.4 14.2a9 9 0 1 0 0 11.6"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.6"
              strokeLinecap="round"
            />
          </svg>
        ),
      };

    case 'Apple iTunes':
      return {
        bg: '#111216',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M23.6 13.8c1.1-1.3 1.7-3 1.5-4.8-1.5.1-3.3 1-4.3 2.3-.9 1.1-1.7 2.9-1.5 4.6 1.7.1 3.3-.9 4.3-2.1Z"
              fill="#FFFFFF"
            />
            <path
              d="M28.9 22.8c0-2.8 2.3-4.2 2.4-4.3-1.3-1.9-3.3-2.2-4-2.2-1.7-.2-3.3 1-4.2 1-.9 0-2.2-1-3.7-1-1.9 0-3.7 1.1-4.6 2.8-2 3.5-.5 8.6 1.4 11.4.9 1.4 2.1 2.9 3.6 2.9 1.4-.1 2-.9 3.7-.9s2.2.9 3.7.9c1.5 0 2.5-1.4 3.4-2.8 1.1-1.6 1.5-3.1 1.5-3.2 0 0-3.2-1.2-3.2-4.6Z"
              fill="#FFFFFF"
            />
          </svg>
        ),
      };

    case 'Steam':
      return {
        bg: 'linear-gradient(155deg, #102542 0%, #1B5E98 100%)',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <circle cx="25" cy="14.5" r="5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
            <circle cx="25" cy="14.5" r="2.1" fill="#FFFFFF" />
            <path
              d="M8.5 22.2l6.9 2.9a4.4 4.4 0 1 0 3.7-4.5l3.7-2.6"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="17.2" cy="25.6" r="2.1" fill="#FFFFFF" />
          </svg>
        ),
      };

    case 'Razer Gold':
      return {
        bg: '#161A12',
        ring: 'inset 0 0 0 2px #52A82E',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <circle cx="20" cy="20" r="11" fill="#D9AB38" />
            <circle cx="20" cy="20" r="8.6" fill="none" stroke="#FFF1B8" strokeWidth="1" opacity="0.85" />
            <path
              d="M15.4 15.2h9.2l-6.4 9.6h6.4"
              fill="none"
              stroke="#1A160B"
              strokeWidth="2.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
      };

    case 'Xbox':
      return {
        bg: '#107C10',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M11.8 11.4c3.4.9 6.2 3.1 8.2 5.4 2-2.3 4.8-4.5 8.2-5.4M12.4 28.8c1.5-4.7 4.4-8.4 7.6-10.8 3.2 2.4 6.1 6.1 7.6 10.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
      };

    case 'eBay':
      return {
        bg: '#FFFFFF',
        ring: 'inset 0 0 0 1px #E4E7F0',
        content: (
          <span className="font-extrabold text-[11px] tracking-[-0.06em] leading-none select-none">
            <span className="text-[#E53238]">e</span>
            <span className="text-[#0064D2]">b</span>
            <span className="text-[#F5AF02]">a</span>
            <span className="text-[#86B817]">y</span>
          </span>
        ),
      };

    case 'Sephora':
      return {
        bg: '#101012',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M21.4 8.5c-1.8 4.4-6.2 7.7-5.8 14.3.2 3.7 2.2 6.8 3.8 8.7 2.8-2.9 5.3-7.6 4.6-13.2-.5-4-1.7-7.1-2.6-9.8Z"
              fill="#FFFFFF"
            />
          </svg>
        ),
      };

    case 'Google Play':
      return {
        bg: '#181C24',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path d="M13 10.5l10.2 9.5L13 29.5V10.5Z" fill="#00C4FF" />
            <path d="M13 10.5l13.8 7.5-3.6 2L13 10.5Z" fill="#00E676" />
            <path d="M23.2 20l3.6 2L13 29.5 23.2 20Z" fill="#FF3D47" />
            <path d="M23.2 20l3.6-2 3.4 2-3.4 2-3.6-2Z" fill="#FFC400" />
          </svg>
        ),
      };

    case 'Vanilla':
      return {
        bg: '#D91E36',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M15.8 20.5h8.4l-4.2 10.5-4.2-10.5Z"
              fill="#FFFFFF"
            />
            <path
              d="M14.5 18.2a5.5 5.5 0 0 1 11 0H14.5Z"
              fill="#FFFFFF"
            />
            <circle cx="20" cy="11.2" r="2.1" fill="#FFD166" />
          </svg>
        ),
      };

    case 'American Express':
      return {
        bg: '#006FCF',
        content: (
          <span className="font-extrabold text-[8.5px] leading-[1.02] tracking-[0.02em] text-white text-center select-none">
            AM
            <br />
            EX
          </span>
        ),
      };

    case 'VISA':
      return {
        bg: '#1434CB',
        content: (
          <span className="font-extrabold italic text-[10.5px] tracking-[-0.02em] text-white leading-none select-none">
            VISA
          </span>
        ),
      };

    case 'Nordstrom':
      return {
        bg: '#141518',
        content: (
          <span className="font-serif font-bold text-[19px] text-white leading-none select-none">
            N
          </span>
        ),
      };

    case 'Footlocker':
      return {
        bg: '#FFFFFF',
        ring: 'inset 0 0 0 1px #DFE3EE',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <rect x="11" y="9" width="3.5" height="22" fill="#17191F" />
            <rect x="18.25" y="9" width="3.5" height="22" fill="#17191F" />
            <rect x="25.5" y="9" width="3.5" height="22" fill="#17191F" />
          </svg>
        ),
      };

    case 'Macys':
      return {
        bg: '#E21A2C',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M20 9.5l3.05 6.85 7.45.75-5.6 5.05 1.65 7.35L20 25.75l-6.55 3.75 1.65-7.35-5.6-5.05 7.45-.75L20 9.5Z"
              fill="#FFFFFF"
            />
          </svg>
        ),
      };

    case 'Nike':
      return {
        bg: '#111216',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M11.6 18.8c-2 2.4-2.1 5.4.5 6.3 1.9.6 4.7-.1 7.6-1.3L31 19l-14.6 3.5c-1.8.4-3.2.2-3.8-.6-.6-.7-.5-1.9-1-3.1Z"
              fill="#FFFFFF"
            />
          </svg>
        ),
      };

    case 'Gamestop':
      return {
        bg: '#14151A',
        content: (
          <span className="font-extrabold text-[12px] tracking-[-0.04em] leading-none select-none">
            <span className="text-white">G</span>
            <span className="text-[#EE3124]">S</span>
          </span>
        ),
      };

    case 'PlayStation':
      return {
        bg: '#00439C',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M17.5 11v17.2m0-17.2c4.4 0 7 1.8 7 5s-2.6 5-7 5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10.5 26.8l6.2-2.2m5.6 1.6l7.2-2.2"
              fill="none"
              stroke="#8BC5FF"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        ),
      };

    case 'Roblox':
      return {
        bg: '#121318',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <g transform="rotate(14 20 20)">
              <rect x="11.5" y="11.5" width="17" height="17" rx="2" fill="#FFFFFF" />
              <rect x="17.2" y="17.2" width="5.6" height="5.6" rx="0.8" fill="#121318" />
            </g>
          </svg>
        ),
      };

    case 'CVS Pharmacy':
      return {
        bg: '#CC0000',
        content: (
          <span className="font-extrabold text-[11px] tracking-[0.01em] text-white leading-none select-none">
            CVS
          </span>
        ),
      };

    case 'Walmart':
      return {
        bg: '#0071CE',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <g stroke="#FFC220" strokeWidth="3.2" strokeLinecap="round">
              <line x1="20" y1="9.5" x2="20" y2="14.2" />
              <line x1="20" y1="25.8" x2="20" y2="30.5" />
              <line x1="10.9" y1="14.8" x2="15" y2="17.1" />
              <line x1="25" y1="22.9" x2="29.1" y2="25.2" />
              <line x1="29.1" y1="14.8" x2="25" y2="17.1" />
              <line x1="15" y1="22.9" x2="10.9" y2="25.2" />
            </g>
          </svg>
        ),
      };

    case 'Dollar General':
      return {
        bg: '#FFDC00',
        content: (
          <span className="font-extrabold text-[13px] tracking-[-0.04em] text-[#111216] leading-none select-none">
            DG
          </span>
        ),
      };

    case 'Target':
      return {
        bg: '#CC0000',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <circle cx="20" cy="20" r="10.2" fill="none" stroke="#FFFFFF" strokeWidth="3.6" />
            <circle cx="20" cy="20" r="4.1" fill="#FFFFFF" />
          </svg>
        ),
      };

    case 'Amazon':
      return {
        bg: '#161E2E',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <text
              x="20"
              y="22.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="19"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              a
            </text>
            <path
              d="M11.5 26.8c4.8 3.2 12.2 3.2 17 0"
              fill="none"
              stroke="#FF9900"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M26.8 25.4l2.4 1-1.1 2.4"
              fill="none"
              stroke="#FF9900"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
      };

    case 'DoorDash':
      return {
        bg: '#FF3008',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M10.5 16.5h13.2a4.6 4.6 0 0 1 0 9.2H18.4c-1.8 0-2.6-1.4-2.1-2.8h6.8a1.8 1.8 0 0 0 0-3.6H12.7c-1.3 0-2.2-1.1-2.2-2.8Z"
              fill="#FFFFFF"
            />
          </svg>
        ),
      };

    case 'Green Snake':
      return {
        bg: '#44D62C',
        content: (
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
            <path
              d="M20 19.5c0-4.2 3.2-6.8 6.4-5.4 2.4 1 2.9 4.2 1.2 6.5M20 19.5c-3.6-2.1-7.4-.6-7.8 2.8-.3 2.6 2.1 4.8 5 4.4M20 19.5c1.8 3.8.2 7.8-3 8.8"
              fill="none"
              stroke="#0F2A0B"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="20" cy="19.5" r="2.2" fill="#0F2A0B" />
          </svg>
        ),
      };

    default:
      return {
        bg: '#EEEAFF',
        content: (
          <span className="font-bold text-[15px] text-gv-primary leading-none select-none">
            {name.charAt(0).toUpperCase()}
          </span>
        ),
      };
  }
}

export function BrandMark({ name, size = 'md' }: BrandMarkProps) {
  const { bg, ring, content } = renderMark(name);
  const sizeClass = SIZE_CLASSES[size];

  return (
    <span
      className={`${sizeClass} rounded-full grid place-items-center shrink-0 overflow-hidden shadow-[0_1px_2px_rgba(23,35,61,0.08)]`}
      style={{ background: bg, boxShadow: ring ? `${ring}, 0 1px 2px rgba(23,35,61,0.06)` : undefined }}
      aria-hidden="true"
    >
      {content}
    </span>
  );
}
