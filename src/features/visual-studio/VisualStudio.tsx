import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Check, Download, Film, ImagePlus, Loader2, Plus, Sparkles, Wand2, Network, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { MODEL_LIST, VIDEO_MODEL_LIST } from "@/lib/models";
import { validateVisualMedia } from "@/lib/media-input";
import { orchestrateGenerate, quoteGenerate } from "@/lib/orchestration.functions";
import { capabilities, emptyDocument, estimatedAura, persistableDocument, restoreDocument, type Reference, type StudioDocument } from "./document";
import { assertGenerationReady, productionPrompt, referencePolicy, requestSettings } from "./generation";
import { LIBRARY, LOOKS, libraryImage, type LibraryItem } from "./library";
import { LibraryPanel } from "./LibraryPanel";
import { ElementCards, PromptStudio } from "./PromptStudio";
import { SoulPicker } from "./SoulPicker";
import { loadMedia, storeMedia } from "./media-store";
import { NodeCanvas } from "./NodeCanvas";
import "./visual-studio.css";

type Result = { id: string; kind: "image" | "video"; url?: string; preview: boolean; fingerprint: string; title: string; credits: number; endpoint?: string };
type Confirmation = { cost: number; token: string; full: boolean };
const fingerprint = (doc: StudioDocument) => JSON.stringify({ prompt: productionPrompt(doc), model: doc.model, kind: doc.kind, aspect: doc.aspect, resolution: doc.resolution, elements: doc.elements.map(e => e.id), shots: doc.kind === "video" ? doc.shots : [] });

export default function VisualStudio() {
  const { user, loading } = useAuth();
  if (loading) return <div role="status" className="p-12">Opening Visual Studio…</div>;
  if (!user) return <section className="p-12"><h1 className="text-3xl">Visual Studio</h1><Button asChild className="mt-5"><Link to="/auth">Sign in to open your studio</Link></Button></section>;
  return <Workspace key={user.id} owner={user.id} />;
}

