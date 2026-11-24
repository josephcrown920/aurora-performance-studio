import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Bot, Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { adChannels, adsAvailability, buildCampaignPlan, type CampaignBrief } from '@/lib/agentic/ads';
import { getAgenticStatus } from '@/lib/agentic/status.functions';

type Props = { campaign: Pick<CampaignBrief, 'name' | 'objective' | 'dailyBudget' | 'days' | 'locations' | 'destination' | 'targeting'>; channel: CampaignBrief['channel']; onCopy: (text: string, headline: string) => void };
export function AdsOperationsPanel({ campaign, channel, onCopy }: Props) {
  const { user } = useAuth(); const statusFn = useServerFn(getAgenticStatus);
  const [selected, setSelected] = useState(channel);
  const [offer, setOffer] = useState(''); const [audience, setAudience] = useState(''); const [language, setLanguage] = useState('English');
  const [tracking, setTracking] = useState<CampaignBrief['tracking']>({ id: '', event: 'outbound_click', consent: false, method: 'pixel' });
  const [plan, setPlan] = useState<ReturnType<typeof buildCampaignPlan> | null>(null); const [error, setError] = useState('');
  const [availability, setAvailability] = useState(adsAvailability); const [statusError, setStatusError] = useState('');
  useEffect(() => { setSelected(channel); }, [channel]);
  const fingerprint = JSON.stringify({ campaign, selected, offer, audience, language, tracking });
  useEffect(() => { setPlan(null); }, [fingerprint]);
  useEffect(() => {
    let active = true; setAvailability(adsAvailability); setStatusError(''); setPlan(null); setOffer(''); setAudience(''); setTracking({ id: '', event: 'outbound_click', consent: false, method: 'pixel' });
    if (user) void statusFn().then(value => { if (active) setAvailability(value.ads); }).catch(() => { if (active) setStatusError('Connection check failed. Live metrics remain unavailable.'); });
    return () => { active = false; };
  }, [user?.id, statusFn]);
  function prepare() {
    try { setPlan(buildCampaignPlan({ ...campaign, channel: selected, offer, audience, language, tracking })); setError(''); }
    catch { setError('Add an offer, audience, HTTPS destination, campaign name and at least one location. Budget must be positive and duration 1–60 days.'); }
  }
  function download() {
    if (!plan) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'aurora-campaign-draft.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const field = 'mt-1 w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm';
  return <section aria-label="Campaign operations" className="mt-6 space-y-4 border-y border-border py-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><Bot className="size-5 text-primary" /> Campaign agent</h2><span className="text-xs text-muted-foreground">Standard planning · no model charges</span></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">Planning channel<select aria-label="Planning channel" value={selected} onChange={e => setSelected(e.target.value as typeof selected)} className={field}>{adChannels.map(c => <option key={c} value={c}>{c === 'meta' ? 'Meta' : c === 'tiktok' ? 'TikTok' : c === 'spotify' ? 'Spotify' : 'Google'}</option>)}</select></label>
      <label className="text-sm">Language<input value={language} onChange={e => setLanguage(e.target.value)} className={field} /></label>
      <label className="text-sm">Offer / release<textarea aria-label="Campaign offer" value={offer} onChange={e => setOffer(e.target.value)} maxLength={1000} className={field} /></label>
      <label className="text-sm">Audience brief<textarea aria-label="Campaign audience" value={audience} onChange={e => setAudience(e.target.value)} maxLength={500} className={field} /></label>
    </div>
    <p className="text-xs text-muted-foreground">Audience draft: {campaign.locations.join(', ') || 'Choose a country'} · ages {campaign.targeting.ages.join(', ') || 'all'} · {campaign.targeting.gender} · {campaign.targeting.interests.join(', ') || 'no interests selected'}. Platform availability and expansion rules must be verified before launch.</p>
    <label className="block text-sm">Measurement method<select aria-label="Measurement method" value={tracking.method} onChange={e => setTracking({ ...tracking, method: e.target.value as typeof tracking.method })} className={field}><option value="pixel">Browser Pixel</option><option value="capi">Server Conversions API</option><option value="pixel_and_capi">Pixel + Conversions API</option></select></label>
    <details className="space-y-3"><summary className="cursor-pointer text-sm font-semibold">Conversion tracking configuration</summary><p className="text-xs text-muted-foreground">Draft configuration only — no tracker is installed and no events are sent. An outbound click does not prove a stream or sale.</p><label className="block text-sm">Pixel / conversion identifier<input value={tracking.id} onChange={e => setTracking({ ...tracking, id: e.target.value })} maxLength={150} className={field} /></label><label className="block text-sm">Successful outcome<select value={tracking.event} onChange={e => setTracking({ ...tracking, event: e.target.value as typeof tracking.event })} className={field}><option value="page_view">Page view</option><option value="outbound_click">Outbound click</option><option value="lead">Confirmed lead submission</option><option value="purchase">Confirmed purchase</option></select></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={tracking.consent} onChange={e => setTracking({ ...tracking, consent: e.target.checked })} />Advertising consent configuration reviewed (not proof of installation)</label></details>
    <Button variant="outline" onClick={prepare}><Bot className="size-4" /> Prepare campaign draft</Button>
    <p className="text-xs text-muted-foreground">Planning skills run locally in standard mode. Live autonomous optimization is unavailable until advertising accounts and measurement are verified; no maximum-conversion guarantee.</p>
    {plan && <section aria-label="Ads skill review" className="space-y-3"><h3 className="text-sm font-semibold">Strategy skills · review</h3>{plan.skills.map(skill => <article key={skill.id} className="border-l-2 border-primary/40 pl-3"><div className="flex flex-wrap justify-between gap-1"><h4 className="text-sm font-semibold">{skill.name}</h4><span className="text-xs text-muted-foreground">{skill.status.replaceAll('_', ' ')}</span></div><p className="mt-1 text-xs text-muted-foreground">{skill.recommendation}</p></article>)}</section>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {plan && <div className="space-y-4"><p role="status" className="text-sm">Draft · {plan.brief.channel} · planned budget ${plan.totalBudget} USD over {plan.brief.days} days; nothing spent.</p><div className="grid gap-3 sm:grid-cols-3">{plan.copy.map(copy => <article key={copy.angle} className="space-y-2 rounded-md border border-border bg-card/50 p-3"><h3 className="font-semibold">{copy.angle}</h3><p className="text-sm">{copy.text}</p><p className="text-xs text-muted-foreground">{copy.creative}</p><Button variant="outline" size="sm" onClick={() => onCopy(copy.text, copy.headline)}>Use this copy</Button></article>)}</div><ul className="space-y-1 text-xs text-muted-foreground">{plan.blockers.map(b => <li key={b}>• {b}</li>)}{plan.recommendations.map(r => <li key={r}>• {r}</li>)}</ul><Button variant="outline" size="sm" onClick={download}><Download className="size-4" /> Download reviewed draft</Button></div>}
    <details><summary className="cursor-pointer text-sm font-semibold">Integrations & reporting</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{availability.map(item => <article key={item.channel} className="rounded-md border border-border p-3"><h3 className="text-sm font-semibold capitalize">{item.channel} · Setup required</h3><p className="mt-1 text-xs text-muted-foreground">{item.reason}</p><p className="mt-2 text-xs">Spend, impressions, clicks, conversions: unavailable</p></article>)}</div>{statusError && <p role="alert" className="mt-2 text-xs text-destructive">{statusError}</p>}</details>
    <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />Publishing, spending and live budget changes are unavailable; separate explicit approval is required before any future connected action.</p>
  </section>;
}
