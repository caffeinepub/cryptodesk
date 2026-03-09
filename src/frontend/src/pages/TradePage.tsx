import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useBuyAssetMutation,
  usePortfolio,
  useSellAssetMutation,
  useTransactions,
  useUsdBalance,
} from "@/hooks/useQueries";
import { usePriceStore } from "@/store/brokerStore";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

function formatUSD(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatAsset(value: number, decimals = 6) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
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

type TradeStatus = "idle" | "loading" | "success" | "error";

export function TradePage() {
  const simulatedPrices = usePriceStore((s) => s.simulatedPrices);

  const { data: usdBalance = 0, isLoading: balanceLoading } = useUsdBalance();
  const { data: portfolio = [], isLoading: portfolioLoading } = usePortfolio();
  const { data: transactions = [] } = useTransactions();

  const buyMutation = useBuyAssetMutation();
  const sellMutation = useSellAssetMutation();

  const [selectedCurrency, setSelectedCurrency] = useState("BTC");
  const [buyAmount, setBuyAmount] = useState("");
  const [sellAmount, setSellAmount] = useState("");
  const [buyStatus, setBuyStatus] = useState<TradeStatus>("idle");
  const [sellStatus, setSellStatus] = useState<TradeStatus>("idle");
  const [tradeError, setTradeError] = useState("");

  const market = simulatedPrices.find((m) => m.currency === selectedCurrency);
  const portfolioAsset = portfolio.find((a) => a.currency === selectedCurrency);
  const held = portfolioAsset?.amount || 0;
  const isPositive = (market?.change24h || 0) >= 0;

  const formattedPrice = market
    ? market.price >= 1
      ? market.price.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : market.price.toLocaleString("en-US", {
          minimumFractionDigits: 4,
          maximumFractionDigits: 4,
        })
    : "0";

  const buyPreview =
    market && buyAmount ? Number.parseFloat(buyAmount) / market.price : 0;

  const sellPreview =
    market && sellAmount ? Number.parseFloat(sellAmount) * market.price : 0;

  // Filter transactions for current currency
  const currencyTxs = transactions
    .filter((t) => t.currency === selectedCurrency)
    .slice(0, 10);

  const handleBuy = async () => {
    const usdAmt = Number.parseFloat(buyAmount);
    if (!usdAmt || usdAmt <= 0) {
      toast.error("Enter a valid USD amount");
      return;
    }
    if (usdAmt > usdBalance) {
      setBuyStatus("error");
      setTradeError("Insufficient USD balance");
      setTimeout(() => setBuyStatus("idle"), 2500);
      return;
    }
    setBuyStatus("loading");
    try {
      await buyMutation.mutateAsync({
        currency: selectedCurrency,
        usdAmount: usdAmt,
      });
      setBuyStatus("success");
      toast.success(`Bought ${formatAsset(buyPreview)} ${selectedCurrency}`);
      setBuyAmount("");
      setTimeout(() => setBuyStatus("idle"), 2000);
    } catch (err) {
      setBuyStatus("error");
      setTradeError(err instanceof Error ? err.message : "Trade failed.");
      setTimeout(() => setBuyStatus("idle"), 2500);
    }
  };

  const handleSell = async () => {
    const assetAmt = Number.parseFloat(sellAmount);
    if (!assetAmt || assetAmt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (assetAmt > held) {
      setSellStatus("error");
      setTradeError(`Insufficient ${selectedCurrency} balance`);
      setTimeout(() => setSellStatus("idle"), 2500);
      return;
    }
    setSellStatus("loading");
    try {
      await sellMutation.mutateAsync({
        currency: selectedCurrency,
        assetAmount: assetAmt,
      });
      setSellStatus("success");
      toast.success(
        `Sold ${assetAmt} ${selectedCurrency} for ${formatUSD(sellPreview)}`,
      );
      setSellAmount("");
      setTimeout(() => setSellStatus("idle"), 2000);
    } catch (err) {
      setSellStatus("error");
      setTradeError(err instanceof Error ? err.message : "Trade failed.");
      setTimeout(() => setSellStatus("idle"), 2500);
    }
  };

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Trade
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Execute buy and sell orders instantly
          </p>
        </div>
        <div data-ocid="trade.currency_select" className="w-48">
          <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
            <SelectTrigger className="bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {simulatedPrices.map((m) => (
                <SelectItem key={m.currency} value={m.currency}>
                  <span className="flex items-center gap-2">
                    <span>{m.icon}</span>
                    <span>{m.currency}</span>
                    <span className="text-muted-foreground text-xs">
                      — {m.name}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Price Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary">
              {market?.icon}
            </div>
            <div>
              <div className="font-semibold text-foreground text-lg">
                {market?.name}
              </div>
              <div className="text-muted-foreground text-sm">
                {market?.currency}
              </div>
            </div>
          </div>

          <div className="font-mono text-4xl font-bold text-foreground mb-2">
            ${formattedPrice}
          </div>

          <div
            className={`inline-flex items-center gap-1.5 text-sm font-mono px-3 py-1 rounded-full ${
              isPositive ? "bg-gain-muted text-gain" : "bg-loss-muted text-loss"
            }`}
          >
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {isPositive ? "+" : ""}
            {market?.change24h.toFixed(2)}% (24h)
          </div>

          {/* Balance info */}
          <div className="mt-6 pt-5 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">USD Balance</span>
              {balanceLoading ? (
                <Skeleton className="h-4 w-24" />
              ) : (
                <span className="font-mono text-sm text-foreground">
                  {formatUSD(usdBalance)}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">
                {selectedCurrency} Holdings
              </span>
              {portfolioLoading ? (
                <Skeleton className="h-4 w-24" />
              ) : (
                <span className="font-mono text-sm text-foreground">
                  {formatAsset(held)} {selectedCurrency}
                </span>
              )}
            </div>
            {held > 0 && market && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">
                  Holdings Value
                </span>
                <span className="font-mono text-sm text-foreground">
                  {formatUSD(held * market.price)}
                </span>
              </div>
            )}
          </div>

          {/* Market stats */}
          <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-3">
            <div>
              <div className="text-muted-foreground text-xs mb-1">
                24h Volume
              </div>
              <div className="font-mono text-sm text-foreground">
                {market?.volume24h}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs mb-1">
                Market Cap
              </div>
              <div className="font-mono text-sm text-foreground">
                {market?.marketCap}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Trade Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="lg:col-span-3 bg-card border border-border rounded-xl p-6"
        >
          <Tabs defaultValue="buy">
            <TabsList className="grid grid-cols-2 mb-6">
              <TabsTrigger
                value="buy"
                data-ocid="trade.buy_tab"
                className="data-[state=active]:bg-gain-muted data-[state=active]:text-gain"
              >
                Buy {selectedCurrency}
              </TabsTrigger>
              <TabsTrigger
                value="sell"
                data-ocid="trade.sell_tab"
                className="data-[state=active]:bg-loss-muted data-[state=active]:text-loss"
              >
                Sell {selectedCurrency}
              </TabsTrigger>
            </TabsList>

            {/* Buy */}
            <TabsContent value="buy" className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="buy-amount">Amount (USD)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    $
                  </span>
                  <Input
                    id="buy-amount"
                    type="number"
                    placeholder="0.00"
                    value={buyAmount}
                    onChange={(e) => setBuyAmount(e.target.value)}
                    data-ocid="trade.amount_input"
                    className="bg-background pl-7 font-mono"
                    min="0"
                  />
                </div>
              </div>

              {/* Quick amounts */}
              <div className="flex gap-2">
                {[100, 500, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setBuyAmount(amt.toString())}
                    className="flex-1 text-xs py-1.5 rounded-md border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition-colors text-muted-foreground hover:text-primary font-mono"
                  >
                    ${amt}
                  </button>
                ))}
              </div>

              {/* Preview */}
              {buyPreview > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="rounded-lg bg-gain-muted border border-gain/20 p-4"
                >
                  <div className="text-muted-foreground text-xs mb-1">
                    You will receive approximately
                  </div>
                  <div className="font-mono text-xl font-semibold text-gain">
                    {formatAsset(buyPreview, 8)} {selectedCurrency}
                  </div>
                  <div className="text-muted-foreground text-xs mt-1">
                    at ${formattedPrice} / {selectedCurrency}
                  </div>
                </motion.div>
              )}

              <div className="text-muted-foreground text-xs">
                Available:{" "}
                <span className="text-foreground font-mono">
                  {formatUSD(usdBalance)}
                </span>
              </div>

              <TradeStatusFeedback status={buyStatus} error={tradeError} />

              <Button
                onClick={handleBuy}
                disabled={buyStatus === "loading" || !buyAmount}
                data-ocid="trade.confirm_button"
                className="w-full bg-gain hover:bg-gain/90 text-primary-foreground gap-2 h-11 font-semibold"
              >
                {buyStatus === "loading" && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                {buyStatus === "loading"
                  ? "Processing..."
                  : `Buy ${selectedCurrency}`}
              </Button>
            </TabsContent>

            {/* Sell */}
            <TabsContent value="sell" className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="sell-amount">Amount ({selectedCurrency})</Label>
                <div className="relative">
                  <Input
                    id="sell-amount"
                    type="number"
                    placeholder="0.00000000"
                    value={sellAmount}
                    onChange={(e) => setSellAmount(e.target.value)}
                    data-ocid="trade.amount_input"
                    className="bg-background font-mono"
                    min="0"
                  />
                </div>
              </div>

              {/* Sell percentage buttons */}
              {held > 0 && (
                <div className="flex gap-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setSellAmount(((held * pct) / 100).toFixed(8))
                      }
                      className="flex-1 text-xs py-1.5 rounded-md border border-border bg-background hover:border-loss/50 hover:bg-loss/5 transition-colors text-muted-foreground hover:text-loss font-mono"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}

              {/* Preview */}
              {sellPreview > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="rounded-lg bg-loss-muted border border-loss/20 p-4"
                >
                  <div className="text-muted-foreground text-xs mb-1">
                    You will receive approximately
                  </div>
                  <div className="font-mono text-xl font-semibold text-loss">
                    {formatUSD(sellPreview)}
                  </div>
                  <div className="text-muted-foreground text-xs mt-1">
                    at ${formattedPrice} / {selectedCurrency}
                  </div>
                </motion.div>
              )}

              <div className="text-muted-foreground text-xs">
                Holdings:{" "}
                <span className="text-foreground font-mono">
                  {formatAsset(held, 8)} {selectedCurrency}
                </span>
              </div>

              <TradeStatusFeedback status={sellStatus} error={tradeError} />

              <Button
                onClick={handleSell}
                disabled={sellStatus === "loading" || !sellAmount || held === 0}
                data-ocid="trade.confirm_button"
                className="w-full bg-loss hover:bg-loss/90 text-primary-foreground gap-2 h-11 font-semibold"
              >
                {sellStatus === "loading" && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                {sellStatus === "loading"
                  ? "Processing..."
                  : `Sell ${selectedCurrency}`}
              </Button>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      {/* Order History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        <h2 className="font-semibold text-foreground mb-5">
          Order History — {selectedCurrency}
        </h2>

        {currencyTxs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No orders for {selectedCurrency} yet
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">
                  Type
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Amount
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Price
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  USD Value
                </TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">
                  Date
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currencyTxs.map((tx) => (
                <TableRow key={tx.id} className="border-border">
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {tx.type === "buy" ? (
                        <ArrowDownRight size={12} className="text-gain" />
                      ) : (
                        <ArrowUpRight size={12} className="text-loss" />
                      )}
                      <Badge
                        className={`text-xs capitalize ${
                          tx.type === "buy"
                            ? "bg-blue-500/10 text-blue-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                        variant="outline"
                      >
                        {tx.type}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {formatAsset(tx.assetAmount || 0, 8)} {tx.currency}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {tx.priceAtTime
                      ? tx.priceAtTime >= 1
                        ? formatUSD(tx.priceAtTime)
                        : `$${tx.priceAtTime.toFixed(4)}`
                      : "—"}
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
  );
}

function TradeStatusFeedback({
  status,
  error,
}: { status: TradeStatus; error: string }) {
  return (
    <AnimatePresence mode="wait">
      {status === "loading" && (
        <motion.div
          key="loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-ocid="trade.loading_state"
          className="flex items-center gap-2 text-muted-foreground text-sm"
        >
          <Loader2 size={14} className="animate-spin" />
          Processing your order...
        </motion.div>
      )}
      {status === "success" && (
        <motion.div
          key="success"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          data-ocid="trade.success_state"
          className="flex items-center gap-2 text-gain text-sm"
        >
          <CheckCircle2 size={14} />
          Order executed successfully
        </motion.div>
      )}
      {status === "error" && (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          data-ocid="trade.error_state"
          className="flex items-center gap-2 text-loss text-sm"
        >
          <XCircle size={14} />
          {error}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
