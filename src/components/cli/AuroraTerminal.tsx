import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { parseBrowserCommand } from "@/lib/cli-browser";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "@tanstack/react-router";

type Line = { kind: "in" | "out" | "ok" | "err"; text: string };

const BOOT: Line[] = [{ kind: "out", text: "Aurora terminal — account and live quote commands ready" }];

function runCommand(raw: string): Line[] {
  const cmd = raw.trim();
  if (!cmd) return [];
  const out: Line[] = [{ kind: "in", text: cmd }];
  const [head, ...rest] = cmd.split(/\s+/);
  const args = rest.join(" ");
  if (head === "help") {
    out.push({
      kind: "out",
      text: 'commands: login · whoami · estimate --kind video --seconds 5 · generate --prompt "..." [--dry-run] · video · lipsync · clear',
    });
    return out;
  }
  if (head === "clear") return [];
  const isAurora = head === "aurora";
  if (!isAurora && !["login", "whoami", "estimate", "generate", "video", "lipsync"].includes(head)) {
    out.push({ kind: "err", text: `command not found: ${head}` });
    return out;
  }
  const sub = isAurora ? rest[0] : head;
  const tail = isAurora ? rest.slice(1).join(" ") : args;
  if (["generate", "video", "lipsync"].includes(sub ?? "")) {
    out.push({ kind: "out", text: "No render started. Use the installed Aurora CLI for file output, or open Studio to review the price and generate." });
  } else {
    out.push({ kind: "err", text: `unknown subcommand: ${sub ?? "(none)"}` });
  }
  return out;
}

type AuroraTerminalProps = {
  /** Tailwind height utility for the scrollable output area. */
  heightClass?: string;
  className?: string;
  title?: string;
};

/**
 * The interactive in-browser Aurora CLI. Self-contained: owns its own command
 * state, scroll-back history and input handling, so it can be dropped into both
 * the landing teaser and the full-size standalone CLI page unchanged.
 */
export function AuroraTerminal({
  heightClass = "h-[320px]",
  className,
  title = "aurora-cli — live",
}: AuroraTerminalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [working, setWorking] = useState(false);
  const [lines, setLines] = useState<Line[]>(BOOT);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState<number>(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const submit = async (raw: string) => {
    if (working) return;
    if (raw.trim() === "clear") {
      setLines(BOOT);
      return;
    }
    const parsed = parseBrowserCommand(raw);
    setWorking(true);
    try {
      if (parsed.command === "login") { if (user) setLines((prev) => [...prev, { kind: "in", text: raw }, { kind: "ok", text: "Your Aurora account is already signed in." }]); else await navigate({ to: "/auth", search: { next: "/cli" } }); }
      else if (parsed.command === "whoami") {
        if (!user) throw new Error("Sign in to read your account balance.");
        const response = await fetch("/api/balance");
        if (!response.ok) throw new Error("Could not read your balance.");
        const data = await response.json() as { creditsAvailable: number };
        setLines((prev) => [...prev, { kind: "in", text: raw }, { kind: "ok", text: `${data.creditsAvailable} Aura available · signed-in account` }]);
      } else if (parsed.command === "estimate" || parsed.dryRun) {
        const query = new URLSearchParams({ kind: parsed.kind, duration: parsed.seconds });
        const response = await fetch(`/api/estimate?${query}`);
        const data = await response.json() as { credits?: number; total?: number; quote?: { total?: number }; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Quote unavailable.");
        const total = data.credits ?? data.total ?? data.quote?.total;
        if (typeof total !== "number") throw new Error("Quote did not include an Aura price.");
        setLines((prev) => [...prev, { kind: "in", text: raw }, { kind: "ok", text: `Live estimate: ${total} Aura · no generation started` }]);
      } else setLines((prev) => [...prev, ...runCommand(raw)]);
    } catch (error) { setLines((prev) => [...prev, { kind: "err", text: error instanceof Error ? error.message : "Command failed" }]); }
    finally { setWorking(false); }
    if (raw.trim()) setHistory((h) => [...h, raw]);
    setHIdx(-1);
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={cn(
        "overflow-hidden rounded-2xl border border-white/12 bg-black/70 shadow-2xl shadow-cyan-500/10 cursor-text",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-yellow-300" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
        </div>
        <span className="font-mono text-[11px] text-white/45">{title}</span>
      </div>
      <div
        ref={scrollRef}
        className={cn(
          "overflow-y-auto p-4 font-mono text-xs text-white/85 md:p-6 md:text-[13px] leading-6",
          heightClass,
        )}
      >
        {lines.map((l, i) => (
          <div
            key={i}
            className={
              l.kind === "in"
                ? "text-white"
                : l.kind === "ok"
                  ? "text-emerald-300"
                  : l.kind === "err"
                    ? "text-rose-300"
                    : "text-white/70"
            }
          >
            {l.kind === "in" ? (
              <>
                <span className="text-cyan-300">$</span> {l.text}
              </>
            ) : (
              l.text
            )}
          </div>
        ))}
        <div className="flex items-center gap-2 pt-1">
          <span className="text-cyan-300">$</span>
          <input
            ref={inputRef}
            aria-label="Terminal command"
            disabled={working}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void submit(input);
                setInput("");
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (!history.length) return;
                const i = hIdx < 0 ? history.length - 1 : Math.max(0, hIdx - 1);
                setHIdx(i);
                setInput(history[i] ?? "");
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                if (hIdx < 0) return;
                const i = hIdx + 1;
                if (i >= history.length) {
                  setHIdx(-1);
                  setInput("");
                } else {
                  setHIdx(i);
                  setInput(history[i] ?? "");
                }
              }
            }}
            spellCheck={false}
            autoComplete="off"
            placeholder='try: aurora generate --prompt "neon street" --out shot.png'
            className="flex-1 bg-transparent outline-none placeholder:text-white/30"
          />
        </div>
      </div>
    </div>
  );
}
