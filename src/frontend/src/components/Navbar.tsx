import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useIsAdmin, useUserProfile } from "@/hooks/useQueries";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ChevronDown,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Settings,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    ocid: "nav.dashboard_link",
  },
  { label: "Trade", path: "/trade", icon: TrendingUp, ocid: "nav.trade_link" },
  {
    label: "Portfolio",
    path: "/portfolio",
    icon: PieChart,
    ocid: "nav.portfolio_link",
  },
  {
    label: "Transactions",
    path: "/transactions",
    icon: Clock,
    ocid: "nav.transactions_link",
  },
  { label: "Wallet", path: "/wallet", icon: Wallet, ocid: "nav.wallet_link" },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 group">
      <div className="relative w-8 h-8">
        <img
          src="/assets/generated/cryptodesk-logo-transparent.dim_400x400.png"
          alt="CryptoDesk"
          className="w-8 h-8 object-contain"
        />
      </div>
      <span className="font-display font-bold text-lg text-foreground tracking-tight">
        Crypto<span className="text-primary">Desk</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const { identity, clear } = useInternetIdentity();
  const isLoggedIn = !!identity;
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: isAdmin } = useIsAdmin();
  const { data: userProfile } = useUserProfile();

  // Derive a display name from profile or principal
  const principalStr = identity?.getPrincipal().toString() || "";
  const displayName = userProfile?.name
    ? userProfile.name
    : principalStr
      ? `${principalStr.slice(0, 5)}...${principalStr.slice(-4)}`
      : "User";
  const avatarInitials = userProfile?.name
    ? userProfile.name.slice(0, 2).toUpperCase()
    : principalStr.slice(0, 2).toUpperCase() || "CD";

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    clear();
  };

  if (!isLoggedIn) {
    return (
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <Logo />
          <Button asChild size="sm" data-ocid="nav.signin_button">
            <Link to="/auth">Sign In</Link>
          </Button>
        </div>
      </header>
    );
  }

  const allNavItems = isAdmin
    ? [
        ...NAV_ITEMS,
        {
          label: "Admin Panel",
          path: "/admin",
          icon: Settings,
          ocid: "nav.admin_link",
        },
      ]
    : NAV_ITEMS;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="container flex items-center justify-between h-14">
        <div className="flex items-center gap-8">
          <Logo />

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {allNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                data-ocid={item.ocid}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                } ${item.path === "/admin" ? "border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10" : ""}`}
              >
                <item.icon size={14} />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-ocid="nav.user_menu"
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent transition-colors outline-none"
              >
                <Avatar className="w-7 h-7">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                    {avatarInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden sm:flex flex-col items-start">
                  <span className="text-xs font-medium text-foreground max-w-28 truncate">
                    {displayName}
                  </span>
                  {isAdmin && (
                    <span className="text-[10px] text-primary font-medium">
                      Admin
                    </span>
                  )}
                </div>
                <ChevronDown size={12} className="text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <div className="px-2 py-1.5">
                <p className="text-xs font-medium text-muted-foreground mb-0.5">
                  Principal ID
                </p>
                <p className="text-xs text-foreground font-mono break-all leading-relaxed">
                  {principalStr}
                </p>
                {isAdmin && (
                  <p className="text-xs text-primary mt-1 font-medium">
                    ★ Platform Administrator
                  </p>
                )}
              </div>
              <DropdownMenuSeparator />
              {isAdmin && (
                <>
                  <DropdownMenuItem asChild>
                    <Link
                      to="/admin"
                      data-ocid="nav.admin_dropdown_link"
                      className="gap-2 cursor-pointer"
                    >
                      <Settings size={14} />
                      Admin Panel
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem
                onClick={handleLogout}
                data-ocid="nav.logout_button"
                className="gap-2 text-destructive focus:text-destructive"
              >
                <LogOut size={14} />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu size={18} />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64 bg-card">
              <div className="flex flex-col gap-1 mt-6">
                {allNavItems.map((item) => (
                  <SheetClose asChild key={item.path}>
                    <Link
                      to={item.path}
                      data-ocid={item.ocid}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive(item.path)
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      }`}
                    >
                      <item.icon size={16} />
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
                <div className="border-t border-border my-2" />
                <button
                  type="button"
                  onClick={() => {
                    handleLogout();
                    setMobileOpen(false);
                  }}
                  data-ocid="nav.logout_button"
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
