# CryptoDesk

## Current State
A full broker platform with simulated crypto trading. Users can deposit USD, buy/sell BTC/ETH/SOL/BNB/ADA/XRP, view their portfolio and transaction history. An admin can view all transactions and initialize market prices. Authorization (admin/user/guest roles) is already integrated via the authorization component. The backend tracks per-user USD balances and crypto portfolios independently.

## Requested Changes (Diff)

### Add
- **Pooled deposit model**: All user deposits are tracked individually but the total pool belongs to the owner. A `totalPool` variable tracks total deposited funds.
- **Withdrawal request flow**: Users submit withdrawal requests (amount + message). They do NOT immediately deduct their own balance. The owner approves/processes withdrawals and manually deducts from their balance.
- **Investment earnings tracking**: Each user account has a `deposited` field (total ever deposited) and an `earnings` field (gains from investments, separate from deposit amount).
- **Owner balance adjustment**: Owner (admin) can manually set or adjust any user's balance, deposited amount, and earnings.
- **Admin panel — user management**: Owner sees all registered users, their balances, deposited totals, earnings, and can edit any field. Owner also sees pending withdrawal requests and can approve/reject them.
- **User dashboard**: Shows current balance, total deposited, total earned — clearly separated.
- **Withdrawal request submission by user**: Users request withdrawals; owner fulfills them externally and marks them as approved in-app.

### Modify
- **`deposit` function**: Still adds to user USD balance, but also increments a `deposited` counter for the user and the global `totalPool`.
- **`withdraw` function**: Remove direct self-withdrawal. Replace with `requestWithdrawal(amount, message)` that creates a pending request.
- **User account structure**: Add `deposited`, `earnings`, and `totalBalance` (computed: deposited + earnings) fields tracked per user.
- **Admin dashboard**: Expand from just viewing transactions to full user management with balance editing and withdrawal request management.
- **Navigation**: Add "Admin Panel" nav item visible only to admins; update "Wallet" page to reflect new deposit-only + withdrawal-request flow.

### Remove
- **Self-service `withdraw`**: Users can no longer directly withdraw funds. Replaced by withdrawal request system.
- **`buyAsset` / `sellAsset` direct deduction model**: Keep trading, but investment returns/losses feed into `earnings` field rather than just raw USD balance.

## Implementation Plan
1. **Backend**: 
   - Add `UserAccount` type: `{ balance: Float; deposited: Float; earnings: Float }`.
   - Add `totalPool: Float` stable variable.
   - Add `withdrawalRequests` map: `{ id, user, amount, message, status, timestamp }`.
   - Modify `deposit`: update `userAccounts[caller].balance += amount`, `userAccounts[caller].deposited += amount`, `totalPool += amount`.
   - Replace `withdraw` with `requestWithdrawal(amount, message)`: creates pending withdrawal request, does NOT touch balance.
   - Add admin function `processWithdrawal(requestId, approve)`: if approved, deducts from user balance and totalPool.
   - Add admin function `adjustUserBalance(user, newBalance, newDeposited, newEarnings)`: directly sets user account fields.
   - Add query `getUserAccount()`: returns balance, deposited, earnings for caller.
   - Add admin query `getAllUserAccounts()`: returns all users with their account details.
   - Add admin query `getWithdrawalRequests()`: returns all pending/processed withdrawal requests.
   - Modify `buyAsset`/`sellAsset`: profit/loss updates `earnings` field in addition to `balance`.

2. **Frontend**:
   - **WalletPage**: Show balance, deposited, earnings cards. Deposit form. Withdrawal request form (amount + optional note). List of user's own withdrawal requests with status.
   - **DashboardPage**: Update stats cards to show balance, deposited, earnings separately.
   - **Admin Panel page** (new): Table of all users with balance/deposited/earnings, inline edit controls. Section for pending withdrawal requests with approve/reject buttons.
   - **Navigation**: Show "Admin" link only for admin users.
   - **AuthPage**: No change needed beyond existing login flow.
