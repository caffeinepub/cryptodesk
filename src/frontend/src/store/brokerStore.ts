import { create } from "zustand";

// ─── MarketPrice type (local simulation) ──────────────────────────────────────

export type MarketPrice = {
  currency: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  volume24h: string;
  marketCap: string;
  icon?: string;
  basePrice: number;
};

// ─── Local price simulation store ─────────────────────────────────────────────
// Holds the simulated market prices that fluctuate every 5 seconds.
// The prices are seeded from the backend on mount, then simulated locally.

type PriceState = {
  simulatedPrices: MarketPrice[];
  isSeeded: boolean;
};

type PriceActions = {
  seedPrices: (prices: MarketPrice[]) => void;
  updatePrices: () => void;
};

type PriceStore = PriceState & PriceActions;

const INITIAL_PRICES: MarketPrice[] = [
  {
    currency: "BTC",
    name: "Bitcoin",
    symbol: "BTC",
    price: 65432.1,
    basePrice: 65432.1,
    change24h: 2.34,
    volume24h: "$38.2B",
    marketCap: "$1.28T",
    icon: "₿",
  },
  {
    currency: "ETH",
    name: "Ethereum",
    symbol: "ETH",
    price: 3521.44,
    basePrice: 3521.44,
    change24h: 1.87,
    volume24h: "$18.7B",
    marketCap: "$423B",
    icon: "Ξ",
  },
  {
    currency: "SOL",
    name: "Solana",
    symbol: "SOL",
    price: 152.3,
    basePrice: 152.3,
    change24h: 4.12,
    volume24h: "$4.1B",
    marketCap: "$67B",
    icon: "◎",
  },
  {
    currency: "BNB",
    name: "BNB",
    symbol: "BNB",
    price: 578.9,
    basePrice: 578.9,
    change24h: -0.95,
    volume24h: "$2.3B",
    marketCap: "$86B",
    icon: "B",
  },
  {
    currency: "ADA",
    name: "Cardano",
    symbol: "ADA",
    price: 0.4523,
    basePrice: 0.4523,
    change24h: -1.23,
    volume24h: "$480M",
    marketCap: "$15.9B",
    icon: "₳",
  },
  {
    currency: "XRP",
    name: "Ripple",
    symbol: "XRP",
    price: 0.6012,
    basePrice: 0.6012,
    change24h: 3.45,
    volume24h: "$2.8B",
    marketCap: "$34B",
    icon: "✕",
  },
];

export const usePriceStore = create<PriceStore>((set, get) => ({
  simulatedPrices: INITIAL_PRICES,
  isSeeded: false,

  seedPrices: (prices: MarketPrice[]) => {
    const { isSeeded } = get();
    if (!isSeeded && prices.length > 0) {
      set({ simulatedPrices: prices, isSeeded: true });
    }
  },

  updatePrices: () => {
    set((state) => ({
      simulatedPrices: state.simulatedPrices.map((m) => {
        const fluctuation = (Math.random() - 0.5) * 0.006; // ±0.3%
        const newPrice = m.price * (1 + fluctuation);
        return {
          ...m,
          price: newPrice,
          change24h: m.change24h + fluctuation * 100 * 0.1,
        };
      }),
    }));
  },
}));
