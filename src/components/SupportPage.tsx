import { type FormEvent, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import { SUPPORT_EMAIL, SUPPORT_TOPICS, type SupportReceipt } from '../data/giftCards';

interface SupportPageProps {
  supportEmailConfigured: boolean | null;
  defaultEmail: string;
  onConfiguredChange: (configured: boolean) => void;
  onNotify: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:'"]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function SupportPage({
  supportEmailConfigured,
  defaultEmail,
  onConfiguredChange,
  onNotify,
}: SupportPageProps) {
  const [topic, setTopic] = useState<string>(SUPPORT_TOPICS[0]);
  const [email, setEmail] = useState(defaultEmail);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<SupportReceipt | null>(null);
  const [sentReceipts, setSentReceipts] = useState<SupportReceipt[]>([]);
  const prefilledRef = useRef(Boolean(defaultEmail));

  useEffect(() => {
    if (defaultEmail && !prefilledRef.current) {
      prefilledRef.current = true;
      setEmail(defaultEmail);
    }
  }, [defaultEmail]);

  const mailtoSubject = encodeURIComponent(`[GiftVault ${topic}] Support Request`);
  const mailtoBody = encodeURIComponent(
    [
      email.trim() ? `Reply Email: ${email.trim()}` : '',
      `Topic: ${topic}`,
      '',
      message.trim(),
    ]
      .filter((line, idx) => line.length > 0 || idx === 2)
      .join('\n')
  );
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setLastSent(null);

    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedEmail || !trimmedMessage) {
      setFormError('Please complete all fields.');
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          email: trimmedEmail,
          message: trimmedMessage,
        }),
      });

      const rawText = await response.text();
      let data: {
        configured?: boolean;
        delivered?: boolean;
        receipt?: SupportReceipt;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        data = {};
      }

      if (typeof data.configured === 'boolean') {
        onConfiguredChange(data.configured);
      }

      if (!response.ok || !data.receipt || !data.delivered) {
        const errText = data.error || 'Could not send your message. Please try again.';
        setFormError(errText);
        onNotify('error', 'Message not sent', errText);
        return;
      }

      setLastSent(data.receipt);
      setSentReceipts((prev) => [data.receipt!, ...prev]);
      onNotify(
        'success',
        'Sent to GiftVault support',
        `Delivered to ${SUPPORT_EMAIL} (${data.receipt.reference})`
      );
      setMessage('');
    } catch {
      const errText = 'Could not reach the server. Please try again or email us directly below.';
      setFormError(errText);
      onNotify('error', 'Network error', errText);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-[18px] p-5 sm:p-8 border border-gv-border/90 shadow-[0_4px_24px_-12px_rgba(11,20,38,0.08)]">
        <div className="mb-6">
          <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-gv-text leading-[1.15]">
            Customer Support
          </h1>
          <p className="text-[14px] text-gv-muted mt-1.5 leading-relaxed">
            Send complaints or help requests directly to{' '}
            <span className="font-semibold text-gv-text">{SUPPORT_EMAIL}</span>.
          </p>
        </div>

        {supportEmailConfigured === false && (
          <div className="mb-5 rounded-[12px] bg-[#FFF8EB] border border-[#F5E0B5] px-4 py-3.5 text-[13px] text-[#7A4B0F] leading-relaxed">
            <p>
              Direct server delivery is awaiting setup. Add{' '}
              <span className="font-mono font-semibold">GMAIL_APP_PASSWORD</span> in your server
              secrets so form submissions email{' '}
              <span className="font-semibold">{SUPPORT_EMAIL}</span> automatically.
            </p>
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 mt-2 font-semibold text-[#6A3E08] underline hover:text-[#4F2D04]"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send via your email app instead</span>
            </a>
          </div>
        )}

        {lastSent && (
          <div className="mb-5 rounded-[12px] bg-[#E8F6F2] border border-[#C6E8DD] px-4 py-3.5 text-[13px] text-[#0E5E55] flex items-start gap-2.5 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#0E7A6E]" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Message delivered to {SUPPORT_EMAIL} ({lastSent.reference})
              </p>
              <p className="mt-0.5 text-[#17685F]">
                We&apos;ll reply to <span className="font-medium">{lastSent.email}</span> as soon as
                possible.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="support-topic" className="block text-sm font-semibold text-gv-text mb-2">
                Topic
              </label>
              <select
                id="support-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              >
                {SUPPORT_TOPICS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="support-email" className="block text-sm font-semibold text-gv-text mb-2">
                Your Reply Email
              </label>
              <input
                id="support-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError(null);
                }}
                placeholder="Enter your email"
                className="w-full h-12 px-3.5 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text placeholder:text-[#8A94A8] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="support-message" className="block text-sm font-semibold text-gv-text mb-2">
              Message
            </label>
            <textarea
              id="support-message"
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setFormError(null);
              }}
              placeholder="Describe your complaint or how we can help you..."
              className="w-full px-3.5 py-3 text-[15px] bg-white border border-gv-border rounded-[11px] text-gv-text placeholder:text-[#8A94A8] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all resize-y min-h-[120px]"
            />
          </div>

          {formError && (
            <div role="alert" className="text-[13px] font-medium text-[#A62834] space-y-1">
              <p>{formError}</p>
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1 font-semibold underline text-[#8C1E29]"
              >
                Open email app to send to {SUPPORT_EMAIL}
              </a>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-gv-primary hover:bg-gv-primary-hover disabled:opacity-65 disabled:cursor-not-allowed text-white font-semibold text-[15px] tracking-[-0.01em] rounded-[12px] shadow-[0_6px_16px_-6px_rgba(81,70,229,0.55)] cursor-pointer transition-all duration-150 mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gv-primary"
          >
            {submitting ? 'Sending to Support...' : 'Send Message'}
          </button>
        </form>

        {sentReceipts.length > 0 && (
          <div className="mt-7 pt-5 border-t border-[#ECEFF5]">
            <h2 className="text-sm font-bold text-gv-text mb-3">Sent Messages</h2>
            <ul className="space-y-2.5">
              {sentReceipts.map((item) => (
                <li key={item.id} className="text-[13px] leading-relaxed">
                  <span className="font-mono font-semibold text-gv-text">{item.reference}</span>
                  <span className="text-gv-muted" aria-hidden="true"> · </span>
                  <span className="font-semibold text-gv-text">{item.topic}</span>
                  <span className="text-gv-muted" aria-hidden="true"> · </span>
                  <span className="text-gv-muted">{item.messagePreview}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-7 pt-6 border-t border-[#ECEFF5]">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-gv-text">Reach us directly</h2>
          <p className="text-[13px] text-gv-muted mt-1">
            Contact our support team via email, WhatsApp, or Telegram.
          </p>

          <div className="mt-3 divide-y divide-[#F0F2F7]">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="min-h-[56px] py-3 px-2 -mx-2 rounded-[12px] flex items-center justify-between gap-3 text-sm text-gv-text hover:bg-[#F7F8FD] hover:text-gv-primary transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-gv-primary-soft text-gv-primary grid place-items-center shrink-0">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-semibold">Email</span>
              </span>
              <span className="text-[13.5px] font-medium text-gv-muted truncate">
                {SUPPORT_EMAIL}
              </span>
            </a>

            <a
              href="https://wa.me/12523539873"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[56px] py-3 px-2 -mx-2 rounded-[12px] flex items-center justify-between gap-3 text-sm text-gv-text hover:bg-[#F4FAF8] hover:text-[#0E7A6E] transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#E8F6F2] text-[#0E7A6E] grid place-items-center shrink-0">
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-semibold">WhatsApp</span>
              </span>
              <span className="text-[13.5px] font-medium text-gv-muted tabular-nums whitespace-nowrap">
                +1(252)-353-9873
              </span>
            </a>

            <a
              href="https://t.me/+12523539873"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[56px] py-3 px-2 -mx-2 rounded-[12px] flex items-center justify-between gap-3 text-sm text-gv-text hover:bg-[#F3F7FD] hover:text-gv-primary transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#EAF3FF] text-[#1E5AA8] grid place-items-center shrink-0">
                  <Send className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-semibold">Telegram</span>
              </span>
              <span className="text-[13.5px] font-medium text-gv-muted tabular-nums whitespace-nowrap">
                +1(252)-353-9873
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
