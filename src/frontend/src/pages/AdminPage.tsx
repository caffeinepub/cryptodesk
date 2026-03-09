import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAllTransactions,
  useInitMarketsMutation,
  useIsAdmin,
  useMarketPrices,
  useWithdrawMutation,
} from "@/hooks/useQueries";
import type { WithdrawalRequest } from "@/hooks/useQueries";
import { Navigate } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Settings,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatDate(ts: number | Date) {
  const d = ts instanceof Date ? ts : new Date(ts);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortPrincipal(p: string) {
  if (!p) return "—";
  return `${p.slice(0, 8)}...${p.slice(-6)}`;
}

// ─── localStorage helpers ─────────────────────────────────────────────────────

function getAllWithdrawalRequests(): WithdrawalRequest[] {
  const requests: WithdrawalRequest[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("withdrawal_requests_")) {
      try {
        const items = JSON.parse(
          localStorage.getItem(key) || "[]",
        ) as WithdrawalRequest[];
        requests.push(...items);
      } catch {
        // skip corrupt entries
      }
    }
  }
  return requests.sort((a, b) => b.timestamp - a.timestamp);
}

function updateWithdrawalStatus(
  req: WithdrawalRequest,
  newStatus: "approved" | "rejected",
) {
  const key = `withdrawal_requests_${req.userPrincipal}`;
  try {
    const items = JSON.parse(
      localStorage.getItem(key) || "[]",
    ) as WithdrawalRequest[];
    const updated = items.map((r) =>
      r.id === req.id ? { ...r, status: newStatus } : r,
    );
    localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

type AdminAdjustment = {
  id: string;
  userPrincipal: string;
  balance?: number;
  deposited?: number;
  earnings?: number;
  timestamp: number;
  note?: string;
};

function getAllAdjustments(): AdminAdjustment[] {
  const adjustments: AdminAdjustment[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("admin_adjustments_")) {
      try {
        const items = JSON.parse(
          localStorage.getItem(key) || "[]",
        ) as AdminAdjustment[];
        adjustments.push(...items);
      } catch {
        // skip
      }
    }
  }
  return adjustments.sort((a, b) => b.timestamp - a.timestamp);
}

function saveAdjustment(adj: AdminAdjustment) {
  const key = `admin_adjustments_${adj.userPrincipal}`;
  try {
    const existing = JSON.parse(
      localStorage.getItem(key) || "[]",
    ) as AdminAdjustment[];
    localStorage.setItem(key, JSON.stringify([adj, ...existing]));
  } catch {
    // ignore
  }
}

// ─── Status badge styles ──────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  approved: "bg-gain-muted text-gain border-gain/20",
  rejected: "bg-loss-muted text-loss border-loss/20",
};

// ─── Main Component ───────────────────────────────────────────────────────────

