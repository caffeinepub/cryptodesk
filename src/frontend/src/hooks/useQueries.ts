import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";

// ─── Types ───────────────────────────────────────────────────────────────────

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

export type BackendTransaction = {
  id: bigint;
  status: "completed" | "failed";
  priceAtTime: number;
  user: { toString: () => string };
  assetAmount: number;
  usdValue: number;
  currency?: string;
  timestamp: bigint;
  txType: "buy" | "sell" | "deposit" | "withdraw";
};

export type NormalizedTransaction = {
  id: string;
  type: "buy" | "sell" | "deposit" | "withdraw";
  currency?: string;
  assetAmount: number;
  priceAtTime: number;
  usdValue: number;
  timestamp: Date;
  status: "completed" | "failed";
  userPrincipal?: string;
};

export type AccountInfo = {
  balance: number;
  deposited: number;
  earnings: number;
  isActive: boolean;
};

export type WithdrawalRequest = {
  id: string;
  userPrincipal: string;
  amount: number;
  note: string;
  status: "pending" | "approved" | "rejected";
  timestamp: number;
};

// ─── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_MARKET_PRICES: MarketPrice[] = [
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

const CURRENCY_META: Record<
  string,
  { name: string; icon: string; volume24h: string; marketCap: string }
> = {
  BTC: {
    name: "Bitcoin",
    icon: "₿",
    volume24h: "$38.2B",
    marketCap: "$1.28T",
  },
  ETH: {
    name: "Ethereum",
    icon: "Ξ",
    volume24h: "$18.7B",
    marketCap: "$423B",
  },
  SOL: { name: "Solana", icon: "◎", volume24h: "$4.1B", marketCap: "$67B" },
  BNB: { name: "BNB", icon: "B", volume24h: "$2.3B", marketCap: "$86B" },
  ADA: { name: "Cardano", icon: "₳", volume24h: "$480M", marketCap: "$15.9B" },
  XRP: { name: "Ripple", icon: "✕", volume24h: "$2.8B", marketCap: "$34B" },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizeTimestamp(ts: bigint): Date {
  return new Date(Number(ts / 1_000_000n));
}

function normalizeTransaction(tx: {
  id: bigint;
  status: { completed?: null; failed?: null } | string;
  priceAtTime: number;
  user: { toString: () => string };
  assetAmount: number;
  usdValue: number;
  currency?: string;
  timestamp: bigint;
  txType: { buy?: null; sell?: null; deposit?: null; withdraw?: null } | string;
}): NormalizedTransaction {
  let type: NormalizedTransaction["type"];
  if (typeof tx.txType === "string") {
    type = tx.txType as NormalizedTransaction["type"];
  } else {
    const txTypeObj = tx.txType as {
      buy?: null;
      sell?: null;
      deposit?: null;
      withdraw?: null;
    };
    if ("buy" in txTypeObj) type = "buy";
    else if ("sell" in txTypeObj) type = "sell";
    else if ("deposit" in txTypeObj) type = "deposit";
    else type = "withdraw";
  }

  let status: NormalizedTransaction["status"];
  if (typeof tx.status === "string") {
    status = tx.status as NormalizedTransaction["status"];
  } else {
    const statusObj = tx.status as { completed?: null; failed?: null };
    status = "completed" in statusObj ? "completed" : "failed";
  }

  return {
    id: tx.id.toString(),
    type,
    currency: tx.currency || undefined,
    assetAmount: tx.assetAmount,
    priceAtTime: tx.priceAtTime,
    usdValue: tx.usdValue,
    timestamp: normalizeTimestamp(tx.timestamp),
    status,
    userPrincipal: tx.user?.toString(),
  };
}

// ─── Account / Role Queries ───────────────────────────────────────────────────

export function useAccount() {
  const { actor, isFetching } = useActor();
  return useQuery<AccountInfo>({
    queryKey: ["account"],
    queryFn: async () => {
      if (!actor)
        return { balance: 0, deposited: 0, earnings: 0, isActive: false };
      try {
        return await actor.getAccount();
      } catch {
        return { balance: 0, deposited: 0, earnings: 0, isActive: false };
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function useUserRole() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();
  return useQuery<"admin" | "user" | "guest">({
    queryKey: ["userRole"],
    queryFn: async () => {
      if (!actor || !identity) return "guest";
      try {
        const role = await actor.getCallerUserRole();
        if (typeof role === "string") return role as "admin" | "user" | "guest";
        if ("admin" in (role as object)) return "admin";
        if ("user" in (role as object)) return "user";
        return "guest";
      } catch {
        return "guest";
      }
    },
    enabled: !!actor && !isFetching && !!identity,
    staleTime: 30_000,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor || !identity) return false;
      try {
        return await actor.isCallerAdmin();
      } catch {
        return false;
      }
    },
    enabled: !!actor && !isFetching && !!identity,
    staleTime: 60_000,
  });
}

export function useUserProfile() {
  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();
  return useQuery<{ name: string } | null>({
    queryKey: ["userProfile"],
    queryFn: async () => {
      if (!actor || !identity) return null;
      try {
        return await actor.getCallerUserProfile();
      } catch {
        return null;
      }
    },
    enabled: !!actor && !isFetching && !!identity,
    staleTime: 30_000,
  });
}

// ─── Legacy balance hook (kept for backward compat) ──────────────────────────

export function useUsdBalance() {
  const { actor, isFetching } = useActor();
  return useQuery<number>({
    queryKey: ["usdBalance"],
    queryFn: async () => {
      if (!actor) return 0;
      try {
        return await actor.getBalance();
      } catch {
        return 0;
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function usePortfolio() {
  const { actor, isFetching } = useActor();
  return useQuery<
    Array<{ currency: string; amount: number; currentPrice: number }>
  >({
    queryKey: ["portfolio"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPortfolio();
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function useTransactions() {
  const { actor, isFetching } = useActor();
  return useQuery<NormalizedTransaction[]>({
    queryKey: ["transactions"],
    queryFn: async () => {
      if (!actor) return [];
      const txs = await actor.getAllTransactions();
      return txs.map((tx) =>
        normalizeTransaction(tx as Parameters<typeof normalizeTransaction>[0]),
      );
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function useAllTransactions() {
  const { actor, isFetching } = useActor();
  return useQuery<NormalizedTransaction[]>({
    queryKey: ["allTransactions"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const txs = await actor.getAllTransactions();
        return txs.map((tx) =>
          normalizeTransaction(
            tx as Parameters<typeof normalizeTransaction>[0],
          ),
        );
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function useMarketPrices() {
  const { actor, isFetching } = useActor();
  return useQuery<MarketPrice[]>({
    queryKey: ["marketPrices"],
    queryFn: async () => {
      if (!actor) return DEFAULT_MARKET_PRICES;
      try {
        const prices = await actor.getMarketPrices();
        if (!prices || prices.length === 0) return DEFAULT_MARKET_PRICES;
        return prices.map(([currency, price, change24h]) => {
          const meta = CURRENCY_META[currency] || {
            name: currency,
            icon: currency[0],
            volume24h: "—",
            marketCap: "—",
          };
          return {
            currency,
            name: meta.name,
            symbol: currency,
            price,
            basePrice: price,
            change24h,
            volume24h: meta.volume24h,
            marketCap: meta.marketCap,
            icon: meta.icon,
          };
        });
      } catch {
        return DEFAULT_MARKET_PRICES;
      }
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
    placeholderData: DEFAULT_MARKET_PRICES,
  });
}

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

export function useCreateUserProfileMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("Not connected");
      await actor.createUserProfile(name);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useUpdateUserProfileMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("Not connected");
      await actor.updateUserProfile(name);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useAssignRoleMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      principal,
      role,
    }: { principal: string; role: "admin" | "user" | "guest" }) => {
      if (!actor) throw new Error("Not connected");
      // Import Principal dynamically
      const { Principal } = await import("@icp-sdk/core/principal");
      const p = Principal.fromText(principal);
      // Build the role enum variant
      const roleVariant = { [role]: null } as unknown;
      await actor.assignCallerUserRole(
        p,
        roleVariant as Parameters<typeof actor.assignCallerUserRole>[1],
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userRole"] });
      queryClient.invalidateQueries({ queryKey: ["isAdmin"] });
    },
  });
}

export function useDepositMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (amount: number) => {
      if (!actor) throw new Error("Not connected");
      await actor.deposit(amount);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["usdBalance"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useWithdrawMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (amount: number) => {
      if (!actor) throw new Error("Not connected");
      const success = await actor.withdraw(amount);
      if (!success) throw new Error("Insufficient funds");
      return success;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["usdBalance"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useBuyAssetMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      currency,
      usdAmount,
    }: {
      currency: string;
      usdAmount: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      const success = await actor.buyAsset(currency, usdAmount);
      if (!success) throw new Error("Trade failed. Check your balance.");
      return success;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["usdBalance"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useSellAssetMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      currency,
      assetAmount,
    }: {
      currency: string;
      assetAmount: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      const success = await actor.sellAsset(currency, assetAmount);
      if (!success) throw new Error("Trade failed. Check your holdings.");
      return success;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["usdBalance"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useInitMarketsMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      await actor.initializeMarketPrices();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketPrices"] });
    },
  });
}
