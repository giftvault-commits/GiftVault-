import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const WELCOME_BONUS_AMOUNT = 15;

export interface UserAccount {
  ownerId: string;
  displayName: string;
  email: string;
  availableBalance: number;
  pendingBalance: number;
  welcomeBonusClaimed: boolean;
  lastTransactionId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WalletTransaction {
  id: string;
  ownerId: string;
  type: 'bonus' | 'card_sale' | 'withdrawal';
  direction: 'credit' | 'debit';
  title: string;
  subtitle: string;
  amount: number;
  status: 'Completed' | 'Pending Review' | 'Pending Payout' | 'Waiting Approval';
  createdAt?: Timestamp | null;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function clampText(value: string, maxLength: number, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback.slice(0, maxLength);
  return trimmed.slice(0, maxLength);
}

function buildSafeTxId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

const inFlightAccountChecks = new Map<string, Promise<{ bonusAwarded: boolean }>>();

export async function ensureUserAccountAndBonus(
  user: User,
  fallbackDisplayName?: string
): Promise<{ bonusAwarded: boolean }> {
  const existingPromise = inFlightAccountChecks.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const work = runEnsureUserAccountAndBonus(user, fallbackDisplayName).finally(() => {
    inFlightAccountChecks.delete(user.uid);
  });
  inFlightAccountChecks.set(user.uid, work);
  return work;
}

async function runEnsureUserAccountAndBonus(
  user: User,
  fallbackDisplayName?: string
): Promise<{ bonusAwarded: boolean }> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let accountData: UserAccount | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      accountData = snap.data() as UserAccount;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!accountData) {
    const derivedName = clampText(
      fallbackDisplayName || user.displayName || user.email?.split('@')[0] || 'GiftVault User',
      80,
      'GiftVault User'
    );
    const derivedEmail = clampText(user.email || 'user@giftvault.app', 160, 'user@giftvault.app');

    try {
      await setDoc(userRef, {
        ownerId: user.uid,
        displayName: derivedName,
        email: derivedEmail,
        availableBalance: 0,
        pendingBalance: 0,
        welcomeBonusClaimed: false,
        lastTransactionId: 'account_created',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      accountData = {
        ownerId: user.uid,
        displayName: derivedName,
        email: derivedEmail,
        availableBalance: 0,
        pendingBalance: 0,
        welcomeBonusClaimed: false,
        lastTransactionId: 'account_created',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  if (
    fallbackDisplayName &&
    fallbackDisplayName.trim().length > 0 &&
    accountData.displayName !== fallbackDisplayName.trim().slice(0, 80)
  ) {
    const cleanName = clampText(fallbackDisplayName, 80, accountData.displayName);
    try {
      await updateDoc(userRef, {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
      accountData = { ...accountData, displayName: cleanName };
    } catch {
      // Non-critical display name sync failure
    }
  }

  if (!accountData.welcomeBonusClaimed) {
    const bonusRef = doc(db, 'users', user.uid, 'transactions', 'welcome_bonus');
    try {
      const batch = writeBatch(db);
      batch.set(bonusRef, {
        ownerId: user.uid,
        type: 'bonus',
        direction: 'credit',
        title: 'Welcome Bonus',
        subtitle: 'One-time signup reward',
        amount: WELCOME_BONUS_AMOUNT,
        status: 'Completed',
        createdAt: serverTimestamp(),
      });
      batch.update(userRef, {
        availableBalance: roundCents(accountData.availableBalance + WELCOME_BONUS_AMOUNT),
        welcomeBonusClaimed: true,
        lastTransactionId: 'welcome_bonus',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return { bonusAwarded: true };
    } catch (error) {
      // Avoid throwing if a concurrent tab already claimed the one-time bonus
      if (error instanceof Error && error.message.toLowerCase().includes('already')) {
        return { bonusAwarded: false };
      }
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }

  return { bonusAwarded: false };
}

export async function recordCardSaleTransaction(
  uid: string,
  details: {
    txId?: string;
    category: string;
    country: string;
    cardType: string;
    speed: string;
    codeMasked: string;
    amount: number;
  }
): Promise<string> {
  const safeAmount = roundCents(details.amount);
  const txId =
    details.txId && /^[a-zA-Z0-9_-]{1,128}$/.test(details.txId)
      ? details.txId
      : buildSafeTxId();
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  try {
    const batch = writeBatch(db);
    batch.set(txRef, {
      ownerId: uid,
      type: 'card_sale',
      direction: 'credit',
      title: clampText(details.category, 100, 'Gift Card Sale'),
      subtitle: clampText(
        `${details.country} · ${details.cardType} · ${details.speed} · ${details.codeMasked}`,
        160,
        'Submitted for review'
      ),
      amount: safeAmount,
      status: 'Pending Review',
      createdAt: serverTimestamp(),
    });
    batch.update(userRef, {
      lastTransactionId: txId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function recordWithdrawalTransaction(
  uid: string,
  currentAvailableBalance: number,
  currentPendingBalance: number,
  details: {
    txId?: string;
    method: string;
    detailsMasked: string;
    amount: number;
  }
): Promise<string> {
  const safeAmount = roundCents(details.amount);
  const txId =
    details.txId && /^[a-zA-Z0-9_-]{1,128}$/.test(details.txId)
      ? details.txId
      : buildSafeTxId();
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  try {
    const batch = writeBatch(db);
    batch.set(txRef, {
      ownerId: uid,
      type: 'withdrawal',
      direction: 'debit',
      title: clampText(`Withdrawal · ${details.method}`, 100, 'Withdrawal Request'),
      subtitle: clampText(details.detailsMasked, 160, 'Account details masked'),
      amount: safeAmount,
      status: 'Waiting Approval',
      createdAt: serverTimestamp(),
    });
    batch.update(userRef, {
      availableBalance: roundCents(Math.max(0, currentAvailableBalance - safeAmount)),
      pendingBalance: roundCents(currentPendingBalance + safeAmount),
      lastTransactionId: txId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is still disabled on Firebase project gen-lang-client-0842877341. Open Authentication → Sign-in method in that project, enable Email/Password, and click Save (or use Continue with Google).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before finishing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    default:
      return error instanceof Error && error.message
        ? error.message.replace(/^Firebase:\s*/i, '')
        : 'Unable to complete authentication. Please try again.';
  }
}
