import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { GIFT_CARDS, type PageId } from './data/giftCards';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  ensureUserAccountAndBonus,
  WELCOME_BONUS_AMOUNT,
  type UserAccount,
  type WalletTransaction,
} from './lib/walletService';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomePage } from './components/HomePage';
import { SellPage } from './components/SellPage';
import { WalletPage } from './components/WalletPage';
import { HistoryPage } from './components/HistoryPage';
import { SupportPage } from './components/SupportPage';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { Toast, type ToastMessage } from './components/Toast';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>(GIFT_CARDS[0]);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [storageConfigured, setStorageConfigured] = useState<boolean | null>(null);
  const [supportEmailConfigured, setSupportEmailConfigured] = useState<boolean | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signin');

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const bonusCheckUidRef = useRef<string | null>(null);

  const showNotification = useCallback(
    (tone: ToastMessage['tone'], title: string, description?: string) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({ id, tone, title, description });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current && current.id === id ? null : current));
      }, 4500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Check JSONBin server availability once at boot
  useEffect(() => {
    let active = true;
    fetch('/api/health', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { jsonbinConfigured?: boolean; supportEmailConfigured?: boolean }) => {
        if (!active) return;
        if (typeof data.jsonbinConfigured === 'boolean') {
          setStorageConfigured(data.jsonbinConfigured);
        }
        if (typeof data.supportEmailConfigured === 'boolean') {
          setSupportEmailConfigured(data.supportEmailConfigured);
        }
      })
      .catch(() => {
        // Ignore transient health check error
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        bonusCheckUidRef.current = null;
        setAccount(null);
        setTransactions([]);
        setLoadingTransactions(false);
      }
    });
    return unsubscribe;
  }, []);

  // Ensure account starts at $0.00 and credits one-time $15 welcome bonus on login
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !user || !uid) return;
    if (bonusCheckUidRef.current === uid) return;
    bonusCheckUidRef.current = uid;

    ensureUserAccountAndBonus(user)
      .then(({ bonusAwarded }) => {
        if (bonusAwarded) {
          showNotification(
            'success',
            'Welcome bonus credited!',
            `$${WELCOME_BONUS_AMOUNT.toFixed(2)} has been added to your available balance.`
          );
        }
      })
      .catch(() => {
        bonusCheckUidRef.current = null;
      });
  }, [authReady, user, uid, showNotification]);

  // Live sync user account balance from Firestore
  useEffect(() => {
    if (!authReady || !uid) return;
    const userPath = `users/${uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', uid),
      (snapshot) => {
        if (snapshot.exists()) {
          setAccount(snapshot.data() as UserAccount);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Live sync bounded per-user transaction history from Firestore
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingTransactions(true);
    const txPath = `users/${uid}/transactions`;
    const txQuery = query(
      collection(db, txPath),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      txQuery,
      (snapshot) => {
        const items: WalletTransaction[] = snapshot.docs.map((docSnap) => ({
          ...(docSnap.data() as Omit<WalletTransaction, 'id'>),
          id: docSnap.id,
        }));
        items.sort((a, b) => {
          const aMs = a.createdAt && typeof a.createdAt.toMillis === 'function' ? a.createdAt.toMillis() : Date.now();
          const bMs = b.createdAt && typeof b.createdAt.toMillis === 'function' ? b.createdAt.toMillis() : Date.now();
          return bMs - aMs;
        });
        setTransactions(items);
        setLoadingTransactions(false);
      },
      (error) => {
        setLoadingTransactions(false);
        handleFirestoreError(error, OperationType.LIST, txPath);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const handleNavigate = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectCard = useCallback(
    (cardName: string) => {
      setSelectedCategory(cardName);
      handleNavigate('sell');
    },
    [handleNavigate]
  );

  const handleOpenAuth = useCallback((mode: AuthMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showNotification('info', 'Signed out', 'Come back anytime to manage your GiftVault wallet.');
    } catch {
      showNotification('error', 'Sign out failed', 'Please try again.');
    }
  }, [showNotification]);

  const rawAvailableBalance = uid && account ? account.availableBalance : 0;
  const rawPendingBalance = uid && account ? account.pendingBalance : 0;
  const pendingWithdrawalHold = uid
    ? Math.round(
        transactions
          .filter(
            (tx) =>
              tx.type === 'withdrawal' &&
              (tx.status === 'Waiting Approval' || tx.status === 'Pending Payout')
          )
          .reduce((sum, tx) => sum + tx.amount, 0) * 100
      ) / 100
    : 0;
  // Never include unapproved card submissions in wallet balances until review is approved
  const availableBalance = rawAvailableBalance;
  const pendingBalance = Math.min(rawPendingBalance, pendingWithdrawalHold);
  const displayName = account?.displayName || user?.displayName || null;

  return (
    <div className="min-h-screen bg-gv-bg text-gv-text flex flex-col">
      <Header
        activePage={activePage}
        user={user}
        displayName={displayName}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-8 md:pb-10">
        {activePage === 'home' && (
          <HomePage
            availableBalance={availableBalance}
            pendingBalance={pendingBalance}
            isSignedIn={Boolean(uid)}
            displayName={displayName}
            onNavigate={handleNavigate}
            onSelectCard={handleSelectCard}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {activePage === 'sell' && (
          <SellPage
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            storageConfigured={storageConfigured}
            userUid={uid}
            onOpenAuth={handleOpenAuth}
            onSubmissionCreated={() => setStorageConfigured(true)}
            onNotify={showNotification}
          />
        )}

        {activePage === 'wallet' && (
          <WalletPage
            availableBalance={availableBalance}
            pendingBalance={rawPendingBalance}
            displayPendingBalance={pendingBalance}
            userUid={uid}
            transactions={transactions}
            onOpenAuth={handleOpenAuth}
            onNavigate={handleNavigate}
            onWithdrawalCreated={() => undefined}
            onNotify={showNotification}
          />
        )}

        {activePage === 'transactions' && (
          <HistoryPage
            isSignedIn={Boolean(uid)}
            transactions={transactions}
            loading={loadingTransactions}
            onOpenAuth={handleOpenAuth}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'support' && (
          <SupportPage
            supportEmailConfigured={supportEmailConfigured}
            defaultEmail={user?.email ?? ''}
            onConfiguredChange={setSupportEmailConfigured}
            onNotify={showNotification}
          />
        )}
      </main>

      <footer className="border-t border-gv-border bg-white pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-8">
            <div className="sm:col-span-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/logo-mark.png"
                  alt=""
                  width={26}
                  height={26}
                  className="w-[26px] h-[26px] rounded-[7px] object-cover ring-1 ring-[#000D35]/12 shrink-0"
                />
                <span className="font-display text-[17px] font-extrabold tracking-[-0.03em] leading-none">
                  <span className="text-gv-text">Gift</span>
                  <span className="text-gv-primary">Vault</span>
                </span>
              </div>
              <p className="text-[13px] text-gv-muted leading-relaxed max-w-xs">
                Your Cards. Your Value. Your Money. Transparent gift card trading with clear rates
                and dedicated support.
              </p>
            </div>

            <div className="sm:col-span-3">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-gv-text mb-3">
                Platform
              </p>
              <nav aria-label="Footer navigation" className="flex flex-col items-start gap-2 text-[13.5px] text-gv-muted">
                {(
                  [
                    { id: 'home', label: 'Live Rates' },
                    { id: 'sell', label: 'Sell a Card' },
                    { id: 'wallet', label: 'Wallet & Payouts' },
                    { id: 'transactions', label: 'Transaction History' },
                  ] as const
                ).map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleNavigate(link.id)}
                    className="hover:text-gv-primary transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="sm:col-span-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-gv-text mb-3">
                Contact Support
              </p>
              <div className="flex flex-col items-start gap-2 text-[13.5px] text-gv-muted">
                <a
                  href="mailto:giftvaault@gmail.com"
                  className="hover:text-gv-primary transition-colors"
                >
                  giftvaault@gmail.com
                </a>
                <a
                  href="https://wa.me/12523539873"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B7A6E] transition-colors tabular-nums"
                >
                  WhatsApp &amp; Telegram: +1(252)-353-9873
                </a>
                <button
                  type="button"
                  onClick={() => handleNavigate('support')}
                  className="text-gv-primary font-medium hover:underline transition-colors cursor-pointer mt-0.5"
                >
                  Open support form
                </button>
              </div>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-[#EEF0F6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px] text-gv-muted">
            <p>&copy; {new Date().getFullYear()} GiftVault. All rights reserved.</p>
            <p>Minimum card balance: $25.00 USD</p>
          </div>
        </div>
      </footer>

      <BottomNav activePage={activePage} onNavigate={handleNavigate} />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(title, description) => showNotification('success', title, description)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
