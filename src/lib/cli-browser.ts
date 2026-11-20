export function parseBrowserCommand(raw: string) {
  const words: string[] = Array.from(raw.trim().match(/"[^"]*"|'[^']*'|\S+/g) ?? []);
  const command = words[0] === "aurora" ? words[1] ?? "help" : words[0] ?? "help";
  const flag = (name: string) => { const index = words.indexOf(`--${name}`); return index >= 0 ? words[index + 1]?.replace(/^["']|["']$/g, "") : undefined; };
  return { command, kind: flag("kind") ?? (command === "video" ? "video" : command === "lipsync" ? "lipsync" : "image"), seconds: flag("seconds") ?? "5", dryRun: words.includes("--dry-run") };
}