import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import {
  useAccount,
  useDepositMutation,
  useTransactions,
} from "@/hooks/useQueries";
import type { WithdrawalRequest } from "@/hooks/useQueries";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Loader2,
  Wallet,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type OpStatus = "idle" | "loading" | "success" | "error";

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

function getWithdrawalKey(principalStr: string) {
  return `withdrawal_requests_${principalStr}`;
}

function loadWithdrawals(principalStr: string): WithdrawalRequest[] {
  try {
    const raw = localStorage.getItem(getWithdrawalKey(principalStr));
    if (!raw) return [];
    return JSON.parse(raw) as WithdrawalRequest[];
  } catch {
    return [];
  }
}

function saveWithdrawals(principalStr: string, requests: WithdrawalRequest[]) {
  localStorage.setItem(
    getWithdrawalKey(principalStr),
    JSON.stringify(requests),
  );
}

const STATUS_BADGE: Record<WithdrawalRequest["status"], string> = {
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  approved: "bg-gain-muted text-gain border-gain/20",
  rejected: "bg-loss-muted text-loss border-loss/20",
};

export function WalletPage() {
  const { identity } = useInternetIdentity();
  const principalStr = identity?.getPrincipal().toString() || "";

  const { data: account, isLoading: accountLoading } = useAccount();
  const { data: transactions = [], isLoading: txLoading } = useTransactions();

  const depositMutation = useDepositMutation();

  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [depositStatus, setDepositStatus] = useState<OpStatus>("idle");
  const [withdrawStatus, setWithdrawStatus] = useState<OpStatus>("idle");
  const [withdrawRequests, setWithdrawRequests] = useState<WithdrawalRequest[]>(
    [],
  );

  const balance = account?.balance ?? 0;
  const deposited = account?.deposited ?? 0;
  const earnings = account?.earnings ?? 0;

  const loadRequests = useCallback(() => {
    if (principalStr) {
      setWithdrawRequests(loadWithdrawals(principalStr));
    }
  }, [principalStr]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const walletTxs = transactions
    .filter((t) => t.type === "deposit" || t.type === "withdraw")
    .slice(0, 15);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseFloat(depositAmount);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (amount > 1_000_000) {
      toast.error("Maximum deposit is $1,000,000");
      return;
    }
    setDepositStatus("loading");
    try {
      await depositMutation.mutateAsync(amount);
      setDepositStatus("success");
      toast.success(`${formatUSD(amount)} deposited successfully`);
      setDepositAmount("");
      setTimeout(() => setDepositStatus("idle"), 3000);
    } catch (err) {
      setDepositStatus("error");
      toast.error(err instanceof Error ? err.message : "Deposit failed");
      setTimeout(() => setDepositStatus("idle"), 3000);
    }
  };

  const handleWithdrawRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseFloat(withdrawAmount);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (amount > balance) {
      toast.error("Amount exceeds your available balance");
      return;
    }
    if (!principalStr) {
      toast.error("Not authenticated");
      return;
    }

    setWithdrawStatus("loading");

    const newRequest: WithdrawalRequest = {
      id: `wr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userPrincipal: principalStr,
      amount,
      note: withdrawNote.trim(),
      status: "pending",
      timestamp: Date.now(),
    };

    const existing = loadWithdrawals(principalStr);
    const updated = [newRequest, ...existing];
    saveWithdrawals(principalStr, updated);
    setWithdrawRequests(updated);

    setWithdrawStatus("success");
    toast.success(
      "Withdrawal request submitted. The admin will process it shortly.",
    );
    setWithdrawAmount("");
    setWithdrawNote("");
    setTimeout(() => setWithdrawStatus("idle"), 3000);
  };

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">
          Wallet
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage your account — deposit funds and request withdrawals
        </p>
      </motion.div>

      {/* Account Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {[
          {
            label: "Current Balance",
            value: accountLoading ? null : formatUSD(balance),
            sub: "Available to invest",
            ocid: "wallet.balance_card",
          },
          {
            label: "Total Deposited",
            value: accountLoading ? null : formatUSD(deposited),
            sub: "Lifetime deposits",
            ocid: "wallet.deposited_card",
          },
          {
            label: "Investment Earnings",
            value: accountLoading ? null : formatUSD(earnings),
            sub: "Returns from trading",
            ocid: "wallet.earnings_card",
          },
        ].map((card) => (
          <div
            key={card.label}
            data-ocid={card.ocid}
            className="stat-card rounded-xl p-5"
          >
            <div className="text-muted-foreground text-sm mb-2">
              {card.label}
            </div>
            {card.value === null ? (
              <Skeleton className="h-8 w-32 mb-1" />
            ) : (
              <div className="font-mono text-2xl font-bold text-foreground">
                {card.value}
              </div>
            )}
            <div className="text-muted-foreground text-xs mt-1">{card.sub}</div>
          </div>
        ))}
      </motion.div>

      {/* Deposit / Withdraw forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Deposit */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-lg bg-gain-muted flex items-center justify-center">
              <ArrowDownLeft size={14} className="text-gain" />
            </div>
            <h2 className="font-semibold text-foreground">Deposit Funds</h2>
          </div>

          <form onSubmit={handleDeposit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deposit-amount">Amount (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  $
                </span>
                <Input
                  id="deposit-amount"
                  type="number"
                  placeholder="0.00"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  data-ocid="wallet.deposit_input"
                  className="bg-background pl-7 font-mono"
                  min="1"
                  max="1000000"
                />
              </div>
            </div>

            {/* Quick amounts */}
            <div className="flex gap-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setDepositAmount(amt.toString())}
                  className="flex-1 text-xs py-1.5 rounded-md border border-border bg-background hover:border-gain/50 hover:bg-gain-muted transition-colors text-muted-foreground hover:text-gain font-mono"
                >
                  ${amt}
                </button>
              ))}
            </div>

            {/* Status */}
            <AnimatePresence mode="wait">
              {depositStatus === "success" && (
                <motion.div
                  key="deposit-success"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  data-ocid="wallet.deposit.success_state"
                  className="flex items-center gap-2 text-gain text-sm"
                >
                  <CheckCircle2 size={14} />
                  Deposit successful!
                </motion.div>
              )}
              {depositStatus === "error" && (
                <motion.div
                  key="deposit-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  data-ocid="wallet.deposit.error_state"
                  className="flex items-center gap-2 text-loss text-sm"
                >
                  <XCircle size={14} />
                  Deposit failed. Please try again.
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              type="submit"
              data-ocid="wallet.deposit_button"
              disabled={depositStatus === "loading" || !depositAmount}
              className="w-full gap-2 bg-gain hover:bg-gain/90 text-primary-foreground"
            >
              {depositStatus === "loading" && (
                <Loader2 size={14} className="animate-spin" />
              )}
              {depositStatus === "loading" ? "Processing..." : "Deposit Funds"}
            </Button>
          </form>
        </motion.div>

        {/* Withdrawal Request */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-lg bg-loss-muted flex items-center justify-center">
              <ArrowUpRight size={14} className="text-loss" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">
                Request Withdrawal
              </h2>
              <p className="text-xs text-muted-foreground">
                Processed by admin
              </p>
            </div>
          </div>

          <form onSubmit={handleWithdrawRequest} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="withdraw-amount">Amount (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  $
                </span>
                <Input
                  id="withdraw-amount"
                  type="number"
                  placeholder="0.00"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  data-ocid="wallet.withdraw_input"
                  className="bg-background pl-7 font-mono"
                  min="1"
                  max={balance}
                />
              </div>
            </div>

            {/* Quick withdraw amounts */}
            <div className="flex gap-2">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() =>
                    setWithdrawAmount(((balance * pct) / 100).toFixed(2))
                  }
                  className="flex-1 text-xs py-1.5 rounded-md border border-border bg-background hover:border-loss/50 hover:bg-loss-muted transition-colors text-muted-foreground hover:text-loss font-mono"
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="withdraw-note">Note (optional)</Label>
              <Textarea
                id="withdraw-note"
                placeholder="Reason for withdrawal or payment instructions..."
                value={withdrawNote}
                onChange={(e) => setWithdrawNote(e.target.value)}
                data-ocid="wallet.withdraw_note_textarea"
                className="bg-background text-sm resize-none h-20"
              />
            </div>

            <div className="text-muted-foreground text-xs">
              Available:{" "}
              <span className="text-foreground font-mono">
                {formatUSD(balance)}
              </span>
            </div>

            <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3 text-xs text-amber-400/80">
              <Clock size={12} className="inline mr-1.5" />
              Withdrawals are processed manually by the platform admin. You'll
              be notified once approved.
            </div>

            {/* Status */}
            <AnimatePresence mode="wait">
              {withdrawStatus === "success" && (
                <motion.div
                  key="withdraw-success"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  data-ocid="wallet.withdraw.success_state"
                  className="flex items-center gap-2 text-gain text-sm"
                >
                  <CheckCircle2 size={14} />
                  Withdrawal request submitted!
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              type="submit"
              data-ocid="wallet.withdraw_button"
              disabled={
                withdrawStatus === "loading" || !withdrawAmount || balance <= 0
              }
              className="w-full gap-2 bg-loss hover:bg-loss/90 text-primary-foreground"
            >
              {withdrawStatus === "loading" && (
                <Loader2 size={14} className="animate-spin" />
              )}
              {withdrawStatus === "loading"
                ? "Submitting..."
                : "Request Withdrawal"}
            </Button>
          </form>
        </motion.div>
      </div>

      {/* My Withdrawal Requests */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        <h2 className="font-semibold text-foreground mb-5">
          My Withdrawal Requests
        </h2>

        {withdrawRequests.length === 0 ? (
          <div
            className="text-center py-10"
            data-ocid="wallet.withdrawals.empty_state"
          >
            <Clock
              size={36}
              className="mx-auto text-muted-foreground mb-3 opacity-30"
            />
            <p className="text-muted-foreground text-sm">
              No withdrawal requests yet
            </p>
          </div>
        ) : (
          <Table data-ocid="wallet.withdrawals.table">
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">
                  Date
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Amount
                </TableHead>
                <TableHead className="text-xs text-muted-foreground">
                  Note
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withdrawRequests.map((req, i) => (
                <TableRow
                  key={req.id}
                  className="border-border"
                  data-ocid={`wallet.withdrawals.row.${i + 1}`}
                >
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {formatDate(req.timestamp)}
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium text-right">
                    {formatUSD(req.amount)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-40 truncate">
                    {req.note || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge
                      variant="outline"
                      className={`text-xs capitalize ${STATUS_BADGE[req.status]}`}
                    >
                      {req.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </motion.div>

      {/* Wallet Transaction History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        <h2 className="font-semibold text-foreground mb-5">Wallet Activity</h2>

        {txLoading ? (
          <div className="space-y-3" data-ocid="wallet.activity.loading_state">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        ) : walletTxs.length === 0 ? (
          <div
            className="text-center py-10"
            data-ocid="wallet.activity.empty_state"
          >
            <Wallet
              size={36}
              className="mx-auto text-muted-foreground mb-3 opacity-30"
            />
            <p className="text-muted-foreground text-sm">
              No wallet activity yet
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">
                  Date
                </TableHead>
                <TableHead className="text-xs text-muted-foreground">
                  Type
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Amount
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {walletTxs.map((tx, i) => (
                <TableRow
                  key={tx.id}
                  className="border-border"
                  data-ocid={`wallet.activity.row.${i + 1}`}
                >
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {new Date(tx.timestamp).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {tx.type === "deposit" ? (
                        <ArrowDownLeft size={12} className="text-gain" />
                      ) : (
                        <ArrowUpRight size={12} className="text-loss" />
                      )}
                      <Badge
                        variant="outline"
                        className={`text-xs capitalize ${
                          tx.type === "deposit"
                            ? "bg-gain-muted text-gain border-gain/20"
                            : "bg-loss-muted text-loss border-loss/20"
                        }`}
                      >
                        {tx.type}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium text-right">
                    {tx.type === "deposit" ? "+" : "-"}
                    {formatUSD(tx.usdValue)}
                  </TableCell>
                  <TableCell className="text-right">
                    {tx.status === "completed" ? (
                      <div className="flex items-center justify-end gap-1 text-gain text-xs">
                        <CheckCircle2 size={11} />
                        <span>Done</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1 text-loss text-xs">
                        <XCircle size={11} />
                        <span>Failed</span>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </motion.div>
    </div>
  );
}