function Workspace({ owner }: { owner: string }) {
  const key = `aurora.visual-studio.v1:${owner}`;
  const [doc, setDoc] = useState<StudioDocument>(emptyDocument);
  const [ready, setReady] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [soulOpen, setSoulOpen] = useState(false);
  const [view, setView] = useState<"map" | "inspector">("map");
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const reimportId = useRef<string | null>(null);
  const locked = useRef(false);
  const active = useRef(true);
  const urls = useRef(new Set<string>());
  const generate = useServerFn(orchestrateGenerate);
  const quote = useServerFn(quoteGenerate);
  const cap = capabilities(doc.kind, doc.model);
  const models = doc.kind === "image" ? MODEL_LIST : VIDEO_MODEL_LIST;
  const previewMatch = result?.preview && result.fingerprint === fingerprint(doc);
  const patch = (data: Partial<StudioDocument>) => { setDoc(current => ({ ...current, ...data })); setError(""); setConfirmation(null); };
  const objectURL = (blob: Blob) => { const url = URL.createObjectURL(blob); urls.current.add(url); return url; };

  useEffect(() => {
    active.current = true;
    const restore = async () => {
      try {
        const saved = restoreDocument(localStorage.getItem(key));
        const restored = await Promise.all(saved.elements.map(async e => {
          if (e.sampleId) return { ...e, url: libraryImage(e.sampleId) };
          if (e.storagePath) {
            const soul = e.storagePath.startsWith("soul-training:");
            const path = soul ? e.storagePath.slice("soul-training:".length) : e.storagePath;
            if (!path.startsWith(`${owner}/`)) return { ...e, url: undefined };
            const { data, error: readError } = await supabase.storage.from(soul ? "soul-training" : "studio").createSignedUrl(path, 3600);
            if (!readError && data?.signedUrl) return { ...e, url: data.signedUrl };
          }
          const blob = await loadMedia(owner, e.id).catch(() => undefined);
          return { ...e, url: blob ? objectURL(blob) : undefined };
        }));
        if (!active.current) return;
        setDoc({ ...saved, elements: restored });
        const raw = localStorage.getItem(`${key}:result`);
        if (raw) {
          const last = JSON.parse(raw) as Result;
          if (typeof last.id === "string" && ["image", "video"].includes(last.kind)) {
            const blob = await loadMedia(owner, `result:${last.id}`).catch(() => undefined);
            if (blob && active.current) setResult({ ...last, url: objectURL(blob) });
          }
        }
      } catch { if (active.current) setSaveError("Your saved draft couldn't be opened. New edits can still be saved."); }
      finally { if (active.current) setReady(true); }
    };
    void restore();
    return () => { active.current = false; for (const url of urls.current) URL.revokeObjectURL(url); urls.current.clear(); };
  }, [key, owner]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(key, JSON.stringify(persistableDocument(doc))); }
    catch { setSaveError("This browser couldn't save the draft. Keep this tab open."); }
  }, [doc, key, ready]);

  const addReference = (ref: Reference) => {
    if (doc.elements.length >= cap.maxRefs) { setError(`This model accepts ${cap.maxRefs} references. Choose a different model or remove one first.`); return; }
    const names = new Set(doc.elements.map(e => e.name));
    let name = ref.name.replace(/[^a-zA-Z0-9_-]/g, "_") || "reference";
    while (names.has(name)) name += "_2";
    patch({ elements: [...doc.elements, { ...ref, name }] });
  };
  const addElement = (item: LibraryItem) => addReference({ id: crypto.randomUUID(), name: item.id, role: item.role, url: item.image, sampleId: item.id });
  const openUpload = (id?: string) => { reimportId.current = id ?? null; uploadInput.current?.click(); };
  const upload = async (files: File[]) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try {
      const existingId = reimportId.current;
      if (existingId && files.length !== 1) throw new Error("Choose one replacement photo.");
      if (!existingId && doc.elements.length + files.length > cap.maxRefs) throw new Error(`Choose at most ${cap.maxRefs - doc.elements.length} more reference photos for this model.`);
      for (const file of files) {
        if (file.size > 20 * 1024 * 1024) throw new Error("Choose photos smaller than 20 MB.");
        setStatus(`Checking ${file.name}…`);
        await validateVisualMedia(file, "image");
      }
      const additions: Reference[] = [];
      for (const [index, file] of files.entries()) {
        const id = existingId ?? crypto.randomUUID();
        setStatus(`Saving reference ${index + 1} of ${files.length}…`);
        await storeMedia(owner, id, file);
        additions.push({ id, name: `ref_${doc.elements.length + index + 1}`, role: "Subject", url: objectURL(file) });
      }
      if (!active.current) return;
      patch({ elements: existingId ? doc.elements.map(e => e.id === existingId ? { id: e.id, name: e.name, role: e.role, url: additions[0]?.url } : e) : [...doc.elements, ...additions] });
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Reference upload failed. Your existing references are unchanged."); }
    finally { locked.current = false; if (active.current) { setBusy(false); setStatus(""); } }
  };

  const chooseModel = (kind: StudioDocument["kind"], model: string) => {
    const next = capabilities(kind, model);
    patch({ kind, model, aspect: next.aspects.includes(doc.aspect) ? doc.aspect : next.aspects[0] ?? "16:9", resolution: next.resolutions[0] ?? "1K", shots: doc.shots.map((s, i) => i === 0 && doc.mode === "auto" ? { ...s, duration: next.durations[0] ?? 5 } : s) });
  };
  const prepare = async (full = false) => {
    if (locked.current) return;
    try {
      assertGenerationReady(doc);
      if (full && !previewMatch) throw new Error("Review a preview of this exact prompt before the full render.");
      locked.current = true; setBusy(true); setStatus("Checking Aura estimate…"); setError("");
      const settings = requestSettings(doc, full);
      const estimate = await quote({ data: settings });
      if (!active.current) return;
      setConfirmation({ cost: estimate.total, token: estimate.quoteToken, full });
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Estimate couldn't be loaded. No generation started."); }
    finally { locked.current = false; if (active.current) { setBusy(false); setStatus(""); } }
  };
  const run = async () => {
    if (!confirmation || locked.current) return;
    const approved = confirmation;
    locked.current = true; setBusy(true); setError(""); setConfirmation(null);
    try {
      const prompt = assertGenerationReady(doc);
      const imageUrls: string[] = [];
      for (const [i, ref] of doc.elements.entries()) {
        setStatus(`Preparing reference ${i + 1} of ${doc.elements.length}…`);
        if (ref.storagePath) {
          const soul = ref.storagePath.startsWith("soul-training:");
          const path = soul ? ref.storagePath.slice("soul-training:".length) : ref.storagePath;
          if (!path.startsWith(`${owner}/`)) throw new Error("A reference doesn't belong to this account.");
          const { data, error: signedError } = await supabase.storage.from(soul ? "soul-training" : "studio").createSignedUrl(path, 3600);
          if (signedError || !data?.signedUrl) throw new Error("Reference couldn't be opened. Reimport it before generating.");
          imageUrls.push(data.signedUrl); continue;
        }
        if (!ref.url) throw new Error("A reference is missing. Reimport it.");
        const response = await fetch(ref.url);
        if (!response.ok) throw new Error("Reference photo couldn't be read.");
        const blob = await response.blob();
        const file = new File([blob], `${ref.name}.jpg`, { type: blob.type });
        await validateVisualMedia(file, "image");
        const path = `${owner}/visual-studio/${ref.id}.${blob.type === "image/png" ? "png" : "jpg"}`;
        const { error: uploadError } = await supabase.storage.from("studio").upload(path, file, { contentType: file.type, upsert: true });
        if (uploadError) throw new Error(`Reference upload failed: ${uploadError.message}`);
        const { data, error: signError } = await supabase.storage.from("studio").createSignedUrl(path, 3600);
        if (signError || !data?.signedUrl) throw new Error("Uploaded reference couldn't be opened.");
        imageUrls.push(data.signedUrl);
        if (active.current) setDoc(current => ({ ...current, elements: current.elements.map(e => e.id === ref.id ? { ...e, storagePath: path } : e) }));
      }
      const settings = requestSettings(doc, approved.full);
      setStatus(doc.kind === "video" ? "Video request processing…" : "Image request processing…");
      const outcome = await generate({ data: { ...settings, ...referencePolicy(doc), prompt, imageUrls, aspectRatio: doc.aspect as "16:9" | "9:16" | "1:1", quoteToken: approved.token, ...(doc.kind === "video" && !approved.full ? { previewOnly: true } : {}), ...(approved.full && result?.preview ? { confirmPreviewId: result.id } : {}) } });
      if (!active.current) return;
      if (!outcome.ok || !outcome.url) throw new Error(outcome.error ?? "The provider did not return a result. No completed result is available.");
      const finished: Result = { id: outcome.generationId, kind: doc.kind, url: outcome.url, preview: !!outcome.preview, fingerprint: fingerprint(doc), title: doc.title, credits: outcome.creditsCost, endpoint: outcome.endpoint };
      setResult(finished);
      setStatus("Saving result…");
      try {
        const response = await fetch(outcome.url);
        if (!response.ok) throw new Error("Download unavailable");
        const blob = await response.blob();
        await storeMedia(owner, `result:${finished.id}`, blob);
        const { url: _url, ...metadata } = finished;
        localStorage.setItem(`${key}:result`, JSON.stringify(metadata));
        if (active.current) setResult({ ...finished, url: objectURL(blob) });
      } catch { if (active.current) setSaveError("Your result is ready, but this browser couldn't save a copy. Download it now or find it in your library."); }
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Generation failed. No result was created."); }
    finally { locked.current = false; if (active.current) { setBusy(false); setStatus(""); } }
  };
  const download = async () => {
    if (!result?.url) return;
    try {
      const response = await fetch(result.url);
      if (!response.ok) throw new Error("The result couldn't be downloaded.");
      const url = objectURL(await response.blob());
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `aurora-${result.id}.${result.kind === "image" ? "png" : "mp4"}`; anchor.click();
    } catch (e) { setError(e instanceof Error ? e.message : "Download failed."); }
  };
  if (!ready) return <div role="status" className="p-12">Restoring your project…</div>;
  return <main className="visual-studio-theme visual-workspace">
    <header className="visual-header"><div><p className="visual-eyebrow">Aurora / Creative workspace</p><h1 className="visual-display">Visual Studio</h1></div><div className="visual-header-actions"><span className="visual-save-state"><Check className="size-3" />{saveError ? "Save needs attention" : "Draft saved locally"}</span><Button variant="outline" asChild><Link to="/studio"><Film />Editor<ArrowUpRight /></Link></Button></div></header>
    <div className="visual-view-switch" role="tablist" aria-label="Workspace view"><Button role="tab" aria-selected={view === "map"} variant={view === "map" ? "secondary" : "ghost"} onClick={() => setView("map")}><Network />Map</Button><Button role="tab" aria-selected={view === "inspector"} variant={view === "inspector" ? "secondary" : "ghost"} onClick={() => setView("inspector")}><SlidersHorizontal />Inspector</Button></div>
    {view === "map" && <><NodeCanvas doc={doc} owner={owner} busy={busy} {...(result?.url ? { resultUrl: result.url } : {})} editReferences={() => setReferencesOpen(true)} editPrompt={() => setPromptOpen(true)} generate={() => void prepare()} />{busy && <p role="status" className="flex items-center gap-2 py-3"><Loader2 className="size-4 animate-spin" />{status || "Working…"}</p>}{(error || saveError) && <div role="alert" className="visual-error">{error || saveError}</div>}{result && <Button variant="outline" className="mt-3" onClick={() => void download()} disabled={!result.url}><Download />Download result</Button>}</>}
    <div hidden={view !== "inspector"} className={`visual-workspace-grid ${view !== "inspector" ? "visual-inspector-hidden" : ""}`}><section className="visual-production">
      <div className="visual-project-row"><Input aria-label="Project title" value={doc.title} maxLength={100} onChange={e => patch({ title: e.target.value })} className="visual-project-title" disabled={busy} /><div className="visual-tabs" role="tablist" aria-label="Output type">{(["image", "video"] as const).map(kind => <Button key={kind} role="tab" aria-selected={doc.kind === kind} variant={doc.kind === kind ? "secondary" : "ghost"} disabled={busy} onClick={() => chooseModel(kind, kind === "image" ? MODEL_LIST[1]?.value ?? "google/nano-banana" : "seedance-2.0-mini")}>{kind === "image" ? <ImagePlus /> : <Film />}{kind === "image" ? "Image" : "Video"}</Button>)}</div></div>
      <div className="visual-preview" aria-label="Results preview">{result?.url ? <>{result.kind === "video" ? <video src={result.url} controls playsInline className="visual-result-media" /> : <img src={result.url} alt={`Generated result for ${result.title}`} className="visual-result-media" />}<span className="visual-result-label">{result.preview ? "Preview · up to 5s · 480p" : "Result"}</span></> : <div className="visual-empty-preview"><span className="visual-empty-symbol"><Sparkles /></span><h2 className="visual-display">Your next frame.</h2><span className="visual-preview-label">No generations yet</span></div>}{busy && <div className="visual-status-overlay" role="status"><Loader2 className="size-5 animate-spin" />{status || "Working…"}</div>}</div>
      {result && <div className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-xs text-muted-foreground">{result.credits} Aura · {result.title}{result.endpoint ? ` · ${result.endpoint}` : ""}</span><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => void download()} disabled={!result.url}><Download />Download</Button>{previewMatch && <Button size="sm" disabled={busy} onClick={() => void prepare(true)}>Review full render<ArrowUpRight /></Button>}</div></div>}
      <div className="visual-direction"><div className="flex items-center justify-between"><h2 className="visual-section-title">Direction</h2><Button variant="ghost" size="sm" onClick={() => setPromptOpen(true)} disabled={busy}><Wand2 />Prompt Studio</Button></div><p className="visual-prompt-summary">{doc.kind === "video" && doc.mode === "multi" ? doc.shots.map(s => s.text).filter(Boolean).join(" → ") || "Untitled shot sequence" : doc.prompt || "A new idea starts here."}</p>{doc.look && <span className="visual-look-tag">{LOOKS.find(l => l.id === doc.look)?.name}</span>}</div>
      <div className="visual-format-grid"><label>Model<select className="visual-select" aria-label="Generation model" value={doc.model} disabled={busy} onChange={e => chooseModel(doc.kind, e.target.value)}>{models.map(m => <option key={m.value} value={m.value}>{m.label}{m.status === "preview" ? " · Preview model" : ""}</option>)}</select></label><label>Aspect ratio<select className="visual-select" aria-label="Aspect ratio" value={doc.aspect} disabled={busy} onChange={e => patch({ aspect: e.target.value })}>{cap.aspects.map(a => <option key={a}>{a}</option>)}</select></label><label>Resolution<select className="visual-select" aria-label="Resolution" value={doc.resolution} disabled={busy} onChange={e => patch({ resolution: e.target.value })}>{cap.resolutions.map(r => <option key={r}>{r}</option>)}</select></label></div>
      <section className="visual-reference-section"><div className="flex items-center justify-between gap-2"><h2 className="visual-section-title">Elements <span className="text-muted-foreground">{doc.elements.length}/{cap.maxRefs}</span></h2><div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => setSoulOpen(true)} disabled={busy}>Soul</Button><Button variant="outline" size="icon" onClick={() => openUpload()} disabled={busy} aria-label="Upload references"><Plus /></Button></div></div><ElementCards elements={doc.elements} update={(id, role) => patch({ elements: doc.elements.map(e => e.id === id ? { ...e, role } : e) })} remove={id => patch({ elements: doc.elements.filter(e => e.id !== id) })} reimport={id => openUpload(id)} />{!doc.elements.length && <Button variant="outline" className="visual-add-reference" disabled={busy} onClick={() => openUpload()}><ImagePlus />Upload references</Button>}</section>
      {(error || saveError || cap.blocker) && <div role="alert" className="visual-error">{error || cap.blocker || saveError}</div>}
      <footer className="visual-generate-row"><div><span className="text-xs text-muted-foreground">Estimated full output</span><p className="text-lg font-semibold">{estimatedAura(doc)} <span className="text-xs text-muted-foreground">Aura</span></p></div><Button size="lg" disabled={busy || !!cap.blocker} onClick={() => void prepare()}><Sparkles />{doc.kind === "video" ? "Generate preview" : "Generate image"}<ArrowUpRight /></Button></footer>
    </section><aside className="visual-collection"><fieldset disabled={busy} className="min-w-0"><LibraryPanel look={doc.look} onLook={look => patch({ look })} onElement={addElement} /></fieldset></aside></div>
    <Dialog open={referencesOpen} onOpenChange={setReferencesOpen}><DialogContent className="visual-studio-theme visual-prompt-modal p-5 overflow-y-auto"><DialogTitle>Elements & Look</DialogTitle><DialogDescription>{doc.elements.length}/{cap.maxRefs} references</DialogDescription><div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={() => openUpload()}><Plus />Upload</Button><Button variant="outline" disabled={busy} onClick={() => { setReferencesOpen(false); setSoulOpen(true); }}>Soul identity</Button></div><ElementCards elements={doc.elements} update={(id, role) => patch({ elements: doc.elements.map(e => e.id === id ? { ...e, role } : e) })} remove={id => patch({ elements: doc.elements.filter(e => e.id !== id) })} reimport={id => openUpload(id)} /><fieldset disabled={busy}><LibraryPanel look={doc.look} onLook={look => patch({ look })} onElement={addElement} /></fieldset></DialogContent></Dialog>
    <input ref={uploadInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden aria-label="Reference files" onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) void upload(files); }} />
    {promptOpen && <PromptStudio doc={doc} setDoc={next => { setDoc(next); setError(""); }} close={() => setPromptOpen(false)} upload={() => openUpload()} reimport={id => openUpload(id)} addElement={addElement} openSoul={() => { setPromptOpen(false); setSoulOpen(true); }} busy={busy} />}
    {soulOpen && <SoulPicker owner={owner} close={() => setSoulOpen(false)} add={addReference} />}
    <Dialog open={!!confirmation} onOpenChange={open => { if (!open) setConfirmation(null); }}><DialogContent className="visual-studio-theme"><DialogTitle className="visual-display text-3xl">{confirmation?.full ? "Full render" : doc.kind === "video" ? "Video preview" : "Create image"}</DialogTitle><DialogDescription>{doc.kind === "video" && !confirmation?.full ? "A short preview at 480p, up to 5 seconds. Review it before a full render." : "Your selected prompt, references and format will be sent to the existing Aurora generation service."}</DialogDescription><p className="text-2xl font-semibold">{confirmation?.cost} Aura <span className="text-xs text-muted-foreground">quoted estimate · account rules apply</span></p><Button onClick={() => void run()} disabled={busy}>Confirm generation<ArrowUpRight /></Button></DialogContent></Dialog>
  </main>;
}