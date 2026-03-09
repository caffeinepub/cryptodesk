import { Button } from "@/components/ui/button";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Shield, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function AuthPage() {
  const navigate = useNavigate();
  const {
    login,
    identity,
    isLoggingIn,
    isLoginError,
    loginError,
    isInitializing,
  } = useInternetIdentity();
  const { actor } = useActor();

  const [isSettingUpRole, setIsSettingUpRole] = useState(false);
  const roleSetupDone = useRef(false);

  // After login + actor is ready, check role and auto-assign 'user' if guest
  useEffect(() => {
    if (!identity || !actor || roleSetupDone.current) return;

    const setupRole = async () => {
      roleSetupDone.current = true;
      setIsSettingUpRole(true);
      try {
        const role = await actor.getCallerUserRole();
        const roleStr =
          typeof role === "string"
            ? role
            : "admin" in (role as object)
              ? "admin"
              : "user" in (role as object)
                ? "user"
                : "guest";

        if (roleStr === "guest") {
          // Assign user role
          const { Principal } = await import("@icp-sdk/core/principal");
          const p = Principal.fromText(identity.getPrincipal().toString());
          await actor.assignCallerUserRole(p, {
            user: null,
          } as unknown as Parameters<typeof actor.assignCallerUserRole>[1]);
          // Create default profile if none exists
          const existingProfile = await actor.getCallerUserProfile();
          if (!existingProfile) {
            const principalStr = identity.getPrincipal().toString();
            const shortName = `User ${principalStr.slice(0, 5)}`;
            await actor.createUserProfile(shortName);
          }
        }

        navigate({ to: "/dashboard" });
      } catch (err) {
        console.error("Role setup failed:", err);
        // Still navigate even if role setup fails
        navigate({ to: "/dashboard" });
      } finally {
        setIsSettingUpRole(false);
      }
    };

    setupRole();
  }, [identity, actor, navigate]);

  useEffect(() => {
    if (isLoginError && loginError) {
      toast.error(loginError.message || "Login failed. Please try again.");
    }
  }, [isLoginError, loginError]);

  const handleSignIn = () => {
    login();
  };

  const isProcessing = isLoggingIn || isInitializing || isSettingUpRole;

  return (
    <div className="min-h-screen grid-bg flex items-center justify-center px-4 py-12">
      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, oklch(0.82 0.18 75 / 0.05), transparent 70%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <img
              src="/assets/generated/cryptodesk-logo-transparent.dim_400x400.png"
              alt="CryptoDesk"
              className="w-10 h-10 object-contain"
            />
            <span className="font-display font-bold text-2xl text-foreground">
              Crypto<span className="text-primary">Desk</span>
            </span>
          </div>
          <p className="text-muted-foreground text-sm">
            Trusted Investment Platform
          </p>
        </div>

        {/* Auth card */}
        <div className="bg-card border border-border rounded-xl p-8 space-y-6">
          <div className="text-center">
            <div className="inline-flex w-16 h-16 items-center justify-center rounded-full bg-primary/10 mb-4">
              <Lock size={28} className="text-primary" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground mb-2">
              Sign in to CryptoDesk
            </h2>
            <p className="text-muted-foreground text-sm">
              Use Internet Identity — secure, password-free authentication
              powered by the Internet Computer.
            </p>
          </div>

          {/* Benefits */}
          <div className="space-y-3">
            {[
              {
                icon: Shield,
                title: "Cryptographically secure",
                desc: "No passwords to steal or forget",
              },
              {
                icon: Zap,
                title: "One-click login",
                desc: "Authenticate instantly with your device",
              },
              {
                icon: Lock,
                title: "Private by design",
                desc: "Your identity is never shared with apps",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <item.icon size={13} className="text-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {item.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={handleSignIn}
            disabled={isProcessing}
            data-ocid="auth.submit_button"
            className="w-full gap-2 h-11 font-semibold"
          >
            {isProcessing && <Loader2 size={15} className="animate-spin" />}
            {isInitializing
              ? "Initializing..."
              : isSettingUpRole
                ? "Setting up your account..."
                : isLoggingIn
                  ? "Opening Internet Identity..."
                  : "Sign in with Internet Identity"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            By signing in, you agree to our terms of service. Internet Identity
            is provided by the DFINITY Foundation.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
