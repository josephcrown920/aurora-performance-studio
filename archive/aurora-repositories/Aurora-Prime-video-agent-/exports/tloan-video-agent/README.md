# Tloan Video Agent ZIP Export

This portable ZIP bundle contains the core Aurora/Tloan Video Agent surface and the newest video/agent-creation skill context added during the last 30 days (as of 2026-07-13). It is packaged as a ZIP export for easy extraction, portability, and reuse across host environments.

## Included files

- `src/components/canvas/AuroraAgentPanel.tsx` — the Video Agent panel UI, visual-style selector, cinematic mode toggle, skill chips, storyboard rendering, and canvas handoff.
- `supabase/migrations/20260713170000_agent_skills_memory.sql` — database fields for agent skill invocation metadata and structured brand memory.
- `install.md` — HeyGen agent skill installation and authentication guide for avatar, video, and translation skills.
- `.agents/memory/heygen-api-credit-pool.md` — operational note for HeyGen API credit failures during avatar/video-agent calls.
- `.agents/memory/xai-grok-video.md` — operational contract for xAI Grok Imagine Video in Aurora's UGC/video pipeline.

## Rebuild plan for hosting elsewhere

1. Start a clean host/repo and extract this ZIP bundle (`tloan-video-agent.zip`) copying the files into the matching paths.
2. Install the HeyGen skills from `install.md` (`heygen-avatar`, `heygen-video`, and optionally `heygen-translate`).
3. Apply the Supabase migration before enabling persisted skill chips or brand memory.
4. Wire the host app to compatible server functions for `chatWithAuroraAgent`, `listAgentChat`, `clearAgentChat`, and `deleteAgentMemory`.
5. Add provider secrets outside the repo (`HEYGEN_API_KEY`, `XAI_API_KEY`, and any Aurora backend keys) through the host's secret manager.
6. Harden and test the hosted agent, then copy the improved files back into this repo.

## Export boundary

This is not a full Aurora app export. It is deliberately packaged as a focused, portable ZIP export, excluding unrelated templates, generated media, mobile artifacts, and broad agent memory. The goal is a small portable bundle for making the Tloan Video Agent solid elsewhere and re-importing it later.
