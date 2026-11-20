import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Gift, Copy, Loader2, Wallet } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GIFT_CARD_PRODUCTS, GIFT_CARD_PRODUCT_IDS, type GiftCardProductId } from "@/lib/gift-card-catalog";
import { issueGiftCard, listGiftCards, listMyPurchasedGiftCards, redeemGiftCard } from "@/lib/gifts.functions";
import { createGiftCardPaystackCheckout, getMyProfile } from "@/lib/billing.functions";
import { amIAdmin } from "@/lib/admin.functions";

export const Route = createLazyFileRoute("/gifts")({ component: GiftsPage });

type Card = { id: string; code: string; credits: number; kind: string; pro_days: number; status: string; note?: string | null };

function CardRow({ c }: { c: Card }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
      <div className="min-w-0">
        <p className="font-mono text-sm font-bold tracking-widest">{c.code}</p>
        <p className="text-xs text-muted-foreground">
          {c.kind === "pro" ? `Pro · ${c.pro_days} days` : `${c.credits.toLocaleString()} Aura`} · {c.status}
          {c.note ? ` · ${c.note}` : ""}
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(c.code); toast.success("Code copied"); }}>
        <Copy className="size-4" />
      </Button>
    </div>
  );
}

function GiftsPage() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const profileFn = useServerFn(getMyProfile);
  const adminFn = useServerFn(amIAdmin);
  const mineFn = useServerFn(listMyPurchasedGiftCards);
  const allFn = useServerFn(listGiftCards);
  const buyFn = useServerFn(createGiftCardPaystackCheckout);
  const issueFn = useServerFn(issueGiftCard);
  const redeemFn = useServerFn(redeemGiftCard);

  const [product, setProduct] = useState<GiftCardProductId>("starter");
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [giveKind, setGiveKind] = useState<"aura" | "pro">("aura");
  const [giveAmount, setGiveAmount] = useState("100");

  const enabled = !!user;
  const profile = useQuery({ queryKey: ["profile", user?.id], queryFn: () => profileFn(), enabled });
  const admin = useQuery({ queryKey: ["am-admin", user?.id], queryFn: () => adminFn(), enabled });
  const isAdmin = !!(admin.data as { isAdmin?: boolean } | undefined)?.isAdmin || admin.data === true;
  const mine = useQuery({ queryKey: ["gifts-mine", user?.id], queryFn: () => mineFn(), enabled });
  const all = useQuery({ queryKey: ["gifts-all", user?.id], queryFn: () => allFn(), enabled: enabled && isAdmin });

  const buy = useMutation({
    mutationFn: () => buyFn({ data: { productId: product, design: "aurora", note: note || null } }),
    onSuccess: (r: { authorizationUrl: string }) => { window.location.href = r.authorizationUrl; },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Checkout failed"),
  });
  const give = useMutation({
    mutationFn: () => {
      const n = Math.max(1, Math.floor(Number(giveAmount) || 0));
      return issueFn({ data: giveKind === "pro"
        ? { kind: "pro", credits: 0, proDays: n, amountUsd: 0, design: "aurora", note: note || null }
        : { kind: "aura", credits: n, proDays: 0, amountUsd: 0, design: "aurora", note: note || null } });
    },
    onSuccess: (c: Card) => { navigator.clipboard?.writeText(c.code).catch(() => {}); toast.success(`Gift card ${c.code} created and copied`); qc.invalidateQueries({ queryKey: ["gifts-all"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create gift card"),
  });
  const redeem = useMutation({
    mutationFn: () => redeemFn({ data: { code: code.trim() } }),
    onSuccess: () => { toast.success("Gift redeemed — added to your balance"); setCode(""); qc.invalidateQueries({ queryKey: ["profile"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Invalid code"),
  });

  if (loading) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  if (!user) return (
    <div className="mx-auto max-w-md p-10 text-center">
      <Gift className="mx-auto size-10 text-primary" />
      <h1 className="mt-4 text-3xl font-black uppercase tracking-tight">Gift cards</h1>
      <Button asChild className="mt-6"><Link to="/auth">Sign in to buy or redeem</Link></Button>
    </div>
  );

  const credits = (profile.data as { credits?: number } | undefined)?.credits ?? 0;
  const mineItems = ((mine.data as { items?: Card[] })?.items ?? []) as Card[];
  const allItems = ((all.data as { items?: Card[] })?.items ?? []) as Card[];

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Aurora gifts</p>
        <h1 className="mt-2 text-4xl font-black uppercase tracking-tight sm:text-6xl">Give the studio.</h1>
      </header>

      <Link to="/billing" className="flex items-center justify-between rounded-2xl border border-border bg-card p-4">
        <span className="flex items-center gap-2 text-sm text-muted-foreground"><Wallet className="size-4" /> Your balance</span>
        <span className="text-2xl font-black">{credits.toLocaleString()} Aura</span>
      </Link>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Buy a gift card</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {GIFT_CARD_PRODUCT_IDS.map((id) => {
            const p = GIFT_CARD_PRODUCTS[id];
            return (
              <button key={id} onClick={() => setProduct(id)}
                className={`rounded-xl border p-3 text-left transition ${product === id ? "border-primary bg-primary/10" : "border-border"}`}>
                <p className="font-semibold">{p.label}</p>
                <p className="text-sm text-muted-foreground">${(p.usdMinor / 100).toFixed(2)}</p>
              </button>
            );
          })}
        </div>
        <Input placeholder="Note for the receiver (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
        <Button className="w-full" onClick={() => buy.mutate()} disabled={buy.isPending}>
          {buy.isPending ? <Loader2 className="size-4 animate-spin" /> : "Pay with Paystack"}
        </Button>
      </section>

      {isAdmin && (
        <section className="space-y-3 rounded-2xl border border-primary/40 bg-card p-5">
          <h2 className="text-lg font-bold">Give out a free gift card (admin)</h2>
          <div className="flex gap-2">
            <Button variant={giveKind === "aura" ? "default" : "outline"} onClick={() => setGiveKind("aura")}>Aura</Button>
            <Button variant={giveKind === "pro" ? "default" : "outline"} onClick={() => setGiveKind("pro")}>Pro days</Button>
            <Input type="number" min={1} value={giveAmount} onChange={(e) => setGiveAmount(e.target.value)} />
          </div>
          <Button className="w-full" onClick={() => give.mutate()} disabled={give.isPending}>
            {give.isPending ? <Loader2 className="size-4 animate-spin" /> : "Create code"}
          </Button>
          <div className="space-y-2">{allItems.map((c) => <CardRow key={c.id} c={c} />)}</div>
        </section>
      )}

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Redeem a code</h2>
        <div className="flex gap-2">
          <Input placeholder="AURORA-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
          <Button onClick={() => redeem.mutate()} disabled={code.trim().length < 6 || redeem.isPending}>Redeem</Button>
        </div>
      </section>

      {mineItems.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Cards you bought</h2>
          {mineItems.map((c) => <CardRow key={c.id} c={c} />)}
        </section>
      )}
    </main>
  );
}
