import "../../aurora.css";
import { useEffect, useRef, useState } from "react";
import { loadTimeline, newId, saveTimeline, type Clip } from "@/lib/timeline-state";
import { DIRECTOR_REPLY, DIRECTOR_COMMAND, isEditorPrompt, type DirectorReply } from "@/lib/editor-director-bridge";

type Msg = { role: "user" | "assistant"; content: string; displayContent?: string };
const KEY = "aurora_agent_chat_v1";
const AUTO_KEY = "aurora_agent_auto";
export const TIMELINE_EVENT = "aurora:timeline";

const MEDIA_RE = /https?:\/\/[^\s)"'<>\]]+/g;
function mediaUrls(text: string) {
  return [...new Set(text.match(MEDIA_RE) ?? [])].filter((u) => /\.(mp4|mov|webm|png|jpe?g|webp)(\?|$)/i.test(u) || /video|image|tos-/i.test(u));
}
const isVideo = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u) || /video/i.test(u);

export function addMediaToTimeline(url: string, name = "Agent shot") {
  const doc = loadTimeline();
  const video = isVideo(url);
  const track = video ? "V1" : "V2";
  const end = Math.max(0, ...doc.clips.filter((c) => c.track === track).map((c) => c.start + c.duration));
  const clip: Clip = { id: newId(), track, start: +Math.min(end, Math.max(0, doc.seconds - 1)).toFixed(3), duration: video ? 5 : 3, name, kind: video ? "video" : "image", src: url };
  saveTimeline({ ...doc, seconds: Math.max(doc.seconds, clip.start + clip.duration), clips: [...doc.clips, clip] });
  window.dispatchEvent(new Event(TIMELINE_EVENT));
}

