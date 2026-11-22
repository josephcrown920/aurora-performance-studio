import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Loader2, Plus, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getMyProfile } from "@/lib/billing.functions";

/** Remaining Aura with direct routes to buy a top-up pack or manage Pro. */
export function AuraBalanceCard({ className = "" }: { className?: string }) {
  const { user } = useAuth();
  const profileFn = useServerFn(getMyProfile);
  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => profileFn(),
    enabled: !!user,
    refetchOnWindowFocus: true,
  });

  if (!user) {
    return <section aria-label="Aura balance" className={`aurora-card rounded-2xl p-5 ${className}`}>
      <p className="text-sm text-muted-foreground">Sign in to see your Aura balance and buy more.</p>
      <Link to="/auth" className="mt-3 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">Sign in</Link>
    </section>;
  }

  return <section aria-label="Aura balance" className={`aurora-card rounded-2xl p-5 space-y-4 ${className}`}>
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Aura balance</div>
      <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">{profile?.is_pro ? "Aurora Pro" : "Free plan"}</span>
    </div>
    <div>
      <div className="flex items-baseline gap-2 text-4xl font-black tabular-nums" aria-live="polite">
        {isLoading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : (profile?.credits ?? 0).toLocaleString()}
        <span className="text-base font-semibold text-muted-foreground">Aura left</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Every generation shows its Aura price before it starts.</p>
    </div>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <Link to="/billing" hash="top-up" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline hover:opacity-90">
        <Plus className="size-4" /> Buy / top up Aura
      </Link>
      <Link to="/billing" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold no-underline hover:bg-muted">
        <CreditCard className="size-4" /> {profile?.is_pro ? "Manage Pro plan" : "Upgrade to Pro"}
      </Link>
    </div>
  </section>;
}
