export type PaymentMethodId = 'Cash App' | 'PayPal' | 'Payoneer' | 'Swipe';

export interface PaymentFieldConfig {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'email' | 'tel';
  required: boolean;
  maxLength: number;
  helper?: string;
}

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  summary: string;
  processingNote: string;
  fields: readonly PaymentFieldConfig[];
}

export const PAYMENT_METHOD_CONFIGS: readonly PaymentMethodConfig[] = [
  {
    id: 'Cash App',
    label: 'Cash App',
    summary: 'Instant tag transfer once approved',
    processingNote: 'Double-check your $Cashtag spelling before submitting.',
    fields: [
      {
        key: 'cashtag',
        label: 'Cash App $Cashtag',
        placeholder: '$yourcashtag',
        type: 'text',
        required: true,
        maxLength: 32,
      },
      {
        key: 'accountName',
        label: 'Full Name on Account',
        placeholder: 'Enter account holder name',
        type: 'text',
        required: true,
        maxLength: 80,
      },
      {
        key: 'contact',
        label: 'Email or Phone (Optional)',
        placeholder: 'Used only for verification if needed',
        type: 'text',
        required: false,
        maxLength: 120,
      },
    ],
  },
  {
    id: 'PayPal',
    label: 'PayPal',
    summary: 'Direct payout to your PayPal email',
    processingNote: 'Enter the verified email linked to your PayPal account.',
    fields: [
      {
        key: 'email',
        label: 'PayPal Email Address',
        placeholder: 'you@example.com',
        type: 'email',
        required: true,
        maxLength: 160,
      },
      {
        key: 'accountName',
        label: 'Full Name on PayPal Account',
        placeholder: 'Enter account holder name',
        type: 'text',
        required: true,
        maxLength: 80,
      },
    ],
  },
  {
    id: 'Payoneer',
    label: 'Payoneer',
    summary: 'Payout to your Payoneer balance',
    processingNote: 'Match your Payoneer email and Customer ID exactly.',
    fields: [
      {
        key: 'email',
        label: 'Payoneer Email Address',
        placeholder: 'you@example.com',
        type: 'email',
        required: true,
        maxLength: 160,
      },
      {
        key: 'accountName',
        label: 'Account Holder Full Name',
        placeholder: 'Enter full legal name',
        type: 'text',
        required: true,
        maxLength: 80,
      },
      {
        key: 'customerId',
        label: 'Payoneer Customer ID',
        placeholder: 'e.g. 12345678',
        type: 'text',
        required: true,
        maxLength: 32,
      },
    ],
  },
  {
    id: 'Swipe',
    label: 'Swipe',
    summary: 'Payout to your Swipe account',
    processingNote: 'Provide your registered Swipe email and account ID.',
    fields: [
      {
        key: 'email',
        label: 'Swipe Account Email',
        placeholder: 'you@example.com',
        type: 'email',
        required: true,
        maxLength: 160,
      },
      {
        key: 'accountName',
        label: 'Full Name on Account',
        placeholder: 'Enter account holder name',
        type: 'text',
        required: true,
        maxLength: 80,
      },
      {
        key: 'accountId',
        label: 'Swipe Account ID / Tag',
        placeholder: 'Enter Swipe ID or handle',
        type: 'text',
        required: true,
        maxLength: 40,
      },
    ],
  },
] as const;

export const PAYMENT_METHOD_MAP: Record<string, PaymentMethodConfig> = Object.fromEntries(
  PAYMENT_METHOD_CONFIGS.map((config) => [config.id, config])
);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CASHTAG_REGEX = /^\$?[a-zA-Z0-9_.-]{2,30}$/;
const ALPHANUM_ID_REGEX = /^[a-zA-Z0-9_.-]{3,40}$/;

export function validatePaymentDetails(
  methodId: string,
  rawDetails: Record<string, unknown>
): { valid: true; cleaned: Record<string, string> } | { valid: false; error: string } {
  const config = PAYMENT_METHOD_MAP[methodId];
  if (!config) {
    return { valid: false, error: 'Please select a supported payment method.' };
  }

  const cleaned: Record<string, string> = {};

  for (const field of config.fields) {
    const rawValue = typeof rawDetails[field.key] === 'string' ? (rawDetails[field.key] as string).trim() : '';

    if (field.required && !rawValue) {
      return { valid: false, error: `Please enter your ${field.label}.` };
    }

    if (!rawValue) {
      continue;
    }

    if (rawValue.length > field.maxLength) {
      return {
        valid: false,
        error: `${field.label} must be ${field.maxLength} characters or fewer.`,
      };
    }

    if (field.type === 'email' && !EMAIL_REGEX.test(rawValue)) {
      return { valid: false, error: `Please enter a valid ${field.label}.` };
    }

    if (field.key === 'cashtag' && !CASHTAG_REGEX.test(rawValue)) {
      return { valid: false, error: 'Please enter a valid Cash App $Cashtag.' };
    }

    if ((field.key === 'customerId' || field.key === 'accountId') && !ALPHANUM_ID_REGEX.test(rawValue)) {
      return { valid: false, error: `Please enter a valid ${field.label}.` };
    }

    if (field.key === 'accountName' && rawValue.length < 2) {
      return { valid: false, error: `Please enter your ${field.label}.` };
    }

    cleaned[field.key] =
      field.key === 'cashtag' && !rawValue.startsWith('$') ? `$${rawValue}` : rawValue;
  }

  return { valid: true, cleaned };
}
