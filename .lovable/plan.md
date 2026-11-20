# Video Agent: Seedream storyboard first, then Seedance clips

The Video Agent (Studio, Codex mode) already has an early version of this flow. This plan finishes it so every video goes through a reviewed storyboard before any clip is generated.

## What you'll see
1. **Describe the video** in the Agent chat (song, mood, length, your photos as identity references).
2. **Shot plan**: the Agent replies with a numbered shot list (prompt, duration, camera move) you can edit, reorder, add or delete before spending anything.
3. **Storyboard frames (Seedream 4.5)**: one still per shot, shown as a grid of cards. Each card has Approve, Redo frame, and Edit prompt. Your reference photos keep your face consistent.
4. **Clips (Seedance 2.5)**: only approved frames become clips. The button stays locked until every shot is approved. Cost in Aura is shown before you confirm.
5. **Timeline**: finished clips drop onto the shared multi-track timeline in shot order, ready to cut with the existing editor.
6. If a frame or clip fails, that shot shows the error and its Aura is refunded. Nothing switches to another model silently, and the Agent never says "done" while shots are missing.

## Saved progress
The shot plan, frames, approvals and clips save with your current Studio session, so a refresh does not lose the storyboard.

## Not included
- No paid test renders unless you ask (stays within your $6 test cap).
- The Studio look and tools stay exactly as they are; only the storyboard panel is added or upgraded.

## Technical details
- `src/lib/guy/storyboard-production.ts`: add shot states (`planned | framing | framed | approved | rendering | done | failed`), helpers for approval gating, cost estimate, and ordering into timeline items.
- `src/routes/api/guy/crew-agent.ts`: storyboard schema adds camera move and reference-use; server rebuilds history from stored session messages instead of trusting client assistant turns.
- `src/features/guy-studio/GuyStudio.tsx`: replace the two-button panel with a shot-card grid (edit/redo/approve per shot), per-shot generation calls using `STORYBOARD_IMAGE_ENGINE` / `STORYBOARD_VIDEO_ENGINE`, identity refs passed into Seedream, results appended through existing TimelineDoc events; board stored in the GUI session document.
- Generation keeps existing credit reserve/refund paths; no fallback engines.
- Tests in `storyboard-production.test.ts`: motion blocked until all shots approved; failed shot never counted complete; estimate equals sum of Seedance per-second prices; timeline order matches shot order.
- Verify in the browser signed in: plan appears, cards editable, clip button locked until approval (no paid render).
