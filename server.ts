import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import {
  CARD_COUNTRIES,
  CARD_TYPES,
  GIFT_CARDS,
  MIN_SELL_AMOUNT,
  MIN_WITHDRAWAL_AMOUNT,
  PAYMENT_METHODS,
  PROCESSING_SPEEDS,
  SUPPORT_EMAIL,
  SUPPORT_TOPICS,
  type SanitizedSubmission,
} from './src/data/giftCards.ts';
import { validatePaymentDetails } from './src/data/paymentMethods.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BIN_ID_PATTERN = /^[a-fA-F0-9]{16,32}$/;
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:'"]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SUPPORT_RATE_WINDOW_MS = 15 * 60 * 1000;
const SUPPORT_RATE_MAX = 5;
const supportRateBuckets = new Map<string, number[]>();

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeMailAddress(raw: string, fallback: string): string {
  const cleaned = stripWrappingQuotes(raw).trim();
  if (!cleaned) return fallback;
  const bracketMatch = cleaned.match(/<([^<>]+)>/);
  const candidate = (bracketMatch ? bracketMatch[1] : cleaned).replace(/\s+/g, '');
  if (EMAIL_PATTERN.test(candidate)) return candidate;
  if (/^[a-zA-Z0-9._%+-]+$/.test(candidate) && candidate.toLowerCase() !== 'my_gmail_user') {
    const withGmail = `${candidate}@gmail.com`;
    if (EMAIL_PATTERN.test(withGmail)) return withGmail;
  }
  return fallback;
}

function getSupportMailConfig(): { user: string; appPassword: string; to: string } | null {
  const rawPass = stripWrappingQuotes(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!rawPass) return null;

  const user = normalizeMailAddress(process.env.GMAIL_USER || '', SUPPORT_EMAIL);
  const to = normalizeMailAddress(process.env.SUPPORT_EMAIL_TO || '', SUPPORT_EMAIL);

  return {
    user,
    appPassword: rawPass,
    to,
  };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function checkSupportRateLimit(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - SUPPORT_RATE_WINDOW_MS;

  // Opportunistically purge stale buckets when map grows
  if (supportRateBuckets.size > 500) {
    for (const [key, timestamps] of supportRateBuckets.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        supportRateBuckets.delete(key);
      } else {
        supportRateBuckets.set(key, fresh);
      }
    }
  }

  const recent = (supportRateBuckets.get(ip) || []).filter((t) => t > cutoff);
  if (recent.length >= SUPPORT_RATE_MAX) {
    supportRateBuckets.set(ip, recent);
    return false;
  }

  recent.push(now);
  supportRateBuckets.set(ip, recent);
  return true;
}

interface RawJsonBinSubmission {
  id?: unknown;
  category?: unknown;
  country?: unknown;
  balance?: unknown;
  amount?: unknown;
  cardType?: unknown;
  speed?: unknown;
  code?: unknown;
  status?: unknown;
  createdAt?: unknown;
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getJsonBinConfig(): { binId: string; masterKey: string; binUrl: string } | null {
  const binId = stripWrappingQuotes(process.env.JSONBIN_BIN_ID || '');
  const masterKey = stripWrappingQuotes(process.env.JSONBIN_MASTER_KEY || '');

  if (!binId || !masterKey || !BIN_ID_PATTERN.test(binId)) {
    return null;
  }

  return {
    binId,
    masterKey,
    binUrl: `https://api.jsonbin.io/v3/b/${binId}`,
  };
}

function maskSecret(value: unknown, visibleEnd = 4): string {
  if (typeof value !== 'string') return '••••';
  const cleaned = value.trim();
  if (cleaned.length <= visibleEnd) return '••••';
  return `••••-${cleaned.slice(-visibleEnd)}`;
}

function maskAccountDetails(value: string): string {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    if (!local || !domain) return '••••';
    const prefix = local.length > 2 ? local.slice(0, 2) : local.slice(0, 1);
    return `${prefix}•••@${domain}`;
  }
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

function parseAmount(raw: RawJsonBinSubmission): number {
  if (typeof raw.amount === 'number' && Number.isFinite(raw.amount) && raw.amount > 0) {
    return Math.round(raw.amount * 100) / 100;
  }
  if (typeof raw.balance === 'number' && Number.isFinite(raw.balance) && raw.balance > 0) {
    return Math.round(raw.balance * 100) / 100;
  }
  if (typeof raw.balance === 'string') {
    const numeric = Number(raw.balance.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(numeric) && numeric > 0) {
      return Math.round(numeric * 100) / 100;
    }
  }
  return 0;
}

function sanitizeSubmission(raw: RawJsonBinSubmission, index: number): SanitizedSubmission {
  const amount = parseAmount(raw);
  const category =
    typeof raw.category === 'string' && raw.category.trim().length > 0
      ? raw.category.trim().slice(0, 80)
      : 'Gift Card';
  const country =
    typeof raw.country === 'string' && raw.country.trim().length > 0
      ? raw.country.trim().slice(0, 60)
      : 'United States';
  const cardType =
    typeof raw.cardType === 'string' && CARD_TYPES.includes(raw.cardType)
      ? raw.cardType
      : 'Code';
  const speed =
    typeof raw.speed === 'string' && PROCESSING_SPEEDS.includes(raw.speed)
      ? raw.speed
      : 'Standard';
  const status =
    typeof raw.status === 'string' && raw.status.trim().length > 0
      ? raw.status.trim().slice(0, 40)
      : 'Pending Review';
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.trim().length > 0
      ? raw.createdAt.trim().slice(0, 40)
      : null;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim().slice(0, 64)
        : `sub-${index}`,
    category,
    country,
    balance: amount > 0 ? `$${amount.toFixed(2)}` : '$0.00',
    amount,
    cardType,
    speed,
    codeMasked: maskSecret(raw.code, 4),
    status,
    createdAt,
  };
}

class JsonBinUpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function readJsonBinRecord(config: { binUrl: string; masterKey: string }): Promise<Record<string, unknown>> {
  const response = await fetch(`${config.binUrl}/latest`, {
    method: 'GET',
    cache: 'no-store',
    headers: {
      'X-Master-Key': config.masterKey,
    },
  });

  if (!response.ok) {
    throw new JsonBinUpstreamError(response.status, `JSONBin read failed with status ${response.status}`);
  }

  const payload = (await response.json()) as { record?: unknown };
  if (payload && typeof payload.record === 'object' && payload.record !== null && !Array.isArray(payload.record)) {
    return payload.record as Record<string, unknown>;
  }
  return {};
}

async function writeJsonBinRecord(
  config: { binUrl: string; masterKey: string },
  record: Record<string, unknown>
): Promise<void> {
  const response = await fetch(config.binUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Master-Key': config.masterKey,
    },
    body: JSON.stringify(record),
  });

  if (!response.ok) {
    throw new JsonBinUpstreamError(response.status, `JSONBin write failed with status ${response.status}`);
  }
}

function describeUpstreamError(err: unknown, action: 'load' | 'save'): string {
  if (err instanceof JsonBinUpstreamError) {
    if (err.status === 401 || err.status === 403) {
      return `Unable to ${action} submissions: JSONBin rejected credentials (HTTP ${err.status}).`;
    }
    if (err.status === 404) {
      return `Unable to ${action} submissions: JSONBin bin was not found (HTTP 404).`;
    }
    if (err.status === 429) {
      return `JSONBin rate limit reached (HTTP 429). Please wait a moment and try again.`;
    }
    return `Unable to ${action} submissions right now (HTTP ${err.status}).`;
  }
  return action === 'load'
    ? 'Unable to load submissions right now. Please try again shortly.'
    : 'Could not save your submission. Please try again shortly.';
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use('/api', (_req: Request, res: Response, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      jsonbinConfigured: Boolean(getJsonBinConfig()),
      supportEmailConfigured: Boolean(getSupportMailConfig()),
    });
  });

  // Read sanitized gift card submissions from JSONBin
  app.get('/api/submissions', async (_req: Request, res: Response) => {
    const config = getJsonBinConfig();
    if (!config) {
      res.status(200).json({
        configured: false,
        submissions: [],
        message: 'JSONBin credentials are not configured on the server.',
      });
      return;
    }

    try {
      const record = await readJsonBinRecord(config);
      const rawList = Array.isArray(record.submissions) ? (record.submissions as RawJsonBinSubmission[]) : [];
      const sanitized = rawList.map((entry, idx) => sanitizeSubmission(entry, idx)).reverse();
      res.status(200).json({
        configured: true,
        submissions: sanitized,
      });
    } catch (err) {
      res.status(502).json({
        configured: true,
        submissions: [],
        error: describeUpstreamError(err, 'load'),
      });
    }
  });

  // Validate and append a new gift card submission to JSONBin
  app.post('/api/submissions', async (req: Request, res: Response) => {
    const config = getJsonBinConfig();
    if (!config) {
      res.status(503).json({
        configured: false,
        error: 'Storage is not configured yet. Add JSONBIN_BIN_ID and JSONBIN_MASTER_KEY to server secrets to save card submissions.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawCategory = typeof body.category === 'string' ? body.category.trim() : '';
    const rawCountryCode = typeof body.country === 'string' ? body.country.trim() : 'USA';
    const rawAmount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
    const rawCardType = typeof body.cardType === 'string' ? body.cardType.trim() : 'Code';
    const rawCode = typeof body.code === 'string' ? body.code.trim() : '';
    const rawSpeed = typeof body.speed === 'string' ? body.speed.trim() : 'Standard';

    if (!GIFT_CARDS.includes(rawCategory)) {
      res.status(400).json({ error: 'Please select a supported gift card category.' });
      return;
    }

    const countryMatch = CARD_COUNTRIES.find(
      (c) => c.code === rawCountryCode || c.fullName === rawCountryCode
    );
    if (!countryMatch) {
      res.status(400).json({ error: 'Please select a supported country.' });
      return;
    }

    if (!Number.isFinite(rawAmount) || rawAmount < MIN_SELL_AMOUNT || rawAmount > 100000) {
      res.status(400).json({
        error: `Minimum gift card balance to sell is $${MIN_SELL_AMOUNT}.00. Please enter a balance between $${MIN_SELL_AMOUNT} and $100,000.`,
      });
      return;
    }

    if (!CARD_TYPES.includes(rawCardType)) {
      res.status(400).json({ error: 'Please select a valid card type.' });
      return;
    }

    if (!PROCESSING_SPEEDS.includes(rawSpeed)) {
      res.status(400).json({ error: 'Please select a valid processing speed.' });
      return;
    }

    if (!rawCode || rawCode.length > 128) {
      res.status(400).json({ error: 'Please enter a valid gift card code (up to 128 characters).' });
      return;
    }

    const normalizedAmount = Math.round(rawAmount * 100) / 100;
    const newEntry = {
      id: randomUUID(),
      category: `${rawCategory} Gift Card`,
      country: countryMatch.fullName,
      balance: `$${normalizedAmount}`,
      amount: normalizedAmount,
      cardType: rawCardType,
      code: rawCode,
      speed: rawSpeed,
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = await readJsonBinRecord(config);
      const existingList = Array.isArray(existing.submissions) ? existing.submissions : [];
      const updatedSubmissions = [...existingList, newEntry];
      await writeJsonBinRecord(config, {
        ...existing,
        submissions: updatedSubmissions,
      });

      res.status(201).json({
        configured: true,
        submission: sanitizeSubmission(newEntry, updatedSubmissions.length - 1),
      });
    } catch (err) {
      res.status(502).json({
        configured: true,
        error: describeUpstreamError(err, 'save'),
      });
    }
  });

  // Prepare a validated withdrawal request waiting approval (no real funds transferred)
  app.post('/api/withdrawals', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const method = typeof body.method === 'string' ? body.method.trim() : '';
    const amount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
    const rawFields =
      body.fields && typeof body.fields === 'object' && !Array.isArray(body.fields)
        ? (body.fields as Record<string, unknown>)
        : {};

    if (!PAYMENT_METHODS.includes(method)) {
      res.status(400).json({ error: 'Please choose a valid payment method.' });
      return;
    }

    if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL_AMOUNT || amount > 100000) {
      res.status(400).json({
        error: `Minimum withdrawal amount is $${MIN_WITHDRAWAL_AMOUNT}.00.`,
      });
      return;
    }

    const validation = validatePaymentDetails(method, rawFields);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const cleaned = validation.cleaned;
    const primaryIdentifier =
      cleaned.email || cleaned.cashtag || cleaned.customerId || cleaned.accountId || '';
    const secondaryId = cleaned.customerId || cleaned.accountId || '';
    const summaryParts: string[] = [];
    if (cleaned.accountName) summaryParts.push(cleaned.accountName);
    if (primaryIdentifier) summaryParts.push(maskAccountDetails(primaryIdentifier));
    if (secondaryId && secondaryId !== primaryIdentifier) {
      summaryParts.push(`ID ${maskSecret(secondaryId, 3)}`);
    }

    const txId = randomUUID();
    const reference = `WD-${txId.slice(0, 6).toUpperCase()}`;

    res.status(201).json({
      receipt: {
        id: txId,
        reference,
        method,
        amount: Math.round(amount * 100) / 100,
        detailsMasked: summaryParts.join(' · ').slice(0, 150) || 'Account details masked',
        status: 'Waiting Approval',
        createdAt: new Date().toISOString(),
        isDemo: true,
      },
    });
  });

  // Validate and send customer complaint/support message directly to giftvaault@gmail.com
  app.post('/api/support', async (req: Request, res: Response) => {
    const mailConfig = getSupportMailConfig();
    if (!mailConfig) {
      res.status(503).json({
        configured: false,
        error:
          'Direct email sending is not configured yet. Add GMAIL_APP_PASSWORD (and optional GMAIL_USER) in Secrets, or use the Email button below.',
      });
      return;
    }

    const clientIp = getClientIp(req);
    if (!checkSupportRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many support requests sent recently. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawEmail = typeof body.email === 'string' ? body.email.replace(/[\r\n]/g, '').trim() : '';
    const rawTopic = typeof body.topic === 'string' ? body.topic.replace(/[\r\n]/g, '').trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!rawEmail || rawEmail.length > 160 || !EMAIL_PATTERN.test(rawEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const topic = SUPPORT_TOPICS.includes(rawTopic) ? rawTopic : SUPPORT_TOPICS[0];

    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message (up to 2,000 characters).' });
      return;
    }

    const id = randomUUID();
    const reference = `GV-${id.slice(0, 6).toUpperCase()}`;
    const createdAt = new Date().toISOString();
    const subjectLine = `[GiftVault ${topic}] ${reference} from ${rawEmail}`;

    const plainText = [
      `GiftVault Support Request (${reference})`,
      `Topic: ${topic}`,
      `From: ${rawEmail}`,
      `Submitted: ${createdAt}`,
      '',
      'Message:',
      message,
    ].join('\n');

    const safeMessageHtml = escapeHtml(message).replace(/\r?\n/g, '<br />');
    const htmlBody = [
      '<div style="font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', sans-serif; color: #111D38; max-width: 600px; line-height: 1.55;">',
      `  <h2 style="margin: 0 0 12px; color: #5146E5;">GiftVault Support &mdash; ${escapeHtml(topic)}</h2>`,
      `  <p style="margin: 0 0 6px; font-size: 14px;"><strong>Reference:</strong> ${escapeHtml(reference)}</p>`,
      `  <p style="margin: 0 0 6px; font-size: 14px;"><strong>Reply Email:</strong> ${escapeHtml(rawEmail)}</p>`,
      `  <p style="margin: 0 0 16px; font-size: 13px; color: #5C677E;"><strong>Submitted:</strong> ${escapeHtml(createdAt)}</p>`,
      '  <div style="background: #F4F6FB; border: 1px solid #DFE4F0; border-radius: 10px; padding: 14px 16px; font-size: 14px;">',
      `    ${safeMessageHtml}`,
      '  </div>',
      '</div>',
    ].join('\n');

    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: mailConfig.user,
          pass: mailConfig.appPassword,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      await transporter.sendMail({
        from: `"GiftVault Support" <${mailConfig.user}>`,
        to: mailConfig.to,
        replyTo: rawEmail,
        subject: subjectLine,
        text: plainText,
        html: htmlBody,
      });

      res.status(201).json({
        configured: true,
        delivered: true,
        receipt: {
          id,
          reference,
          topic,
          email: rawEmail,
          messagePreview: message.length > 80 ? `${message.slice(0, 80)}…` : message,
          delivered: true,
          createdAt,
        },
      });
    } catch (err) {
      const smtpError = err as { code?: string; responseCode?: number };
      const isAuthFailure =
        smtpError.code === 'EAUTH' || smtpError.responseCode === 534 || smtpError.responseCode === 535;
      res.status(502).json({
        configured: true,
        delivered: false,
        error: isAuthFailure
          ? 'Email authentication failed. Verify that GMAIL_USER and GMAIL_APP_PASSWORD are valid.'
          : 'Could not deliver your email right now. Please try again or reach us directly below.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GiftVault server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
