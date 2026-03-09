import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TickerBar } from "@/components/TickerBar";
import { Toaster } from "@/components/ui/sonner";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useMarketPrices } from "@/hooks/useQueries";
import { AdminPage } from "@/pages/AdminPage";
import { AuthPage } from "@/pages/AuthPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { PortfolioPage } from "@/pages/PortfolioPage";
import { TradePage } from "@/pages/TradePage";
import { TransactionsPage } from "@/pages/TransactionsPage";
import { WalletPage } from "@/pages/WalletPage";
import { usePriceStore } from "@/store/brokerStore";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { useEffect } from "react";

// Root layout component
function RootLayout() {
  const { identity } = useInternetIdentity();
  const isLoggedIn = !!identity;

  const updatePrices = usePriceStore((s) => s.updatePrices);
  const seedPrices = usePriceStore((s) => s.seedPrices);

  // Fetch market prices from backend and seed the simulation
  const { data: backendPrices } = useMarketPrices();

  useEffect(() => {
    if (backendPrices && backendPrices.length > 0) {
      seedPrices(backendPrices);
    }
  }, [backendPrices, seedPrices]);

  // Simulate live price updates every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      updatePrices();
    }, 3000);
    return () => clearInterval(interval);
  }, [updatePrices]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {isLoggedIn && <TickerBar />}
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Toaster richColors position="top-right" />
    </div>
  );
}

// Route definitions
const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LandingPage,
});

// /auth is the new primary auth route
const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth",
  component: AuthPage,
});

// Keep /login as alias for backwards compat
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: AuthPage,
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: () => (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  ),
});

const tradeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trade",
  component: () => (
    <ProtectedRoute>
      <TradePage />
    </ProtectedRoute>
  ),
});

const portfolioRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/portfolio",
  component: () => (
    <ProtectedRoute>
      <PortfolioPage />
    </ProtectedRoute>
  ),
});

const transactionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/transactions",
  component: () => (
    <ProtectedRoute>
      <TransactionsPage />
    </ProtectedRoute>
  ),
});

const walletRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wallet",
  component: () => (
    <ProtectedRoute>
      <WalletPage />
    </ProtectedRoute>
  ),
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: () => (
    <ProtectedRoute>
      <AdminPage />
    </ProtectedRoute>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  authRoute,
  loginRoute,
  dashboardRoute,
  tradeRoute,
  portfolioRoute,
  transactionsRoute,
  walletRoute,
  adminRoute,
]);

const router = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
