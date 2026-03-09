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
import { usePortfolio, useUsdBalance } from "@/hooks/useQueries";
import { usePriceStore } from "@/store/brokerStore";
import { Link } from "@tanstack/react-router";
import { ArrowRight, PieChart, TrendingDown, TrendingUp } from "lucide-react";
import { motion } from "motion/react";

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatAsset(value: number) {
  if (value < 0.001) return value.toFixed(8);
  if (value < 1) return value.toFixed(6);
  if (value < 1000) return value.toFixed(4);
  return value.toFixed(2);
}

const CURRENCY_COLORS: Record<string, string> = {
  BTC: "oklch(0.82 0.18 75)",
  ETH: "oklch(0.65 0.18 270)",
  SOL: "oklch(0.72 0.20 155)",
  BNB: "oklch(0.82 0.16 85)",
  ADA: "oklch(0.60 0.18 240)",
  XRP: "oklch(0.55 0.12 200)",
};

const CURRENCY_ICONS: Record<string, string> = {
  BTC: "₿",
  ETH: "Ξ",
  SOL: "◎",
  BNB: "B",
  ADA: "₳",
  XRP: "✕",
};

const CURRENCY_NAMES: Record<string, string> = {
  BTC: "Bitcoin",
  ETH: "Ethereum",
  SOL: "Solana",
  BNB: "BNB",
  ADA: "Cardano",
  XRP: "Ripple",
};

export function PortfolioPage() {
  const simulatedPrices = usePriceStore((s) => s.simulatedPrices);

  const { data: portfolio = [], isLoading: portfolioLoading } = usePortfolio();
  const { data: usdBalance = 0, isLoading: balanceLoading } = useUsdBalance();

  const holdings = portfolio
    .filter((a) => a.amount > 0)
    .map((asset) => {
      const simPrice = simulatedPrices.find(
        (m) => m.currency === asset.currency,
      );
      const price = simPrice?.price ?? asset.currentPrice;
      const change24h = simPrice?.change24h ?? 0;
      const currentValue = price * asset.amount;
      return {
        currency: asset.currency,
        amount: asset.amount,
        price,
        change24h,
        currentValue,
        icon: CURRENCY_ICONS[asset.currency] || asset.currency[0],
        name: CURRENCY_NAMES[asset.currency] || asset.currency,
      };
    })
    .sort((a, b) => b.currentValue - a.currentValue);

  const totalPortfolioValue = holdings.reduce(
    (sum, h) => sum + h.currentValue,
    0,
  );
  const grandTotal = totalPortfolioValue + usdBalance;

  const isLoading = portfolioLoading || balanceLoading;

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">
          Portfolio
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your complete asset holdings and allocation overview
        </p>
      </motion.div>

      {/* Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {[
          {
            label: "Crypto Holdings",
            value: isLoading ? null : formatUSD(totalPortfolioValue),
            sub: `${holdings.length} asset${holdings.length !== 1 ? "s" : ""}`,
          },
          {
            label: "Cash (USD)",
            value: balanceLoading ? null : formatUSD(usdBalance),
            sub: "Available balance",
          },
          {
            label: "Total Net Worth",
            value: isLoading ? null : formatUSD(grandTotal),
            sub: "Holdings + cash",
          },
        ].map((card) => (
          <div key={card.label} className="stat-card rounded-xl p-5">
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

      {portfolioLoading ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card border border-border rounded-xl p-8"
        >
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        </motion.div>
      ) : holdings.length === 0 ? (
        /* Empty state */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          data-ocid="portfolio.empty_state"
          className="bg-card border border-border rounded-xl p-16 text-center"
        >
          <PieChart
            size={48}
            className="mx-auto text-muted-foreground mb-4 opacity-30"
          />
          <h3 className="font-display text-lg font-semibold text-foreground mb-2">
            Your portfolio is empty
          </h3>
          <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
            Start trading to build your crypto portfolio. You have{" "}
            {formatUSD(usdBalance)} ready to invest.
          </p>
          <Button asChild className="gap-2">
            <Link to="/trade">
              Start Trading <ArrowRight size={14} />
            </Link>
          </Button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Allocation chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 bg-card border border-border rounded-xl p-6"
          >
            <h2 className="font-semibold text-foreground mb-5">Allocation</h2>

            <div className="space-y-4">
              {holdings.map((h) => {
                const pct =
                  totalPortfolioValue > 0
                    ? (h.currentValue / totalPortfolioValue) * 100
                    : 0;
                const color =
                  CURRENCY_COLORS[h.currency] || "oklch(0.82 0.18 75)";
                return (
                  <div key={h.currency}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ background: color }}
                        />
                        <span className="text-sm font-medium text-foreground">
                          {h.currency}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-foreground">
                          {formatUSD(h.currentValue)}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground w-12 text-right">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}

              {/* USD Cash allocation */}
              {usdBalance > 0 && grandTotal > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full shrink-0 bg-muted" />
                      <span className="text-sm font-medium text-muted-foreground">
                        Cash
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm text-muted-foreground">
                        {formatUSD(usdBalance)}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground w-12 text-right">
                        {((usdBalance / grandTotal) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <Progress
                    value={(usdBalance / grandTotal) * 100}
                    className="h-2 opacity-40"
                  />
                </div>
              )}
            </div>
          </motion.div>

          {/* Holdings table */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="lg:col-span-3 bg-card border border-border rounded-xl p-6 overflow-x-auto"
          >
            <h2 className="font-semibold text-foreground mb-5">Holdings</h2>
            <Table data-ocid="portfolio.table">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs text-muted-foreground">
                    Currency
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Holdings
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Price
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Value
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    24h
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Alloc.
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings.map((h, i) => {
                  const isPositive = h.change24h >= 0;
                  const pct =
                    totalPortfolioValue > 0
                      ? (h.currentValue / totalPortfolioValue) * 100
                      : 0;
                  const formattedPrice =
                    h.price >= 1
                      ? formatUSD(h.price)
                      : `$${h.price.toFixed(4)}`;

                  return (
                    <TableRow
                      key={h.currency}
                      className="border-border"
                      data-ocid={`portfolio.table.row.${i + 1}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-sm shrink-0"
                            style={{
                              background: `${CURRENCY_COLORS[h.currency] || "oklch(0.82 0.18 75)"}20`,
                              color:
                                CURRENCY_COLORS[h.currency] ||
                                "oklch(0.82 0.18 75)",
                            }}
                          >
                            {h.icon}
                          </div>
                          <div>
                            <div className="font-medium text-sm text-foreground">
                              {h.currency}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {h.name}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right">
                        {formatAsset(h.amount)}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right">
                        {formattedPrice}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right font-medium">
                        {formatUSD(h.currentValue)}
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
                          {h.change24h.toFixed(2)}%
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-right text-muted-foreground">
                        {pct.toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
              <span className="text-muted-foreground text-sm">
                Total Portfolio Value
              </span>
              <span className="font-mono text-lg font-bold text-foreground">
                {formatUSD(totalPortfolioValue)}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
