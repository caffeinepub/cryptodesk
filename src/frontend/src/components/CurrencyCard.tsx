import type { MarketPrice } from "@/store/brokerStore";
import { TrendingDown, TrendingUp } from "lucide-react";
import { motion } from "motion/react";

type CurrencyCardProps = {
  market: MarketPrice;
  index: number;
  onClick?: () => void;
};

const CURRENCY_COLORS: Record<string, string> = {
  BTC: "oklch(0.82 0.18 75)",
  ETH: "oklch(0.65 0.18 270)",
  SOL: "oklch(0.72 0.20 155)",
  BNB: "oklch(0.82 0.16 85)",
  ADA: "oklch(0.60 0.18 240)",
  XRP: "oklch(0.55 0.12 200)",
};

export function CurrencyCard({ market, index, onClick }: CurrencyCardProps) {
  const isPositive = market.change24h >= 0;
  const color = CURRENCY_COLORS[market.currency] || "oklch(0.82 0.18 75)";
  const formattedPrice =
    market.price >= 1
      ? market.price.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : market.price.toLocaleString("en-US", {
          minimumFractionDigits: 4,
          maximumFractionDigits: 4,
        });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.15 } }}
      data-ocid={`market.item.${index + 1}`}
      onClick={onClick}
      className={`relative overflow-hidden rounded-lg bg-card border border-border p-5 ${onClick ? "cursor-pointer" : ""} group`}
      style={{ boxShadow: `0 4px 24px ${color}10` }}
    >
      {/* Background accent */}
      <div
        className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-10 blur-2xl"
        style={{ background: color, transform: "translate(30%, -30%)" }}
      />

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold shrink-0"
            style={{ background: `${color}20`, color }}
          >
            {market.icon}
          </div>
          <div>
            <div className="font-semibold text-foreground text-sm">
              {market.currency}
            </div>
            <div className="text-muted-foreground text-xs">{market.name}</div>
          </div>
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-md ${
            isPositive ? "bg-gain-muted text-gain" : "bg-loss-muted text-loss"
          }`}
        >
          {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {isPositive ? "+" : ""}
          {market.change24h.toFixed(2)}%
        </div>
      </div>

      {/* Price */}
      <div className="font-mono text-2xl font-semibold text-foreground glow-primary mb-2">
        ${formattedPrice}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-border">
        <div>
          <div className="text-muted-foreground text-xs mb-0.5">24h Volume</div>
          <div className="font-mono text-xs text-foreground">
            {market.volume24h}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground text-xs mb-0.5">Market Cap</div>
          <div className="font-mono text-xs text-foreground">
            {market.marketCap}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
