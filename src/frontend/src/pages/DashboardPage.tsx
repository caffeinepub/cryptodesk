import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import {
  useAccount,
  usePortfolio,
  useTransactions,
  useUserProfile,
} from "@/hooks/useQueries";
import { usePriceStore } from "@/store/brokerStore";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  DollarSign,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatDate(date: Date) {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TRANSACTION_COLORS = {
  buy: "bg-blue-500/10 text-blue-400",
  sell: "bg-amber-500/10 text-amber-400",
  deposit: "bg-gain-muted text-gain",
  withdraw: "bg-loss-muted text-loss",
};

const ALLOCATION_COLORS: Record<string, string> = {
  BTC: "oklch(0.82 0.18 75)",
  ETH: "oklch(0.65 0.18 270)",
  SOL: "oklch(0.72 0.20 155)",
  BNB: "oklch(0.82 0.16 85)",
  ADA: "oklch(0.60 0.18 240)",
  XRP: "oklch(0.55 0.12 200)",
};

export function DashboardPage() {
  const { identity } = useInternetIdentity();
  const simulatedPrices = usePriceStore((s) => s.simulatedPrices);

  const { data: account, isLoading: accountLoading } = useAccount();
  const { data: userProfile } = useUserProfile();
  const { data: portfolio = [], isLoading: portfolioLoading } = usePortfolio();
  const { data: transactions = [], isLoading: txLoading } = useTransactions();

  // Derive display name from profile or principal
  const principalStr = identity?.getPrincipal().toString() || "";
  const displayName = userProfile?.name
    ? userProfile.name
    : principalStr
      ? `${principalStr.slice(0, 8)}...`
      : "Investor";

  const balance = account?.balance ?? 0;
  const deposited = account?.deposited ?? 0;
  const earnings = account?.earnings ?? 0;

  // Compute portfolio value using simulated prices
  const portfolioValue = portfolio.reduce((total, asset) => {
    const simPrice = simulatedPrices.find((m) => m.currency === asset.currency);
    const price = simPrice?.price ?? asset.currentPrice;
    return total + price * asset.amount;
  }, 0);

  const recentTx = transactions.slice(0, 5);

  // Portfolio allocation
  const totalPortfolioForAlloc = portfolioValue || 1;
  const allocations = portfolio
    .filter((a) => a.amount > 0)
    .map((asset) => {
      const simPrice = simulatedPrices.find(
        (m) => m.currency === asset.currency,
      );
      const price = simPrice?.price ?? asset.currentPrice;
      const value = price * asset.amount;
      return {
        currency: asset.currency,
        value,
        percent: (value / totalPortfolioForAlloc) * 100,
        color: ALLOCATION_COLORS[asset.currency] || "#888",
      };
    })
    .sort((a, b) => b.value - a.value);

  const isLoading = accountLoading || portfolioLoading || txLoading;

  const stats = [
    {
      label: "Current Balance",
      value: accountLoading ? null : formatUSD(balance),
      icon: DollarSign,
      ocid: "dashboard.balance_card",
      sub: "Available to invest",
      color: "text-primary",
    },
    {
      label: "Total Deposited",
      value: accountLoading ? null : formatUSD(deposited),
      icon: Wallet,
      ocid: "dashboard.deposited_card",
      sub: "Funds you've deposited",
      color: "text-gain",
    },
    {
      label: "Investment Earnings",
      value: accountLoading ? null : formatUSD(earnings),
      icon: TrendingUp,
      ocid: "dashboard.earnings_card",
      sub: "Returns from trading",
      color: earnings >= 0 ? "text-gain" : "text-loss",
    },
    {
      label: "Portfolio Value",
      value: portfolioLoading ? null : formatUSD(portfolioValue),
      icon: BarChart2,
      ocid: "dashboard.portfolio_card",
      sub: "Total crypto holdings",
      color: "text-foreground",
    },
  ];

  return (
    <div className="container py-8 space-y-8">
      {/* Welcome */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">
          Welcome back, {displayName} 👋
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Here's your investment overview for today.
        </p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
            data-ocid={stat.ocid}
            className="stat-card rounded-lg p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="text-muted-foreground text-sm">{stat.label}</div>
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <stat.icon size={14} className="text-primary" />
              </div>
            </div>
            {stat.value === null ? (
              <Skeleton className="h-8 w-32 mb-1" />
            ) : (
              <div className={`font-mono text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </div>
            )}
            <div className="text-muted-foreground text-xs mt-1">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Portfolio Allocation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="lg:col-span-2 bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-foreground">
              Portfolio Allocation
            </h2>
            <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
              <Link to="/portfolio">
                View all <ArrowRight size={12} />
              </Link>
            </Button>
          </div>

          {portfolioLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n}>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-1.5 w-full" />
                </div>
              ))}
            </div>
          ) : allocations.length === 0 ? (
            <div className="text-center py-8">
              <BarChart2
                size={32}
                className="mx-auto text-muted-foreground mb-3 opacity-40"
              />
              <p className="text-muted-foreground text-sm">No holdings yet</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/trade">Start Trading</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {allocations.map((a) => (
                <div key={a.currency}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: a.color }}
                      />
                      <span className="text-sm font-medium text-foreground">
                        {a.currency}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm text-foreground">
                        {formatUSD(a.value)}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground w-12 text-right">
                        {a.percent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <Progress
                    value={a.percent}
                    className="h-1.5"
                    style={
                      { "--progress-color": a.color } as React.CSSProperties
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Recent Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
          className="lg:col-span-3 bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-foreground">
              Recent Transactions
            </h2>
            <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
              <Link to="/transactions">
                View all <ArrowRight size={12} />
              </Link>
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-10 w-full" />
              ))}
            </div>
          ) : recentTx.length === 0 ? (
            <div
              className="text-center py-8"
              data-ocid="dashboard.transactions.empty_state"
            >
              <Activity
                size={32}
                className="mx-auto text-muted-foreground mb-3 opacity-40"
              />
              <p className="text-muted-foreground text-sm">
                No transactions yet
              </p>
              <p className="text-muted-foreground text-xs mt-1">
                Make your first deposit or trade to see activity here
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-xs">
                    Type
                  </TableHead>
                  <TableHead className="text-muted-foreground text-xs">
                    Asset
                  </TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right">
                    USD Value
                  </TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right">
                    Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTx.map((tx, i) => (
                  <TableRow
                    key={tx.id}
                    className="border-border"
                    data-ocid={`dashboard.transactions.row.${i + 1}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {tx.type === "buy" || tx.type === "deposit" ? (
                          <ArrowDownRight size={12} className="text-gain" />
                        ) : (
                          <ArrowUpRight size={12} className="text-loss" />
                        )}
                        <Badge
                          className={`text-xs capitalize ${TRANSACTION_COLORS[tx.type]}`}
                          variant="outline"
                        >
                          {tx.type}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {tx.currency || "USD"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-right">
                      {formatUSD(tx.usdValue)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs text-right">
                      {formatDate(tx.timestamp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.4 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {[
          {
            label: "Deposit Funds",
            to: "/wallet",
            icon: DollarSign,
            primary: true,
            ocid: "dashboard.deposit_button",
          },
          {
            label: "Trade",
            to: "/trade",
            icon: TrendingUp,
            primary: false,
            ocid: "dashboard.trade_button",
          },
          {
            label: "View Portfolio",
            to: "/portfolio",
            icon: BarChart2,
            primary: false,
            ocid: "dashboard.portfolio_button",
          },
        ].map((action) => (
          <Button
            key={action.label}
            asChild
            variant={action.primary ? "default" : "outline"}
            className="gap-2 h-11"
            data-ocid={action.ocid}
          >
            <Link to={action.to}>
              <action.icon size={15} />
              {action.label}
            </Link>
          </Button>
        ))}
      </motion.div>
    </div>
  );
}
