import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

const TONE_STYLES: Record<ToastMessage['tone'], { bg: string; icon: typeof CheckCircle2 }> = {
  success: { bg: 'bg-[#17233D] text-white', icon: CheckCircle2 },
  error: { bg: 'bg-[#8F2430] text-white', icon: AlertCircle },
  info: { bg: 'bg-[#17233D] text-white', icon: Info },
};

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;
  const { bg, icon: Icon } = TONE_STYLES[toast.tone];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 right-4 bottom-[74px] md:bottom-6 md:left-auto md:right-6 md:max-w-sm z-50"
    >
      <div className={`${bg} rounded-2xl px-4 py-3.5 shadow-[0_12px_32px_-8px_rgba(23,35,61,0.45)] flex items-start gap-3`}>
        <Icon className="w-5 h-5 shrink-0 mt-0.5 text-white/90" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">{toast.title}</p>
          {toast.description && (
            <p className="text-xs text-white/80 mt-1 leading-relaxed">{toast.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 -m-1 text-white/70 hover:text-white cursor-pointer shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