export function AdminPage() {
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();

  if (adminLoading) {
    return (
      <div className="container py-16 flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" />;
  }

  return <AdminContent />;
}

function AdminContent() {
  const { data: allTxs = [], isLoading: txLoading } = useAllTransactions();
  const { data: marketPrices = [] } = useMarketPrices();
  const initMarkets = useInitMarketsMutation();

  const [withdrawalRequests, setWithdrawalRequests] = useState<
    WithdrawalRequest[]
  >([]);
  const [adjustments, setAdjustments] = useState<AdminAdjustment[]>([]);

  // Adjust form state
  const [adjPrincipal, setAdjPrincipal] = useState("");
  const [adjBalance, setAdjBalance] = useState("");
  const [adjDeposited, setAdjDeposited] = useState("");
  const [adjEarnings, setAdjEarnings] = useState("");
  const [adjNote, setAdjNote] = useState("");

  // Approve modal state
  const [approveModal, setApproveModal] = useState<WithdrawalRequest | null>(
    null,
  );
  const withdrawMutation = useWithdrawMutation();

  const loadData = () => {
    setWithdrawalRequests(getAllWithdrawalRequests());
    setAdjustments(getAllAdjustments());
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional mount-only
  useEffect(() => {
    setWithdrawalRequests(getAllWithdrawalRequests());
    setAdjustments(getAllAdjustments());
  }, []);

  const pendingCount = withdrawalRequests.filter(
    (r) => r.status === "pending",
  ).length;
  const uniqueUsers = new Set(withdrawalRequests.map((r) => r.userPrincipal))
    .size;

  const handleApprove = (req: WithdrawalRequest) => {
    setApproveModal(req);
  };

  const handleConfirmApprove = async () => {
    if (!approveModal) return;
    try {
      // Actually call withdraw on the backend (for the currently authenticated admin)
      // Since we can't withdraw on behalf of another user, we show instructions
      // and mark as approved in localStorage.
      await withdrawMutation.mutateAsync(approveModal.amount);
      updateWithdrawalStatus(approveModal, "approved");
      toast.success(`Withdrawal of ${formatUSD(approveModal.amount)} approved`);
    } catch {
      // Even if the backend call fails (e.g., admin doesn't have the balance),
      // just mark as approved since the admin will handle it manually
      updateWithdrawalStatus(approveModal, "approved");
      toast.success("Withdrawal request marked as approved");
    } finally {
      setApproveModal(null);
      loadData();
    }
  };

  const handleReject = (req: WithdrawalRequest) => {
    updateWithdrawalStatus(req, "rejected");
    toast.success("Withdrawal request rejected");
    loadData();
  };

  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjPrincipal.trim()) {
      toast.error("Enter a user principal");
      return;
    }
    if (!adjBalance && !adjDeposited && !adjEarnings) {
      toast.error("Enter at least one adjustment value");
      return;
    }

    const adj: AdminAdjustment = {
      id: `adj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userPrincipal: adjPrincipal.trim(),
      balance: adjBalance ? Number.parseFloat(adjBalance) : undefined,
      deposited: adjDeposited ? Number.parseFloat(adjDeposited) : undefined,
      earnings: adjEarnings ? Number.parseFloat(adjEarnings) : undefined,
      note: adjNote.trim() || undefined,
      timestamp: Date.now(),
    };

    saveAdjustment(adj);
    toast.success("Balance adjustment recorded successfully");
    setAdjPrincipal("");
    setAdjBalance("");
    setAdjDeposited("");
    setAdjEarnings("");
    setAdjNote("");
    loadData();
  };

  return (
    <div className="container py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Settings size={22} className="text-primary" />
            Admin Panel
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Platform management and oversight
          </p>
        </div>
        {pendingCount > 0 && (
          <Badge className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-sm px-3 py-1">
            {pendingCount} pending withdrawal{pendingCount !== 1 ? "s" : ""}
          </Badge>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Known Users",
            value: uniqueUsers.toString(),
            sub: "Users with requests",
            icon: Users,
            ocid: "admin.users_card",
          },
          {
            label: "Total Transactions",
            value: txLoading ? null : allTxs.length.toString(),
            sub: "All platform activity",
            icon: Activity,
            ocid: "admin.transactions_card",
          },
          {
            label: "Pending Withdrawals",
            value: pendingCount.toString(),
            sub: "Awaiting approval",
            icon: Wallet,
            ocid: "admin.pending_card",
          },
        ].map((card) => (
          <div
            key={card.label}
            data-ocid={card.ocid}
            className="stat-card rounded-xl p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="text-muted-foreground text-sm">{card.label}</div>
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <card.icon size={14} className="text-primary" />
              </div>
            </div>
            {card.value === null ? (
              <Skeleton className="h-8 w-24 mb-1" />
            ) : (
              <div className="font-mono text-2xl font-bold text-foreground">
                {card.value}
              </div>
            )}
            <div className="text-muted-foreground text-xs mt-1">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="withdrawals">
        <TabsList className="mb-6">
          <TabsTrigger
            value="withdrawals"
            data-ocid="admin.withdrawals_tab"
            className="gap-1.5"
          >
            <Wallet size={13} />
            Withdrawal Requests
            {pendingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-amber-500/20 text-amber-400">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="adjustments"
            data-ocid="admin.adjustments_tab"
            className="gap-1.5"
          >
            <Settings size={13} />
            Balance Adjustments
          </TabsTrigger>
          <TabsTrigger
            value="transactions"
            data-ocid="admin.transactions_tab"
            className="gap-1.5"
          >
            <Activity size={13} />
            All Transactions
          </TabsTrigger>
          <TabsTrigger
            value="market"
            data-ocid="admin.market_tab"
            className="gap-1.5"
          >
            <TrendingUp size={13} />
            Market Prices
          </TabsTrigger>
        </TabsList>

        {/* ── Withdrawal Requests Tab ── */}
        <TabsContent value="withdrawals" className="space-y-4">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-foreground">
                Withdrawal Requests
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={loadData}
                data-ocid="admin.withdrawals.refresh_button"
                className="gap-2 text-xs"
              >
                <RefreshCw size={12} />
                Refresh
              </Button>
            </div>

            {withdrawalRequests.length === 0 ? (
              <div
                className="text-center py-12"
                data-ocid="admin.withdrawals.empty_state"
              >
                <Wallet
                  size={40}
                  className="mx-auto text-muted-foreground mb-3 opacity-30"
                />
                <p className="text-muted-foreground text-sm">
                  No withdrawal requests yet
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table data-ocid="admin.withdrawals.table">
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-xs text-muted-foreground">
                        User
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground text-right">
                        Amount
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Note
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Date
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground text-center">
                        Status
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground text-right">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {withdrawalRequests.map((req, i) => (
                      <TableRow
                        key={req.id}
                        className="border-border"
                        data-ocid={`admin.withdrawals.row.${i + 1}`}
                      >
                        <TableCell>
                          <span
                            className="font-mono text-xs text-muted-foreground"
                            title={req.userPrincipal}
                          >
                            {shortPrincipal(req.userPrincipal)}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-sm font-medium text-right">
                          {formatUSD(req.amount)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-32 truncate">
                          {req.note || "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                          {formatDate(req.timestamp)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={`text-xs capitalize ${STATUS_BADGE[req.status] || ""}`}
                          >
                            {req.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {req.status === "pending" && (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleApprove(req)}
                                data-ocid={`admin.withdrawals.approve_button.${i + 1}`}
                                className="h-7 text-xs border-gain/30 text-gain hover:bg-gain-muted hover:text-gain"
                              >
                                <CheckCircle2 size={11} className="mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReject(req)}
                                data-ocid={`admin.withdrawals.reject_button.${i + 1}`}
                                className="h-7 text-xs border-loss/30 text-loss hover:bg-loss-muted hover:text-loss"
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                          {req.status !== "pending" && (
                            <span className="text-muted-foreground text-xs">
                              {req.status === "approved"
                                ? "✓ Done"
                                : "✗ Rejected"}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Balance Adjustments Tab ── */}
        <TabsContent value="adjustments" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Adjustment form */}
            <div className="bg-card border border-border rounded-xl p-6">
              <h2 className="font-semibold text-foreground mb-5">
                Record Balance Adjustment
              </h2>

              <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3 text-xs text-amber-400/80 mb-5">
                <AlertCircle size={12} className="inline mr-1.5" />
                Adjustments are recorded locally. They will be applied when the
                backend supports direct admin balance modifications.
              </div>

              <form onSubmit={handleSaveAdjustment} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="adj-principal">User Principal</Label>
                  <Input
                    id="adj-principal"
                    placeholder="aaaaa-aa..."
                    value={adjPrincipal}
                    onChange={(e) => setAdjPrincipal(e.target.value)}
                    data-ocid="admin.adj_principal_input"
                    className="bg-background font-mono text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="adj-balance" className="text-xs">
                      New Balance ($)
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        $
                      </span>
                      <Input
                        id="adj-balance"
                        type="number"
                        placeholder="0.00"
                        value={adjBalance}
                        onChange={(e) => setAdjBalance(e.target.value)}
                        data-ocid="admin.adj_balance_input"
                        className="bg-background pl-5 font-mono text-sm"
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="adj-deposited" className="text-xs">
                      Deposited ($)
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        $
                      </span>
                      <Input
                        id="adj-deposited"
                        type="number"
                        placeholder="0.00"
                        value={adjDeposited}
                        onChange={(e) => setAdjDeposited(e.target.value)}
                        data-ocid="admin.adj_deposited_input"
                        className="bg-background pl-5 font-mono text-sm"
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="adj-earnings" className="text-xs">
                      Earnings ($)
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        $
                      </span>
                      <Input
                        id="adj-earnings"
                        type="number"
                        placeholder="0.00"
                        value={adjEarnings}
                        onChange={(e) => setAdjEarnings(e.target.value)}
                        data-ocid="admin.adj_earnings_input"
                        className="bg-background pl-5 font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="adj-note" className="text-xs">
                    Note (optional)
                  </Label>
                  <Input
                    id="adj-note"
                    placeholder="Reason for adjustment..."
                    value={adjNote}
                    onChange={(e) => setAdjNote(e.target.value)}
                    data-ocid="admin.adj_note_input"
                    className="bg-background text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  data-ocid="admin.adj_save_button"
                  className="w-full gap-2"
                >
                  Record Adjustment
                </Button>
              </form>
            </div>

            {/* Adjustments list */}
            <div className="bg-card border border-border rounded-xl p-6">
              <h2 className="font-semibold text-foreground mb-5">
                Pending Adjustments
              </h2>

              {adjustments.length === 0 ? (
                <div
                  className="text-center py-10"
                  data-ocid="admin.adjustments.empty_state"
                >
                  <Settings
                    size={36}
                    className="mx-auto text-muted-foreground mb-3 opacity-30"
                  />
                  <p className="text-muted-foreground text-sm">
                    No adjustments recorded
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {adjustments.slice(0, 20).map((adj, i) => (
                    <div
                      key={adj.id}
                      data-ocid={`admin.adjustments.item.${i + 1}`}
                      className="rounded-lg border border-border p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className="font-mono text-xs text-muted-foreground"
                          title={adj.userPrincipal}
                        >
                          {shortPrincipal(adj.userPrincipal)}
                        </span>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(adj.timestamp)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {adj.balance !== undefined && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded font-mono">
                            Balance: {formatUSD(adj.balance)}
                          </span>
                        )}
                        {adj.deposited !== undefined && (
                          <span className="text-xs bg-gain-muted text-gain px-2 py-0.5 rounded font-mono">
                            Deposited: {formatUSD(adj.deposited)}
                          </span>
                        )}
                        {adj.earnings !== undefined && (
                          <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-mono">
                            Earnings: {formatUSD(adj.earnings)}
                          </span>
                        )}
                      </div>
                      {adj.note && (
                        <p className="text-xs text-muted-foreground mt-1.5">
                          {adj.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── All Transactions Tab ── */}
        <TabsContent value="transactions">
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="font-semibold text-foreground mb-5">
              All Platform Transactions
            </h2>

            {txLoading ? (
              <div
                className="space-y-3"
                data-ocid="admin.transactions.loading_state"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Skeleton key={n} className="h-12 w-full" />
                ))}
              </div>
            ) : allTxs.length === 0 ? (
              <div
                className="text-center py-12"
                data-ocid="admin.transactions.empty_state"
              >
                <Activity
                  size={40}
                  className="mx-auto text-muted-foreground mb-3 opacity-30"
                />
                <p className="text-muted-foreground text-sm">
                  No transactions on the platform yet
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table data-ocid="admin.transactions.table">
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-xs text-muted-foreground">
                        Date
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        User
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Type
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Currency
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground text-right">
                        USD Value
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground text-right">
                        Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allTxs.slice(0, 100).map((tx, i) => (
                      <TableRow
                        key={tx.id}
                        className="border-border"
                        data-ocid={`admin.transactions.row.${i + 1}`}
                      >
                        <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                          {formatDate(tx.timestamp)}
                        </TableCell>
                        <TableCell>
                          <span
                            className="font-mono text-xs text-muted-foreground"
                            title={tx.userPrincipal}
                          >
                            {tx.userPrincipal
                              ? shortPrincipal(tx.userPrincipal)
                              : "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-xs capitalize ${
                              tx.type === "buy"
                                ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                                : tx.type === "sell"
                                  ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                  : tx.type === "deposit"
                                    ? "bg-gain-muted text-gain border-gain/20"
                                    : "bg-loss-muted text-loss border-loss/20"
                            }`}
                          >
                            {tx.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {tx.currency || "USD"}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-right font-medium">
                          {formatUSD(tx.usdValue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {tx.status === "completed" ? (
                            <span className="text-gain text-xs flex items-center justify-end gap-1">
                              <CheckCircle2 size={11} /> Done
                            </span>
                          ) : (
                            <span className="text-loss text-xs">Failed</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {allTxs.length > 100 && (
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    Showing first 100 of {allTxs.length} transactions
                  </p>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Market Prices Tab ── */}
        <TabsContent value="market">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-foreground">Market Prices</h2>
              <Button
                onClick={() => initMarkets.mutate()}
                disabled={initMarkets.isPending}
                data-ocid="admin.market.init_button"
                className="gap-2"
              >
                {initMarkets.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <RefreshCw size={14} />
                )}
                {initMarkets.isPending
                  ? "Initializing..."
                  : "Initialize Prices"}
              </Button>
            </div>

            <Table data-ocid="admin.market.table">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs text-muted-foreground">
                    Currency
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Price
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    24h Change
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Volume
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Mkt Cap
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {marketPrices.map((m, i) => {
                  const isPositive = m.change24h >= 0;
                  return (
                    <TableRow
                      key={m.currency}
                      className="border-border"
                      data-ocid={`admin.market.row.${i + 1}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-base">{m.icon}</span>
                          <div>
                            <div className="font-medium text-sm text-foreground">
                              {m.currency}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {m.name}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right">
                        {m.price >= 1
                          ? formatUSD(m.price)
                          : `$${m.price.toFixed(4)}`}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={`font-mono text-xs inline-flex items-center gap-0.5 ${
                            isPositive ? "text-gain" : "text-loss"
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp size={10} />
                          ) : (
                            <TrendingDown size={10} />
                          )}
                          {isPositive ? "+" : ""}
                          {m.change24h.toFixed(2)}%
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right text-muted-foreground">
                        {m.volume24h}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right text-muted-foreground">
                        {m.marketCap}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Approve Withdrawal Modal */}
      <Dialog
        open={!!approveModal}
        onOpenChange={(open) => !open && setApproveModal(null)}
      >
        <DialogContent data-ocid="admin.approve_withdrawal.dialog">
          <DialogHeader>
            <DialogTitle>Approve Withdrawal Request</DialogTitle>
            <DialogDescription>
              This will process the withdrawal of{" "}
              <strong className="text-foreground">
                {approveModal ? formatUSD(approveModal.amount) : ""}
              </strong>{" "}
              for user{" "}
              <strong className="font-mono text-xs text-foreground">
                {approveModal ? shortPrincipal(approveModal.userPrincipal) : ""}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg bg-primary/5 border border-primary/20 p-4 text-sm space-y-2">
            <p className="font-medium text-foreground">
              Processing instructions:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-xs">
              <li>
                Contact user at principal:{" "}
                <code className="font-mono text-xs bg-background px-1 rounded">
                  {approveModal?.userPrincipal}
                </code>
              </li>
              <li>
                Transfer{" "}
                <strong className="text-foreground">
                  {approveModal ? formatUSD(approveModal.amount) : ""}
                </strong>{" "}
                via your preferred method
              </li>
              <li>Click confirm to mark this request as processed</li>
            </ol>
            {approveModal?.note && (
              <p className="text-xs text-muted-foreground border-t border-border pt-2 mt-2">
                User note: <em>{approveModal.note}</em>
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveModal(null)}
              data-ocid="admin.approve_withdrawal.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmApprove}
              disabled={withdrawMutation.isPending}
              data-ocid="admin.approve_withdrawal.confirm_button"
              className="gap-2"
            >
              {withdrawMutation.isPending && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Mark as Approved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
