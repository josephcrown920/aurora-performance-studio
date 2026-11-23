import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { submitContactMessage } from "@/lib/legal.functions";
import { deliverLandingContact, landingContactSchema } from "@/lib/landing-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { track } from "@/lib/tracking";

export function HeroContactForm() {
  const submit = useServerFn(submitContactMessage);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    setError(null);
    const parsed = landingContactSchema.safeParse({ name, email, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    sending.current = true;
    setLoading(true);
    try {
      await deliverLandingContact(parsed.data, data => submit({ data }));
      void track("hero_contact_submit");
      setDone(true);
      setName(""); setEmail(""); setMessage("");
    } catch (err) {
      setError("Your message could not be confirmed. It is still here; please retry. If this continues, contact delivery needs attention.");
    } finally {
      setLoading(false);
      sending.current = false;
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Contact Aurora" aria-busy={loading} className="mt-4 space-y-3 font-sans text-foreground">
      <p className="text-sm text-muted-foreground">Tell us about your next project or ask a question.</p>
      {done ? <div role="status" className="space-y-3 py-3">
        <p className="flex items-center gap-2"><CheckCircle2 className="size-5 text-primary" /> Message received by Aurora.</p>
        <p className="text-sm text-muted-foreground">Your message is saved in our contact inbox.</p>
        <Button type="button" variant="outline" onClick={() => { setDone(false); setError(null); }}>Write another message</Button>
      </div> : <>
        <fieldset disabled={loading} className="space-y-3">
          <div><Label htmlFor="hero-name">Name</Label><Input id="hero-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} maxLength={120} required className="mt-1 bg-background/70" /></div>
          <div><Label htmlFor="hero-email">Email</Label><Input id="hero-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={255} required className="mt-1 bg-background/70" /></div>
          <div><Label htmlFor="hero-message">What do you want to create?</Label><Textarea id="hero-message" value={message} onChange={e => setMessage(e.target.value)} minLength={10} maxLength={2000} required rows={3} className="mt-1 bg-background/70" /></div>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" variant="premium" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : <Mail />} {loading ? "Sending…" : "Send message"}
        </Button>
        <p className="text-xs text-muted-foreground">Your details are submitted to Aurora for this inquiry. Read our <Link to="/privacy" className="underline">privacy policy</Link>.</p>
      </>}
    </form>
  );
}
