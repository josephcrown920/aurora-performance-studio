import { useState } from "react";
import { AtSign, Plus, Sparkles, Trash2, Upload, Library, Camera, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CAMERA_MOVES } from "@/lib/guy/engines";
import { LibraryPanel } from "./LibraryPanel";
import { LOOKS, type LibraryItem } from "./library";
import { capabilities, totalDuration, type ElementRole, type StudioDocument, type Reference } from "./document";

export const ROLES: ElementRole[] = ["Subject", "Environment", "Fashion", "Product", "Object", "Pose"];
export function ElementCards({ elements, update, remove, tag, reimport }: { elements: Reference[]; update: (id: string, role: ElementRole) => void; remove: (id: string) => void; tag?: (name: string) => void; reimport: (id: string) => void }) {
  return <div className="visual-elements-grid">{elements.map(e => <div key={e.id} className="visual-element">
    <div className="visual-element-image">{e.url ? <img src={e.url} alt={e.name} /> : <Button variant="ghost" className="h-full w-full" onClick={() => reimport(e.id)}><Upload />Reimport</Button>}<Button size="icon" variant="secondary" className="visual-remove" aria-label={`Remove ${e.name}`} onClick={() => remove(e.id)}><Trash2 /></Button></div>
    <Button variant="ghost" size="sm" className="w-full justify-start truncate" onClick={() => tag?.(e.name)} disabled={!tag} title={`@${e.name}`}><AtSign />{e.name}</Button>
    <select aria-label={`Role for ${e.name}`} className="visual-select w-full" value={e.role} onChange={event => update(e.id, event.target.value as ElementRole)}>{ROLES.map(role => <option key={role}>{role}</option>)}</select>
  </div>)}</div>;
}
export function PromptStudio({ doc, setDoc, close, upload, reimport, addElement, openSoul, busy }: { doc: StudioDocument; setDoc: (doc: StudioDocument) => void; close: () => void; upload: () => void; reimport: (id: string) => void; addElement: (item: LibraryItem) => void; openSoul: () => void; busy: boolean }) {
  const [showLibrary, setShowLibrary] = useState(false);
  const [activeShot, setActiveShot] = useState(doc.shots[0]?.id ?? "");
  const [error, setError] = useState("");
  const [enhanced, setEnhanced] = useState(false);
  const cap = capabilities(doc.kind, doc.model);
  const duration = doc.mode === "multi" ? totalDuration(doc) : doc.shots[0]?.duration ?? 5;
  const timed = doc.kind !== "video" || cap.durations.includes(duration);
  const patch = (data: Partial<StudioDocument>) => setDoc({ ...doc, ...data });
  const tag = (name: string) => {
    if (doc.kind === "video" && doc.mode === "multi") patch({ shots: doc.shots.map(s => s.id === activeShot ? { ...s, text: `${s.text}${s.text ? " " : ""}@${name}` } : s) });
    else patch({ prompt: `${doc.prompt}${doc.prompt ? " " : ""}@${name}` });
  };
  const refine = () => {
    const suffix = " Intentional framing, natural light and precise material detail.";
    if (doc.mode === "multi" && doc.kind === "video") patch({ shots: doc.shots.map(s => s.text.trim() ? { ...s, text: s.text.trim() + suffix } : s) });
    else if (doc.prompt.trim()) patch({ prompt: doc.prompt.trim() + suffix });
    setEnhanced(true);
  };
  const usePrompt = () => {
    const texts = doc.kind === "video" && doc.mode === "multi" ? doc.shots.map(s => s.text) : [doc.prompt];
    if (texts.some(t => !t.trim())) { setError("Add a description for every shot."); return; }
    if (!timed) { setError(`Total duration must be ${cap.durations.join(" or ")} seconds.`); return; }
    close();
  };
  return <Dialog open onOpenChange={open => { if (!open) close(); }}><DialogContent className="visual-studio-theme visual-prompt-modal" aria-describedby="prompt-description">
    <header className="visual-prompt-header"><span className="visual-eyebrow">Aurora / Direction</span><DialogTitle className="visual-display">Prompt Studio</DialogTitle><DialogDescription id="prompt-description" className="sr-only">Compose a prompt with elements, a look, camera direction and timed shots.</DialogDescription></header>
    <div className="visual-prompt-scroll"><section>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="visual-section-title">Elements <span className="text-muted-foreground">{doc.elements.length.toString().padStart(2, "0")}</span></h3><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setShowLibrary(!showLibrary)} aria-pressed={showLibrary}><Library />Library</Button><Button size="sm" variant="ghost" onClick={openSoul}>Soul</Button><Button size="icon" variant="outline" aria-label="Upload element reference" disabled={busy} onClick={upload}><Plus /></Button></div></div>
      <ElementCards elements={doc.elements} update={(id, role) => patch({ elements: doc.elements.map(e => e.id === id ? { ...e, role } : e) })} remove={id => patch({ elements: doc.elements.filter(e => e.id !== id) })} tag={tag} reimport={reimport} />
      {!doc.elements.length && <Button variant="outline" className="visual-add-reference" disabled={busy} onClick={upload}><Upload />Add reference</Button>}
      {showLibrary && <LibraryPanel compact look={doc.look} onLook={look => patch({ look })} onElement={addElement} />}
    </section>
    <section className="visual-look-strip"><div><h3 className="visual-section-title">Look</h3><p className="text-xs text-muted-foreground">{LOOKS.find(l => l.id === doc.look)?.name ?? "Original / no style"}</p></div><div className="visual-look-choice">{doc.look && <img src={LOOKS.find(l => l.id === doc.look)?.image} alt="Selected look sample" />}<select className="visual-select" aria-label="Prompt look" value={doc.look} onChange={e => patch({ look: e.target.value })}><option value="">No style</option>{LOOKS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div></section>
    {doc.kind === "video" && <div className="flex flex-wrap items-center justify-between gap-3"><div className="visual-tabs" role="tablist" aria-label="Shot mode">{(["auto", "multi"] as const).map(mode => <Button key={mode} role="tab" aria-selected={doc.mode === mode} variant={doc.mode === mode ? "secondary" : "ghost"} onClick={() => patch({ mode })}>{mode === "auto" ? "Auto" : "Multi-shot"}</Button>)}</div><span role="status" className={timed ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{duration}s total · {cap.durations.join(" / ")}s allowed</span></div>}
    {doc.kind === "video" && doc.mode === "multi" ? <div className="space-y-4">{doc.shots.map((shot, index) => <section key={shot.id} className="visual-shot">
      <div className="flex items-center justify-between"><h3 className="visual-eyebrow">Shot {(index + 1).toString().padStart(2, "0")}</h3><Button variant="ghost" size="icon" disabled={doc.shots.length === 1} aria-label={`Remove shot ${index + 1}`} onClick={() => patch({ shots: doc.shots.filter(s => s.id !== shot.id) })}><Trash2 /></Button></div>
      <Textarea aria-label={`Shot ${index + 1} description`} value={shot.text} maxLength={3000} rows={3} placeholder="@subject enters the courtyard…" onFocus={() => setActiveShot(shot.id)} onChange={e => patch({ shots: doc.shots.map(s => s.id === shot.id ? { ...s, text: e.target.value } : s) })} />
      <div className="visual-shot-settings"><Camera className="size-4 text-muted-foreground" /><select className="visual-select flex-1" aria-label={`Shot ${index + 1} camera`} value={shot.camera} onChange={e => patch({ shots: doc.shots.map(s => s.id === shot.id ? { ...s, camera: e.target.value } : s) })}>{CAMERA_MOVES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select><Input type="number" aria-label={`Shot ${index + 1} seconds`} min={1} max={15} step={1} value={shot.duration} className="w-20" onChange={e => patch({ shots: doc.shots.map(s => s.id === shot.id ? { ...s, duration: Number(e.target.value) } : s) })} /><span className="text-xs">sec</span></div>
    </section>)}<Button variant="outline" className="w-full" disabled={doc.shots.length >= 6} onClick={() => { const id = crypto.randomUUID(); patch({ shots: [...doc.shots, { id, text: "", camera: "static", duration: 1 }] }); setActiveShot(id); }}><Plus />Add shot</Button></div> : <section className="space-y-3"><Textarea aria-label="Prompt description" rows={5} maxLength={3000} placeholder="@subject in a sunlit courtyard. A quiet moment before the performance…" value={doc.prompt} onChange={e => patch({ prompt: e.target.value })} />{doc.kind === "video" && <div className="visual-shot-settings"><select className="visual-select flex-1" aria-label="Auto camera" value={doc.shots[0]?.camera ?? "static"} onChange={e => patch({ shots: doc.shots.slice(0, 1).map(s => ({ ...s, camera: e.target.value })) })}>{CAMERA_MOVES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select><select className="visual-select" aria-label="Auto duration" value={doc.shots[0]?.duration ?? 5} onChange={e => patch({ shots: doc.shots.slice(0, 1).map(s => ({ ...s, duration: Number(e.target.value) })) })}>{cap.durations.map(s => <option key={s} value={s}>{s}s</option>)}</select></div>}</section>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div><footer className="visual-prompt-footer"><Button variant="ghost" disabled={enhanced || !(doc.mode === "multi" && doc.kind === "video" ? doc.shots.some(s => s.text.trim()) : doc.prompt.trim())} onClick={refine}><Sparkles />{enhanced ? "Refined" : "Enhance · Free"}</Button><Button onClick={usePrompt}><Check />Use Prompt</Button></footer>
  </DialogContent></Dialog>;
}