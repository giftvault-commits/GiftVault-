# GiftVault Security Specification

## 1. Data Invariants
1. Every user account document at `/users/{userId}` can only be read, created, or updated by its authenticated owner (`request.auth.uid == userId`). Cross-user reads and collection listing of `/users` are denied.
2. Newly created `/users/{userId}` documents must start with `availableBalance == 0`, `pendingBalance == 0`, and `welcomeBonusClaimed == false`.
3. The `$15.00` welcome bonus can only be claimed once per user: `transactionId == 'welcome_bonus'`, `amount == 15`, `type == 'bonus'`, `status == 'Completed'`, transitioning `welcomeBonusClaimed` from `false` to `true` and incrementing `availableBalance` by exactly `15` in the same atomic batch.
4. Gift card sale transactions (`type == 'card_sale'`) must be paired atomically with a `pendingBalance` increase of the exact transaction `amount` (`1 <= amount <= 100000`), leaving `availableBalance` unchanged.
5. Withdrawal transactions (`type == 'withdrawal'`) must be paired atomically with an `availableBalance` decrease and equal `pendingBalance` increase (`availableBalance >= 0`), preserving total balance.
6. Transactions are immutable (no `update` or `delete` allowed from clients). Raw gift card codes are never stored in Firestore transaction documents (masked suffixes only).
7. Timestamps (`createdAt`, `updatedAt`) must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Fake Initial Balance**: Creating `/users/u1` with `availableBalance: 5000`.
2. **Pre-Claimed Bonus Tamper**: Creating `/users/u1` with `welcomeBonusClaimed: true` and `availableBalance: 15` (bypassing atomic ledger entry).
3. **Cross-User Read**: User `u2` calling `get` on `/users/u1`.
4. **User Directory Scrape**: Any user calling `list` on `/users`.
5. **Double Welcome Bonus**: User `u1` creating a second bonus doc `/users/u1/transactions/bonus_2` with `amount: 15`.
6. **Inflated Welcome Bonus**: User `u1` updating `availableBalance` from `0` to `1500` during bonus claim.
7. **Shadow Field Injection**: Updating `/users/u1` with `{ isAdmin: true, displayName: "Me", updatedAt: serverTimestamp() }`.
8. **Unbacked Balance Increase**: Updating `/users/u1` `availableBalance` or `pendingBalance` without an atomic matching transaction doc in `writeBatch`.
9. **Negative Withdrawal Overdraft**: Submitting a withdrawal larger than `availableBalance` resulting in negative `availableBalance`.
10. **Owner ID Spoofing**: Creating `/users/u1/transactions/t1` with `ownerId: "u2"`.
11. **Transaction Deletion / Tampering**: Updating or deleting an existing `/users/u1/transactions/welcome_bonus` document.
12. **Client Timestamp Forgery / ID Poisoning**: Creating a transaction with a forged past timestamp or a 200-character/invalid-character document ID.
