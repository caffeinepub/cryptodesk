import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { NormalizedTransaction } from "@/hooks/useQueries";
import { useTransactions } from "@/hooks/useQueries";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatDate(date: Date) {
  return new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAsset(value?: number) {
  if (!value) return "—";
  if (value < 0.001) return value.toFixed(8);
  if (value < 1) return value.toFixed(6);
  return value.toFixed(4);
}

const TYPE_STYLES: Record<NormalizedTransaction["type"], string> = {
  buy: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  sell: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  deposit: "bg-gain-muted text-gain border-gain/20",
  withdraw: "bg-loss-muted text-loss border-loss/20",
};

const FILTER_TABS = [
  { value: "all", label: "All" },
  { value: "buy", label: "Buy" },
  { value: "sell", label: "Sell" },
  { value: "deposit", label: "Deposit" },
  { value: "withdraw", label: "Withdraw" },
] as const;

type FilterType = "all" | "buy" | "sell" | "deposit" | "withdraw";

export function TransactionsPage() {
  const { data: transactions = [], isLoading } = useTransactions();
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered =
    filter === "all"
      ? transactions
      : transactions.filter((t) => t.type === filter);

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">
          Transaction History
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Complete record of all your trading activity
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
      >
        {FILTER_TABS.filter((t) => t.value !== "all").map((tab) => {
          const count = transactions.filter((t) => t.type === tab.value).length;
          return (
            <div
              key={tab.value}
              className="bg-card border border-border rounded-lg p-4 text-center"
            >
              {isLoading ? (
                <Skeleton className="h-8 w-12 mx-auto mb-1" />
              ) : (
                <div className="font-mono text-2xl font-bold text-foreground">
                  {count}
                </div>
              )}
              <div className="text-muted-foreground text-xs mt-1 capitalize">
                {tab.label}s
              </div>
            </div>
          );
        })}
      </motion.div>

      {/* Transactions table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        {/* Filter tabs */}
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <Tabs
            value={filter}
            onValueChange={(v) => setFilter(v as FilterType)}
          >
            <TabsList>
              {FILTER_TABS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  data-ocid="transactions.filter.tab"
                  className="text-xs"
                >
                  {tab.label}
                  {tab.value !== "all" && !isLoading && (
                    <span className="ml-1.5 text-muted-foreground">
                      ({transactions.filter((t) => t.type === tab.value).length}
                      )
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {!isLoading && (
            <span className="text-muted-foreground text-sm">
              {filtered.length} transaction{filtered.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3" data-ocid="transactions.loading_state">
            {[1, 2, 3, 4, 5].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            data-ocid={
              transactions.length === 0
                ? "transactions.table.empty_state"
                : undefined
            }
            className="text-center py-16"
          >
            <Clock
              size={40}
              className="mx-auto text-muted-foreground mb-4 opacity-30"
            />
            <p className="text-foreground font-medium mb-2">
              {transactions.length === 0
                ? "No transactions yet"
                : `No ${filter} transactions`}
            </p>
            <p className="text-muted-foreground text-sm mb-6">
              {transactions.length === 0
                ? "Your transaction history will appear here once you start trading."
                : `You haven't made any ${filter} transactions yet.`}
            </p>
            {transactions.length === 0 && (
              <Button asChild size="sm">
                <Link to="/trade">Start Trading</Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table data-ocid="transactions.table">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs text-muted-foreground">
                    Date
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground">
                    Type
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground">
                    Currency
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">
                    Amount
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
                {filtered.map((tx, i) => (
                  <TableRow
                    key={tx.id}
                    className="border-border"
                    data-ocid={`transactions.table.row.${i + 1}`}
                  >
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDate(tx.timestamp)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {tx.type === "buy" || tx.type === "deposit" ? (
                          <ArrowDownRight size={11} className="text-gain" />
                        ) : (
                          <ArrowUpRight size={11} className="text-loss" />
                        )}
                        <Badge
                          variant="outline"
                          className={`text-xs capitalize font-medium ${TYPE_STYLES[tx.type]}`}
                        >
                          {tx.type}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {tx.currency || "USD"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-right">
                      {tx.assetAmount
                        ? `${formatAsset(tx.assetAmount)} ${tx.currency}`
                        : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-right font-medium">
                      {formatUSD(tx.usdValue)}
                    </TableCell>
                    <TableCell className="text-right">
                      {tx.status === "completed" ? (
                        <div className="flex items-center justify-end gap-1 text-gain text-xs">
                          <CheckCircle2 size={12} />
                          <span>Done</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1 text-loss text-xs">
                          <XCircle size={12} />
                          <span>Failed</span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
