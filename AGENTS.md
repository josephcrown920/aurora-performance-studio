<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Reuse the Creative Studio `MultiTrackTimeline` and `LayersEditor` for music-video editing so manual and Codex-directed cuts share one editor system.
- Studio Canvas imports the original Remix of FlowAurora screen inside the GuyStudio feature boundary; keep its graph/notebook account-scoped and adapt tools to Aurora services without importing another project's auth or backend. Preserve the existing editor session and Layers/Lagos40 timelines.
- Studio mounts the complete GUI Video Editor in the existing GuyStudio feature boundary; preserve its original editor state and scoped styling while retaining Aurora service adapters, because the creator requires source fidelity rather than a simplified recreation.
- Director’s Room opens on the graph with optional inspector and Director panels; its Layers link opens the native /layers studio rather than the decorative shot-stack panel.
- Perform Anywhere uses the existing owner-scoped Build Your Scene draft for scene references, phone recording, and final-render previews so the compact strip reflects the actual workflow.
- Get Ready With Me is a Perform Anywhere experience using the same owner-scoped source draft and authenticated motion/reskin services; source clip length must not imply unsupported output duration.
- Keep the agent editor's layers and multi-track timeline synchronized; imported local media uses temporary browser URLs and needs reimport after refresh.
- Drive the Video Agent program monitor from the shared timeline document and source offsets, not a separate playlist; this keeps scrub/playback aligned with manual and agent edits.
- Store completed music-video scenes in each creator's private studio storage and resolve library watch pages from that creator's path; this prevents one creator from watching another's scene by guessing an ID.
- Keep Aurora Command Center statuses evidence-derived: only recorded successful workflow checks may produce PROVEN; this prevents UI-only claims from passing launch gates.
- Keep one shared Aurora Director implementation with skills, workflows, and providers beneath it; duplicate feature-specific directors create drift and are not separate agents.
- Keep Canvas reference roles and briefs in owner-scoped Canvas context; motion tests must reject unsupported depth conditioning rather than silently dropping it.
- Keep the Expo Android app and side apps under `artifacts/`, outside the web app's source; the root .easignore uploads only `artifacts/aurora-mobile` to EAS so the web bun.lock never reaches the mobile builder.

- Keep the native Layers image studio scoped to its feature and reuse authenticated credit-reserved generation, owner-scoped private Layers storage, and the existing TimelineDoc events; this avoids external session forwarding and competing video editors.
- /studio and /studio?mode=edit open the complete GUI Video Editor in editing mode; Codex remains at ?mode=codex, and Home, Canvas Director and PerformAnywhereWorkspace retain their existing paths so approved workflows cannot drift.

- /layers opens GuyStudio in Layers mode with the same LayerStudio and asset callback as Studio; this preserves the original Remix appearance and one editor session rather than embedding or substituting another app.
- Luxury Interior's three-reference presentation lives in PerformanceVariantWorkflow and Layers' visual entry lives in LayerStudio; keeping both inside their existing feature boundaries preserves account drafts and editor handoffs.
- Feature covers resolve Admin overrides through SiteImagesProvider, including cross-tab refresh and reset; this keeps one live photo/video control path.
- Agent production requires reviewed storyboard frames before motion and stops on provider failure; separate approval phases prevent silent paid batches and false completion claims.
- External mastering job IDs are owner-scoped in external_master_jobs; signed-in status requests cannot inspect another customer's track.
- Select Nitro's target from the deployment environment, preserving Lovable's Worker build and Vercel's server adapter instead of serving SSR output as static files.

- Identity contract: src/lib/identity/contract.ts is the single identity rule set; /api/guy/image and video face swap enforce it server-side so UI cannot bypass it.
- Preserve PureMix's upstream Python engine under artifacts/puremix-original; it requires a separate Python-capable worker for hosted mastering, never a subprocess inside a web server function.
- GUI editor sessions use owner-protected video_studio_projects with a GUI-tagged context entry; this preserves source session behavior without a competing session table.
- StudioModeDock owns visual mode navigation and only changes GuyStudio mode; keeping editor state in GuyStudio prevents previews from resetting the editing session.
- Free notebook motion setup must run a hardware-only preflight before credentials or model downloads; match the existing MimicMotion setup limits and never combine separate GPUs' memory or treat hardware readiness as render proof.
- Editor conversation caches are keyed by account and GUI session, with full messages also in the existing session document; this prevents cross-project chat mixing.
- Kie driving-video requests dispatch to motion control, never image-to-video, and reject unsupported depth or ending frames; the only prompt-only motion choice (MiniMax) is labelled as ignoring the video and never receives it, so reference inputs are never silently lost.
- Perform Anywhere ends with the shared LipSyncStudioEmbed from the Lip Sync Studio, not a separate finishing form, so both surfaces keep the same engines and pricing.
- Admin accounts (user_roles admin) bypass Aura charges inside the reserve/release/deduct database functions, so every generation path is free for admins without per-feature checks.
- Passkey (Face ID) origins list Aurora's Lovable hosts explicitly in webauthn-origins; passkeys bind to the exact host, so a missing host silently breaks Face ID sign-in there.
- Non-public /api/* server routes call requireApiUser (api-auth.server); the browser fetch wrapper in src/lib/api-fetch-auth.ts attaches the bearer token automatically, so new routes stay protected without per-caller changes.
- Settings sign-out uses auth-sign-out to cancel protected queries, clear their cache and replace navigation with /auth; this prevents stale account data and misleading success on sign-out failure.
- Validate visual media through the shared browser-only media-input helpers before storage writes; failed decoding must preserve existing references.
- Soul reference previews use owner-keyed signed storage reads, and partial upload batches always refresh the existing character; no frontend-only reference deletion is allowed.
- Mount Ads creative-export queries only when that panel opens; the public planning form must not redirect visitors through hidden authenticated content.
- Treat bare /studio and ?mode=edit as the same editor instance; a default cover screen must not hide native effects or reset the editing session.
- Visual Studio owns an account-scoped browser draft and reference cache, and submits only through the existing quote/orchestrate credit-reserved API; this preserves billing, admin rules and preview approval without a competing editor or unbilled provider proxy.
- Visual Studio canvas grouping and summaries live in a pure graph module using the existing document validators and pricing; this keeps additional editing surfaces aligned without changing the document schema.
- Visual Studio's map and inspector edit the same owner-scoped document; map positions are saved per account and generation remains behind the existing quote/approval flow, avoiding a second workflow.
- Auth bootstrap subscribes before its initial read and rejects stale reads after auth events or unmount; returning-session and fresh-session safety timers are separate so delayed reads cannot overwrite sign-in or sign-out.
- /video-agent mounts Aurora Imagine, with the existing conversational director retained at /video-agent-classic; presets prepare video prompts without starting paid jobs.
- Shared MCP navigation opens /connect, not the protocol-only /mcp endpoint, so creators reach the existing setup and key controls.
- Agentic Ads extends the existing planning form with validated deterministic drafts and configuration-only tracking; live ads transports stay unavailable until verified account connections exist, so forecasts never become metrics and no write can bypass approval.
- Ads planning skills review the same validated campaign brief and targeting selections; Pixel/CAPI intent remains configuration-only and traffic forecasts reuse existing planner assumptions, so optimization recommendations cannot manufacture conversion receipt or automatically change spend.
- Computer Use lives in shared CreativeChat and uses authenticated single-request Browserless offline pages on a fixed public-documentation allowlist; all remote network requests, scripts, forms, credentials and sensitive actions are blocked, so missing isolation or credentials never becomes unrestricted browser access.
