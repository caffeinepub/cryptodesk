import { usePriceStore } from "@/store/brokerStore";
import { TrendingDown, TrendingUp } from "lucide-react";

function TickerItem({
  currency,
  price,
  change24h,
  icon,
}: {
  currency: string;
  price: number;
  change24h: number;
  icon?: string;
}) {
  const isPositive = change24h >= 0;
  const formattedPrice =
    price >= 1
      ? price.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : price.toLocaleString("en-US", {
          minimumFractionDigits: 4,
          maximumFractionDigits: 4,
        });

  return (
    <span className="inline-flex items-center gap-2 px-6 py-1 shrink-0">
      <span className="text-muted-foreground text-xs font-mono">{icon}</span>
      <span className="font-semibold text-sm text-foreground">{currency}</span>
      <span className="font-mono text-sm text-foreground">
        ${formattedPrice}
      </span>
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-mono ${isPositive ? "text-gain" : "text-loss"}`}
      >
        {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
        {isPositive ? "+" : ""}
        {change24h.toFixed(2)}%
      </span>
      <span className="text-border ml-2">•</span>
    </span>
  );
}

export function TickerBar() {
  const simulatedPrices = usePriceStore((s) => s.simulatedPrices);

  return (
    <div className="border-b border-border bg-card/50 backdrop-blur-sm overflow-hidden">
      <div className="flex overflow-hidden">
        <div className="ticker-scroll flex items-center">
          {/* Duplicate for seamless loop */}
          {[...simulatedPrices, ...simulatedPrices].map((m, i) => (
            <TickerItem
              key={`${m.currency}-${i}`}
              currency={m.currency}
              price={m.price}
              change24h={m.change24h}
              icon={m.icon}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
