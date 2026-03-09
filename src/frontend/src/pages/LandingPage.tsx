import { CurrencyCard } from "@/components/CurrencyCard";
import { Button } from "@/components/ui/button";
import { usePriceStore } from "@/store/brokerStore";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  DollarSign,
  Shield,
  TrendingUp,
} from "lucide-react";
import { motion } from "motion/react";

const FEATURES = [
  {
    icon: Shield,
    title: "Professionally Managed",
    description:
      "Your funds are overseen by a dedicated platform administrator who manages deposits, withdrawals, and investment activities on your behalf.",
  },
  {
    icon: TrendingUp,
    title: "Investment Returns",
    description:
      "Watch your earnings grow through expert crypto trading. Track your balance, deposited amount, and returns in real time.",
  },
  {
    icon: DollarSign,
    title: "Transparent Accounting",
    description:
      "Full visibility into your account: see every deposit, trade, and withdrawal. Your balance, deposits, and earnings are always clear.",
  },
];

export function LandingPage() {
  const simulatedPrices = usePriceStore((s) => s.simulatedPrices);

  const scrollToMarkets = () => {
    document.getElementById("markets")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative grid-bg min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Radial gradient overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 0%, oklch(0.82 0.18 75 / 0.08), transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, oklch(var(--background)), transparent)",
          }}
        />

        <div className="container relative z-10 text-center py-24">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm mb-8"
          >
            <Shield size={14} />
            <span>Trusted Investment Platform</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-5xl md:text-7xl font-bold tracking-tight text-foreground mb-6 leading-[1.05]"
          >
            CryptoDesk
            <br />
            <span className="text-primary glow-primary">
              Your Trusted Investment Platform
            </span>
          </motion.h1>

          {/* Sub-headline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Secure, transparent, and professionally managed crypto investment.
            Deposit funds, track your earnings, and let us grow your portfolio.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button
              asChild
              size="lg"
              data-ocid="landing.hero.primary_button"
              className="font-semibold px-8 gap-2 animate-pulse-glow"
            >
              <Link to="/auth">
                Get Started
                <ArrowRight size={16} />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              data-ocid="landing.hero.secondary_button"
              onClick={scrollToMarkets}
              className="px-8 gap-2"
            >
              View Markets
              <ChevronDown size={16} />
            </Button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex items-center justify-center gap-10 mt-16 text-center"
          >
            {[
              { value: "6", label: "Currencies" },
              { value: "Live", label: "Price Updates" },
              { value: "100%", label: "Transparent" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="font-mono text-2xl font-bold text-primary">
                  {stat.value}
                </div>
                <div className="text-muted-foreground text-xs mt-1">
                  {stat.label}
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Markets Section */}
      <section id="markets" className="py-20 container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h2 className="font-display text-3xl font-bold text-foreground mb-2">
            Live Markets
          </h2>
          <p className="text-muted-foreground">
            Real-time prices updating every 5 seconds
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {simulatedPrices.map((market, i) => (
            <CurrencyCard key={market.currency} market={market} index={i} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="text-center mt-8"
        >
          <Button asChild variant="outline" className="gap-2">
            <Link to="/auth">
              Open Account <ArrowRight size={14} />
            </Link>
          </Button>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 border-t border-border">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="font-display text-3xl font-bold text-foreground mb-3">
              Why Choose CryptoDesk?
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A bank-grade investment platform built on the Internet Computer —
              transparent, secure, and professionally managed.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="relative group"
              >
                <div className="p-6 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                    <feature.icon size={22} className="text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-2xl bg-card border border-primary/20 p-12 text-center"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.155 0.022 255), oklch(0.18 0.03 260))",
              boxShadow: "0 0 60px oklch(0.82 0.18 75 / 0.1)",
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none opacity-30"
              style={{
                background:
                  "radial-gradient(ellipse 60% 40% at 50% 0%, oklch(0.82 0.18 75 / 0.15), transparent)",
              }}
            />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4 relative">
              Ready to start investing?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto relative">
              Create your account today and join our managed investment
              platform. Built on the Internet Computer for maximum security.
            </p>
            <Button asChild size="lg" className="px-10 gap-2 relative">
              <Link to="/auth">
                Open an Account <ArrowRight size={16} />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-foreground">
              Crypto<span className="text-primary">Desk</span>
            </span>
            <span className="text-muted-foreground text-sm">
              — Trusted Investment Platform
            </span>
          </div>
          <p className="text-muted-foreground text-sm">
            © {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