export function AgentDock() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState(false);
  const [auto, setAuto] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [source, setSource] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const editorFrame = useRef<HTMLIFrameElement>(null);
  const sending = useRef(false);
  const [embedded, setEmbedded] = useState(false);
  const sendRef = useRef(send);

  useEffect(() => { sendRef.current = send; });
  useEffect(() => {
    setEmbedded(window.self !== window.top);
    const receive = (event: MessageEvent) => {
      const frame = editorFrame.current?.contentWindow;
      if (!frame || event.origin !== window.location.origin || event.source !== frame || !isEditorPrompt(event.data)) return;
      const { id, prompt } = event.data;
      const publish = (reply: Omit<DirectorReply, "type" | "id">) => {
        frame.postMessage({ type: DIRECTOR_REPLY, id, ...reply }, window.location.origin);
      };
      if (sending.current) {
        publish({ text: "", done: true, error: "The director is replying. Wait for this reply, then send your brief again." });
        return;
      }
      setOpen(true);
      void sendRef.current(prompt, publish);
    };
    window.addEventListener("message", receive);
    return () => { window.removeEventListener("message", receive); abort.current?.abort(); };
  }, []);

  useEffect(() => {
    try {
      setMsgs(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
      setAuto(localStorage.getItem(AUTO_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(msgs.slice(-60)));
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs]);

  const toggleAuto = () => {
    setAuto((v) => {
      localStorage.setItem(AUTO_KEY, v ? "0" : "1");
      return !v;
    });
  };

  const addUrl = (u: string) => {
    addMediaToTimeline(u);
    setAdded((a) => [...a, u]);
  };

  async function send(preset?: string, publish?: (reply: Omit<DirectorReply, "type" | "id">) => void) {
    const text = (preset ?? input).trim();
    if (!text || sending.current) return;
    if (!publish && editor && editorFrame.current?.contentWindow) {
      setInput("");
      editorFrame.current.contentWindow.postMessage({ type: DIRECTOR_COMMAND, text }, window.location.origin);
      return;
    }
    sending.current = true;
    setError("");
    setInput("");
    const content = auto && !text.includes("--confirmed") ? `${text} --confirmed` : text;
    const history: Msg[] = [...msgs, { role: "user", content, ...(publish ? { displayContent: text.split("\n\nGUI Video Studio")[0] ?? text } : {}) }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    let reply = "";
    try {
      const res = await fetch("/api/agent-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-30) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { error?: string }).error ?? `Agent error ${res.status}`);
      }
      setSource(res.headers.get("X-Agent-Source") ?? "");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue;
          const data = l.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const j = JSON.parse(data);
            const delta = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? "";
            if (delta) {
              reply += delta;
              setMsgs([...history, { role: "assistant", content: reply }]);
              publish?.({ text: reply, done: false });
            }
          } catch {
            /* partial */
          }
        }
      }
      if (auto) mediaUrls(reply).forEach((u) => addUrl(u));
      if (!reply) throw new Error("The director returned no reply. Please try again.");
      publish?.({ text: reply, done: true });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
      publish?.({ text: reply, done: true, error: (e as Error).name === "AbortError" ? "Reply stopped." : (e as Error).message });
      if (!reply) setMsgs(history);
    } finally {
      setBusy(false);
      sending.current = false;
      abort.current = null;
    }
  }

  const streaming = busy && msgs[msgs.length - 1]?.role === "assistant";
  const SUGGEST = ["15s drill teaser, rain in Port Harcourt", "Beat-synced cuts for a trap hook", "Chrome title card + 3 shot ideas"];
  if (embedded) return null;
  return (
    <>
      <button className={`aurora-agent-fab${open ? " open" : ""}`} onClick={() => setOpen((v) => !v)} aria-label="Open studio agent">
        {open ? "✕" : <><span className="aurora-agent-orb" aria-hidden /> Agent</>}
      </button>
      {open && editor && (
        <section className="aurora-agent-editor" aria-label="GUI Video Studio editor">
          <header>
            <strong>🎬 GUI Video Studio</strong>
            <a href="/studio" target="_blank" rel="noreferrer">Open full ↗</a>
            <button onClick={() => setEditor(false)} aria-label="Close editor">✕</button>
          </header>
          <iframe ref={editorFrame} src="/studio?embed=1" title="GUI Video Studio" allow="camera; microphone; clipboard-write; fullscreen" />
        </section>
      )}
      {open && (
        <aside className="aurora-agent-dock" aria-label="Studio agent chat">
          <header>
            <span className={`aurora-agent-avatar${busy ? " live" : ""}`} aria-hidden>OTM</span>
            <div className="aurora-agent-title">
              <strong>Aurora Director</strong>
              <em>
                <i className={`dot${busy ? " live" : ""}`} />
                {busy ? (streaming ? "Streaming reply…" : "Thinking…") : source === "aurora-ai" ? "Backup AI · ModelArk offline" : "Dola Seed · GLM-5 · ModelArk"}
              </em>
            </div>
            <button className={`aurora-agent-auto${editor ? " on" : ""}`} onClick={() => setEditor((v) => !v)} title="Open the GUI Video Studio editor beside the agent">
              🎬 Editor
            </button>
            <button className={`aurora-agent-auto${auto ? " on" : ""}`} onClick={toggleAuto} title="Auto mode: agent generates without asking, and results go straight onto the timeline">
              Auto {auto ? "on" : "off"}
            </button>
          </header>
          <div className="aurora-agent-log" aria-live="polite">
            {!msgs.length && (
              <div className="aurora-agent-empty">
                <p>Describe your video. The director plans shots, edits and generations — results can drop straight onto your timeline.</p>
                <div className="aurora-agent-chips">
                  {SUGGEST.map((t) => (
                    <button key={t} onClick={() => send(t)}>{t}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => {
              const last = i === msgs.length - 1;
              return (
                <div key={i} className={`aurora-agent-msg ${m.role}`}>
                  {m.role === "assistant" && !m.content && busy && last ? (
                    <span className="aurora-agent-typing" aria-label="Agent is thinking"><b /><b /><b /></span>
                  ) : (
                    <p className="min-w-0 max-w-full [overflow-wrap:anywhere]">
                      {m.displayContent ?? m.content}
                      {m.role === "assistant" && busy && last && <span className="aurora-agent-caret" aria-hidden />}
                    </p>
                  )}
                  {m.role === "assistant" &&
                    mediaUrls(m.content).map((u) => (
                      <div key={u} className="aurora-agent-media">
                        {isVideo(u) ? <video src={u} controls muted playsInline /> : <img src={u} alt="Agent result" />}
                        <button disabled={added.includes(u)} onClick={() => addUrl(u)}>
                          {added.includes(u) ? "On timeline" : "Add to timeline"}
                        </button>
                      </div>
                    ))}
                </div>
              );
            })}
            <div ref={end} />
          </div>
          {error && <p className="aurora-agent-err">{error}</p>}
          <div className="aurora-agent-input">
            <textarea
              rows={2}
              value={input}
              placeholder="Ask the director… (Enter to send, Shift+Enter for a new line)"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="aurora-agent-actions">
              <button className="aurora-agent-clear" onClick={() => setMsgs([])} disabled={busy}>New chat</button>
              {busy ? (
                <button className="aurora-agent-send stop" onClick={() => abort.current?.abort()} aria-label="Stop reply">■</button>
              ) : (
                <button className="aurora-agent-send" onClick={() => send()} disabled={!input.trim()} aria-label="Send">↑</button>
              )}
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
