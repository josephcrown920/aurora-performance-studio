import { createFileRoute, Link } from "@tanstack/react-router";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { Plus, Play, Pause, SkipForward, SkipBack, ArrowUpRight, ChevronDown, Sparkles, Palette, Film, Wand2, Mic, Music2, Brush, Megaphone, UserCircle2, Workflow, Layers, Flame, Clapperboard, Check, Download, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { HiddenBadge, useFeatureVisibility } from "@/components/FeatureVisibilityProvider";
import { featureKeyForRoute, type FeatureKey } from "@/lib/feature-visibility";
import { lazy, Suspense, useCallback, useState, useEffect, useRef, type ReactNode } from "react";
import { track } from "@/lib/tracking";
import { EditableCopy } from "@/components/EditableCopy";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { DemoMedia } from "@/components/visual/DemoMedia";
import { OutputGallery } from "@/components/visual/OutputGallery";
import { ScrollReveal } from "@/components/visual/ScrollReveal";
import { EditableStaggeredHeadline } from "@/components/visual/EditableStaggeredHeadline";
import { DEMO_ASSETS } from "@/lib/demo-assets";
import { LANDING_IMAGE_SRCSET } from "@/lib/landing-image-manifest";
import { TOOL_DIRECTORY } from "@/lib/tool-directory";
import {
  COST_TIKTOK_REMIX_CUT,
  COST_UGC_AD,
  computeCost,
  lipsyncEngineCost,
  ONBOARDING_BONUS_AURA,
} from "@/lib/pricing";

const PROOF_REELS = [
  { label: "Artist Performance", src: "/__l5e/assets-v1/3b471d8b-1c44-4d0d-9848-651cd5b67cd7/artist-performance-demo_1080p.mp4" },
  { label: "Perform Anywhere", src: "/__l5e/assets-v1/f8388914-80b3-4566-b6f9-3aa204eb2148/perform-anywhere-demo_1080p.mp4" },
  { label: "Motion Reference", src: "/__l5e/assets-v1/115da10a-8510-4232-9bf2-3badfcda4d85/motion-reference-demo_1080p.mp4" },
] as const;

function ProofReelPlayer() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const ratio = 1382 / 1080;
  const [clipRatio, setClipRatio] = useState(ratio);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const next = () => { setPlaying(false); setIndex(i => (i + 1) % PROOF_REELS.length); };

  // Only start when the showcase is visible; muted inline playback is required by iOS.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !soundOn;
    if (!visible) { video.pause(); setPlaying(false); return; }
    const attempt = () => { void video.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); };
    attempt();
    video.addEventListener("canplay", attempt);
    return () => video.removeEventListener("canplay", attempt);
  }, [index, visible, soundOn]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = soundOn;
    setSoundOn(!soundOn);
    void video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  // The frame takes the clip's own shape (capped to the screen height) so the whole
  // video fills it with no empty sides; the title and controls sit below the box.
  const shape = clipRatio || ratio;
  return <div ref={containerRef} className="mx-auto w-full">
    <div className="relative mx-auto overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_24px_80px_-30px_rgba(139,92,246,0.55)]" style={{ aspectRatio: String(shape), width: `min(100%, calc(75vh * ${shape}))` }}>
      <video key={PROOF_REELS[index].src} ref={videoRef} src={PROOF_REELS[index].src}
        autoPlay muted playsInline preload="auto" disablePictureInPicture
        onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setClipRatio(v.videoWidth / v.videoHeight); }}
        onEnded={next} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover" aria-label={PROOF_REELS[index].label} />
      {!playing && <button type="button" onClick={() => { void videoRef.current?.play().then(() => setPlaying(true)).catch(() => {}); }}
        className="absolute inset-0 z-10 grid place-items-center bg-black/15 text-white" aria-label="Play showcase video">
        <span className="rounded-full bg-black/60 px-6 py-4 text-lg font-semibold backdrop-blur-sm">▶ Play</span>
      </button>}
    </div>
    <div className="mx-auto mt-3 flex max-w-xl flex-wrap items-center justify-between gap-2 px-1 text-xs text-white">
      <span className="font-semibold">{PROOF_REELS[index].label}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={toggleSound} className="rounded-full border border-white/20 px-3 py-2" aria-label={soundOn ? "Mute showcase" : "Enable showcase sound"}>{soundOn ? "Mute" : "Enable sound"}</button>
        <button type="button" onClick={next} className="rounded-full border border-white/20 px-3 py-2">Next video</button>
      </div>
    </div>
  </div>;
}

const PRICE_IMAGE = computeCost({ features: ["image"] }).total;
const PRICE_MOTION = computeCost({ features: ["motion"] }).total;
const PRICE_PERFORMANCE = computeCost({
  features: ["video", "motion"],
  model: "seedance-2.0-fast",
}).total;
const PRICE_VIDEO_AGENT = computeCost({
  features: ["video"],
  model: "heygen/video-agent",
}).total;
const PRICE_AVATAR = lipsyncEngineCost("heygen-photo");

// Below-fold sections — lazy-loaded so the landing page hero ships without
// pulling in framer-motion, spin-engine, server-fn hooks, and media assets.
const BalloonLipsync = lazy(() =>
  import("@/components/landing/BalloonLipsync").then((m) => ({ default: m.BalloonLipsync })),
);
const CliSection = lazy(() =>
  import("@/components/landing/CliSection").then((m) => ({ default: m.CliSection })),
);

const PhotoStrip = lazy(() =>
  import("@/components/landing/PhotoStrip").then((m) => ({ default: m.PhotoStrip })),
);
const UGCAdsSection = lazy(() =>
  import("@/components/landing/UGCAdsSection").then((m) => ({ default: m.UGCAdsSection })),
);

const ModelSpotlight = lazy(() =>
  import("@/components/landing/ModelSpotlight").then((m) => ({ default: m.ModelSpotlight })),
);
const StudioWorldsShowcase = lazy(() =>
  import("@/components/landing/StudioWorldsShowcase").then((m) => ({ default: m.StudioWorldsShowcase })),
);
const IntroAnimation = lazy(() =>
  import("@/components/landing/IntroAnimation").then((m) => ({ default: m.IntroAnimation })),
);
const AdminLandingEditor = lazy(() =>
  import("@/components/AdminLandingEditor").then((m) => ({ default: m.AdminLandingEditor })),
);
const PricingSection = lazy(() =>
  import("@/components/landing/PricingSection").then((m) => ({ default: m.PricingSection })),
);
const HeroContactForm = lazy(() =>
  import("@/components/landing/HeroContactForm").then((m) => ({ default: m.HeroContactForm })),
);
const ServicesGrid = lazy(() =>
  import("@/components/landing/ServicesGrid").then((m) => ({ default: m.ServicesGrid })),
);
const FinalCTA = lazy(() =>
  import("@/components/landing/FinalCTA").then((m) => ({ default: m.FinalCTA })),
);
const CollaboratorsStrip = lazy(() =>
  import("@/components/landing/CollaboratorsStrip").then((m) => ({ default: m.CollaboratorsStrip })),
);

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aurora — Perform Anywhere & Video Studio" },
      { name: "description", content: "Create performance worlds, direct scenes and edit videos with Aurora." },
      { property: "og:title", content: "Aurora — Perform Anywhere & Video Studio" },
      { property: "og:description", content: "Performance worlds, character references and a complete video studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: CANONICAL_ORIGIN },
    ],
    links: [
      { rel: "canonical", href: CANONICAL_ORIGIN },
      // Preload the first hero slide's WebP variants so the LCP image starts
      // downloading before the component tree renders. href is required —
      // TanStack's head serializer drops <link> entries without one — and
      // doubles as the fallback for browsers that ignore imagesrcset.
      {
        rel: "preload",
        as: "image",
        href: "/hero/hero-direct-identity.w928.webp",
        imageSrcSet: LANDING_IMAGE_SRCSET["/__l5e/assets-v1/84d9d0f6-c8f4-49de-9965-8bea94d27fff/hero-direct-identity.png"],
        imageSizes: "100vw",
        fetchPriority: "high",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Who owns the rights to what I generate?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "You do. Every generation on Aurora is 100% owned by the artist who created it. Commercial rights are included on Creator and Pro plans from the first export.",
              },
            },
            {
              "@type": "Question",
              name: "What is the difference between Creator and Pro?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Creator ($25/month) gives you clean exports, full video access, and 1,000 Aura per month — enough for regular creators. Pro ($79/month) adds priority rendering, the highest-quality models, 5,000 Aura per month, and full commercial use rights.",
              },
            },
            {
              "@type": "Question",
              name: "Is Aurora training on my uploads?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. Aurora runs a closed-loop model. Your references and prompts are never used for training unless you explicitly opt in to a private model for your project.",
              },
            },
            {
              "@type": "Question",
              name: "Can I export 4K stills and video?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Creator and Pro plans include full-resolution exports for music-video backgrounds, tour visuals, and DSP canvas loops. Pro unlocks priority rendering and the highest-quality models.",
              },
            },
            {
              "@type": "Question",
              name: "Do I need any design or prompting experience?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. Aurora is a director-first interface — describe the shoot in plain language and drop references. It handles the technical craft.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: LandingPage,
});

const HERO_SLIDES: ReadonlyArray<{
  src: string;
  /** Tailwind object-position class for subjects that aren't centred in the
   *  photo — keeps them in frame when narrow viewports crop the sides. */
  focus?: string;
  eyebrow: string;
  badge?: string;
  /** Optional looping demo clip shown instead of the still. */
  video?: string;
  headline: string;
  sub: string;
  cta: string;
  ctaTo: string;
  refPrompt: string;
}> = [
  {
    src: "/__l5e/assets-v1/7af8c755-390e-4b97-a2aa-ee916ac85b53/hero-2.png",
    video: "/__l5e/assets-v1/3b471d8b-1c44-4d0d-9848-651cd5b67cd7/artist-performance-demo_1080p.mp4",
    eyebrow: "Welcome to Aurora · Built for music artists",
    badge: "★ TikTok30",
    headline: "Go viral on TikTok in 30 seconds.",
    sub: "Lip-sync, beat-synced visuals and 30 scroll-stopping TikToks from one performance — built to hook viewers in the first second.",
    cta: "Start free — 5 Aura →",
    ctaTo: "/spin",
    refPrompt: "Scroll-stopping TikTok performance visual, bold styling, high-contrast color pop",
  },
  {
    src: "/__l5e/assets-v1/84d9d0f6-c8f4-49de-9965-8bea94d27fff/hero-direct-identity.png",
    // The subject sits flush against the photo's right edge, so a centred
    // object-cover crop on tall phone viewports slices the face in half.
    focus: "object-right",
    eyebrow: "By Artists, for Artists",
    headline: "Direct Your Visual Identity.",
    sub: "The AI performance studio built by artists, for artists. Drop your references, direct the shoot in plain language, and ship studio-grade covers, promo, and cinematic performance reels — in seconds, not weeks.",
    cta: "Explore the studio →",
    ctaTo: "/studio",
    refPrompt: "Studio-grade artist portrait, dramatic red and blue stage lighting, cinematic film grain",
  },
  {
    src: "/__l5e/assets-v1/5486a6d0-288b-40a6-bbbc-5dde786b3160/hero-perform-anywhere.png",
    video: "/__l5e/assets-v1/f8388914-80b3-4566-b6f9-3aa204eb2148/perform-anywhere-demo_1080p.mp4",
    eyebrow: "Flagship Feature",
    badge: "★ Pro",
    headline: "Perform Anywhere.",
    sub: "Stop renting studios, hiring crews, and waiting weeks for edits. Record yourself for 30 seconds on your iPhone — Aurora transforms your performance into cinematic music videos and visuals that look like they were directed by a major production team.",
    cta: "Try Perform Anywhere →",
    ctaTo: "/motion",
    refPrompt: "Cinematic performance scene, moody concert lighting, 35mm film still",
  },
  {
    src: "/__l5e/assets-v1/7af8c755-390e-4b97-a2aa-ee916ac85b53/hero-2.png",
    eyebrow: "TikTok 30",
    badge: "★ Pro",
    headline: "Go Viral On TikTok In 30 Seconds.",
    sub: "Turn one idea into an entire month of scroll-stopping content. Aurora creates 30 unique TikToks, lyric videos, teasers, cover reveals, reels, and promo posts ready to publish.",
    cta: "TikTok 30 →",
    ctaTo: "/spin",
    refPrompt: "Scroll-stopping social promo visual, bold styling, high-contrast color pop",
  },
  {
    src: "/__l5e/assets-v1/1402c3bc-5115-43ad-b10b-4a28f1350a37/hero-colors.png",
    video: "/__l5e/assets-v1/115da10a-8510-4232-9bf2-3badfcda4d85/motion-reference-demo_1080p.mp4",
    focus: "object-[70%_center]",
    eyebrow: "Colors Studio",
    badge: "★ Pro",
    headline: "One Performance. Unlimited Visual Worlds.",
    sub: "Record one 30-second performance. Aurora rebuilds it into endless cinematic stages, lighting styles, outfits, moods and color worlds ready for every release.",
    cta: "Explore Colors Studio →",
    ctaTo: "/colors",
    refPrompt: "Colors show performance set, saturated monochrome backdrop, editorial styling",
  },
  {
    src: "/__l5e/assets-v1/cc1e6f97-8da2-4e54-bf68-8a7b60435bf5/hero-7.png",
    focus: "object-[75%_center]",
    eyebrow: "Press Ready",
    badge: "★ Pro",
    headline: "Look Like The Biggest Artist In Your City.",
    sub: "Create magazine-quality press photos, tour posters, album covers, and promotional visuals in minutes—not weeks.",
    cta: "Create Press Photos →",
    ctaTo: "/studio",
    refPrompt: "Magazine-quality press photo, editorial lighting, tour poster energy",
  },
];

const FEATURED_TOOLS: ReadonlyArray<{
  label: string;
  desc: string;
  to: string;
  icon: LucideIcon;
  price: string;
  /** Gateable feature backing this tile (artist-only mode hides it). */
  feature?: FeatureKey;
}> = [
  {
    label: "Motion Control",
    desc: "Transfer your real 30-second performance into any AI scene.",
    to: "/motion",
    icon: Wand2,
    price: `From ${PRICE_MOTION} Aura`,
  },
  {
    label: "Perform Anywhere",
    desc: "Phone performance + avatar + outfit + scene → cinematic video, anywhere.",
    to: "/perform-anywhere",
    icon: Film,
    price: `From ${PRICE_PERFORMANCE} Aura`,
  },
  {
    label: "Colors Performance Sessions",
    desc: "Direct your palette across cyc, indoor and rooftop performance sets.",
    to: "/colors",
    icon: Palette,
    price: `From ${PRICE_IMAGE} Aura`,
  },
  {
    label: "Get Ready With Me",
    desc: "Outfit swap talking GRWM reels straight from a single selfie.",
    to: "/studio",
    icon: UserCircle2,
    price: `From ${COST_UGC_AD} Aura`,
    feature: "grwm",
  },
  {
    label: "TikTok30 UGC Factory",
    desc: "Create 30 campaign posts, animate any result, or send it to Motion Control.",
    to: "/spin",
    icon: Flame,
    price: `${COST_TIKTOK_REMIX_CUT} Aura`,
    feature: "spin",
  },
  {
    label: "Talking Avatar Studio",
    desc: "Write the script, choose the face and voice, then generate a camera-ready avatar video.",
    to: "/avatar",
    icon: UserCircle2,
    price: `From ${PRICE_AVATAR} Aura`,
    feature: "talking-avatars",
  },
];

// Silence unused-import warnings for icons kept for future use
((_: unknown) => _)([Mic, Music2, Brush, Megaphone, Workflow, Layers, Clapperboard]);

const TICKER_ITEMS = [
  "Go viral in 30 seconds",
  "$50K look · zero crew",
  "30s phone clip → cinematic reel",
  "10 hours saved every week",
  "1,000+ artists scaled",
  "No crew · No studio",
  "Phone recording → music video",
  "Director's chair · your phone",
];

const FAQS = [
  {
    q: "Who owns the rights to what I generate?",
    a: "You do. Every generation on Aurora is 100% owned by the artist who created it. Commercial rights are included on Creator and Pro plans from the first export.",
  },
  {
    q: "What's the difference between Creator and Pro?",
    a: "Creator ($25/month) gives you clean exports, full video access, and 1,000 Aura per month — enough for regular creators. Pro ($79/month) adds priority rendering, the highest-quality models, 5,000 Aura per month, and full commercial use rights.",
  },
  {
    q: "Is Aurora training on my uploads?",
    a: "No. Aurora runs a closed-loop model. Your references and prompts are never used for training unless you explicitly opt in to a private model for your project.",
  },
  {
    q: "Can I export 4K stills and video?",
    a: "Yes. Creator and Pro plans include full-resolution exports for music-video backgrounds, tour visuals, and DSP canvas loops. Pro unlocks priority rendering and the highest-quality models.",
  },
  {
    q: "Do I need any design or prompting experience?",
    a: "No. Aurora is a director-first interface — describe the shoot in plain language and drop references. It handles the technical craft.",
  },
];

const INTRO_SEEN_KEY = "aurora_intro_seen";

function shouldShowIntro() {
  if (typeof window === "undefined") return false;

  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) !== "1";
  } catch {
    return true;
  }
}

function usePwaInstall() {
  const promptRef = useRef<Event & { prompt: () => Promise<void> } | null>(null);
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      promptRef.current = e as Event & { prompt: () => Promise<void> };
      setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!promptRef.current) return;
    await promptRef.current.prompt();
    promptRef.current = null;
    setCanInstall(false);
  };

  return { canInstall, install };
}

function LandingPage() {
  const { user } = useAuth();
  const ctaTo = user ? "/studio" : "/auth";
  const { canInstall, install } = usePwaInstall();
  const { showFeature } = useFeatureVisibility();

  // Artist-only gating: drop hero slides / tool tiles / directory rows whose
  // backing feature is hidden for this viewer (admins keep everything).
  const heroSlides = HERO_SLIDES.filter((s) => showFeature(featureKeyForRoute(s.ctaTo)));
  const featuredTools = FEATURED_TOOLS.filter((t) => showFeature(t.feature ?? featureKeyForRoute(t.to)));
  const toolDirectory = TOOL_DIRECTORY.filter((t) => showFeature(featureKeyForRoute(t.to)));

  // Start hidden so SSR and the client's first render agree; reading
  // localStorage in the useState initializer causes a hydration mismatch
  // (server renders no intro, client renders the dialog).
  const [introVisible, setIntroVisible] = useState(false);
  useEffect(() => {
    if (shouldShowIntro()) setIntroVisible(true);
  }, []);
  const [slideIdx, setSlideIdx] = useState(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const slideCount = heroSlides.length;
  // Autoplay runs every 10s and can be paused/stepped with the hero controls.
  const [slidesPlaying, setSlidesPlaying] = useState(true);
  const goToNextSlide = useCallback(() => {
    setSlideIdx((i) => (slideCount === 0 ? 0 : (i + 1) % slideCount));
  }, [slideCount]);
  const goToPrevSlide = useCallback(() => {
    setSlideIdx((i) => (slideCount === 0 ? 0 : (i - 1 + slideCount) % slideCount));
  }, [slideCount]);
  useEffect(() => {
    if (introVisible || slideCount === 0 || !slidesPlaying) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slideCount), 10000);
    return () => clearInterval(t);
  }, [introVisible, slideCount, slidesPlaying]);
  // Keep the index in range when the slide list shrinks after the live
  // visibility state arrives.
  useEffect(() => {
    if (slideCount > 0 && slideIdx >= slideCount) setSlideIdx(0);
  }, [slideCount, slideIdx]);

  useEffect(() => {
    if (!introVisible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [introVisible]);

  const handleIntroDone = useCallback(() => {
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // The overlay still closes when storage is unavailable.
    }
    setIntroVisible(false);
  }, []);

  return (
    // `relative` makes this page the containing block for the absolute nav
    // below. Without it the nav resolved against whichever ancestor happened
    // to be positioned/transformed (the route-transition wrapper), and a
    // collapsed negative margin on the hero dragged it above the viewport —
    // the landing had no visible logo, Sign in, or Start creating at all.
    <div className="relative min-h-screen bg-zinc-950 text-zinc-100 font-display antialiased selection:bg-[#8b5cf6] selection:text-white">
      <Suspense fallback={null}>{introVisible && <IntroAnimation onDone={handleIntroDone} />}</Suspense>

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav aria-label="Primary" className="landing-nav absolute inset-x-0 top-0 z-40 w-full">
        <div className="flex h-14 items-center justify-between gap-3 px-5">
          <Link
            to="/"
            aria-label="Aurora Performance Studio — home"
            className="flex min-w-0 shrink items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b5cf6] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            {/* Same cropped mark + tile as the signed-in sidebar, so the brand
                reads identically whether a visitor is logged in or not. */}
            <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0a0a0f] ring-1 ring-white/15 shadow-[0_0_20px_-6px_rgba(139,92,246,0.75)]">
              <img
                src="/brand/aurora-mark.webp"
                alt=""
                width={36}
                height={36}
                decoding="async"
                className="size-full scale-110 object-cover"
              />
            </span>
            <span className="flex min-w-0 flex-col leading-tight drop-shadow-[0_1px_10px_rgba(0,0,0,0.75)]">
              <span className="truncate text-[13px] font-bold tracking-tight text-white">AURORA</span>
              <span className="landing-nav-sub truncate text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                Performance Studio
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-3">
            {canInstall ? (
              <button
                type="button"
                onClick={install}
                aria-label="Install the Aurora app"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-primary/50 bg-primary/20 px-3 py-1.5 text-[11px] font-semibold text-foreground backdrop-blur-sm transition-colors hover:bg-primary/30"
              >
                <Download className="size-3 shrink-0" />
                <span className="landing-nav-install-label">Install app</span>
              </button>
            ) : (
              <Link
                to="/download"
                aria-label="Get the Aurora app"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-primary/50 bg-primary/20 px-3 py-1.5 text-[11px] font-semibold text-foreground backdrop-blur-sm transition-colors hover:bg-primary/30"
              >
                <Download className="size-3 shrink-0" />
                <span className="landing-nav-install-label">Get the app</span>
              </Link>
            )}
            <Link
              to="/partners"
              className="landing-nav-partners inline-flex min-h-10 items-center px-1 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100"
            >
              Partners
            </Link>
            {user ? (
              <Link
                to="/studio"
                className="inline-flex min-h-9 items-center rounded-full bg-[#8b5cf6] py-2 pl-3 pr-4 text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-95"
              >
                <Plus className="size-4 mr-1.5 shrink-0" strokeWidth={2.5} />
                Open Studio
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="inline-flex min-h-10 items-center px-1 text-sm font-medium text-zinc-200 transition-colors hover:text-white"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center justify-center gap-5 px-5 pb-2 text-[13px] font-medium text-zinc-300 drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/studio" className="hover:text-white">Studio</Link>
          <Link to="/billing" className="hover:text-white">Pricing</Link>
          {!user && (
            <Link to="/auth" className="rounded-full bg-[#8b5cf6] px-3 py-1 font-semibold text-white">
              Start free
            </Link>
          )}
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      {/* No negative top margin here: the nav is absolutely positioned (takes
          no flow space), so a -mt-14 only collapsed through the page root and
          shifted the whole route — nav included — 56px above the fold. */}
      <header className="relative flex min-h-screen flex-col justify-end overflow-hidden pb-20 px-5">
        {/* Slideshow — full-opacity stills only. (An ambient video used to sit
            under these at 75% with the stills at 25%; the two bled into each
            other and read as a half-transparent "stuck" clip.) */}
        <div className="absolute inset-0 z-0">
          {heroSlides.map((slide, i) => slide.video ? (
            <video
              key={slide.src}
              src={slide.video}
              poster={slide.src}
              autoPlay
              muted
              loop
              playsInline
              preload={i === 0 ? "auto" : "metadata"}
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                i === slideIdx ? "opacity-100" : "opacity-0"
              }`}
            />
          ) : (
            <ResponsiveImage
              key={slide.src}
              src={slide.src}
              sizes="100vw"
              alt=""
              aria-hidden="true"
              width={1200}
              height={1600}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                slide.focus ?? "object-center"
              } ${i === slideIdx ? "opacity-100" : "opacity-0"}`}
              fetchPriority={i === 0 ? "high" : "low"}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/25 to-transparent" />
        </div>

        {/* The hero photo itself is tappable — recreate the current look in
            Studio with a matching prompt prefilled. Sits above the image
            (z-[1]) but below the text content, CTAs and dots (z-10). */}
        <Link
          to="/studio"
          search={{ q: heroSlides[slideIdx]?.refPrompt }}
          aria-label="Recreate this look in Studio"
          onClick={() => void track("hero_photo_click", { slide: heroSlides[slideIdx]?.src })}
          className="absolute inset-0 z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8b5cf6]"
        />

        {/* Text content — all slides absolutely stacked; active one fades in */}
        <div className="relative z-10 max-w-sm">
          {/* Spacer that keeps the container tall enough for the longest slide */}
          <div aria-hidden className="invisible pointer-events-none select-none">
            <div className="mb-5 flex items-center gap-3">
              <span className="size-1.5" />
              <span className="font-serif italic text-2xl font-semibold leading-tight">Flagship Feature</span>
              <span className="px-2 py-0.5 text-[10px]">★ Pro</span>
            </div>
            <div className="text-[2.45rem] font-semibold leading-[0.97] tracking-tight sm:text-[2.7rem]">
              Go Viral On TikTok In 30 Seconds.
            </div>
            <p className="mt-5 text-base leading-relaxed">
              Turn one idea into an entire month of scroll-stopping content. Aurora creates 30 unique
              TikToks, lyric videos, teasers, cover reveals, reels, and promo posts ready to publish.
            </p>
            <span className="mt-6 inline-flex text-sm font-bold">TikTok 30 →</span>
          </div>

          {/* All slides — absolutely positioned so they don't affect layout height */}
          {heroSlides.map((slide, i) => (
            <div
              key={slide.src}
              className={`absolute inset-0 transition-opacity duration-700 ${
                i === slideIdx ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              <div className="mb-5 flex items-center gap-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
                <span className="inline-block size-1.5 shrink-0 rounded-full bg-primary animate-pulse" />
                <span className="font-serif italic text-2xl font-semibold text-white/90 normal-case tracking-normal leading-tight">
                  <EditableCopy copyKey={`landing_hero_${i}_eyebrow`} fallback={slide.eyebrow} />
                </span>
                {"badge" in slide && slide.badge && (
                  <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300 not-italic">
                    <EditableCopy copyKey={`landing_hero_${i}_badge`} fallback={slide.badge} />
                  </span>
                )}
              </div>
              <h1 className="text-[2.45rem] font-semibold leading-[0.97] tracking-tight text-white sm:text-[2.7rem]">
                <EditableStaggeredHeadline
                  copyKey={`landing_hero_${i}_headline`}
                  fallback={slide.headline}
                  className="bg-gradient-to-r from-violet-200 via-violet-400 to-fuchsia-300 bg-clip-text font-sans font-semibold text-transparent"
                />
              </h1>
              <p className="mt-5 text-base leading-relaxed text-zinc-200">
                <EditableCopy copyKey={`landing_hero_${i}_sub`} fallback={slide.sub} />
              </p>
              <Link
                to={user ? slide.ctaTo : "/auth"}
                search={user ? undefined : { next: slide.ctaTo }}
                className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-bold text-[#8b5cf6] hover:text-white transition-colors"
              >
                <EditableCopy copyKey={`landing_hero_${i}_cta`} fallback={slide.cta} />
              </Link>
            </div>
          ))}

          {/* Buttons always visible below the slide text area */}
          <div className="relative z-20 mt-8 flex flex-col gap-3">
            <Link
              to={ctaTo}
              className="inline-flex w-fit items-center rounded-full bg-[#8b5cf6] py-3.5 pl-5 pr-6 text-base font-semibold text-white shadow-[0_10px_40px_-10px_rgba(139,92,246,0.7)] transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Plus className="size-4 mr-2 shrink-0" strokeWidth={2.5} />
              {user ? "Open Studio" : "Start creating"}
            </Link>
            <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-zinc-500">
              Free to start · no card needed
            </span>
          </div>
        </div>

        {/* Carousel playback controls + dot indicators */}
        <div className="absolute bottom-8 right-5 z-10 flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-1 py-1 backdrop-blur">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={goToPrevSlide}
              className="grid size-7 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <SkipBack className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={slidesPlaying ? "Pause slideshow" : "Play slideshow"}
              aria-pressed={slidesPlaying}
              onClick={() => setSlidesPlaying((p) => !p)}
              className="grid size-7 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white"
            >
              {slidesPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={goToNextSlide}
              className="grid size-7 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <SkipForward className="size-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => setSlideIdx(i)}
              className={`rounded-full transition-all duration-300 ${
                i === slideIdx
                  ? "w-7 h-2 bg-white"
                  : "size-2 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
          </div>
        </div>
      </header>

      <section aria-label="Contact Aurora" className="border-b border-white/8 bg-[#08080e] px-5 py-10">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#a78bfa]">Talk to Aurora</span>
            <h2 className="mt-2 text-3xl font-semibold text-white">Your studio, without the studio bill.</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">AI video, images, performance and motion, lip sync, audio and editing in one workspace for musicians, filmmakers, creators and agencies.</p>
            <ul className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-300">
              {["Private account storage", "Secure sign-in", "Multiple AI models", "Pay-as-you-go Aura credits"].map((b) => (
                <li key={b} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5"><Check className="size-3 text-[#8b5cf6]" />{b}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <Suspense fallback={null}><HeroContactForm /></Suspense>
          </div>
        </div>
      </section>

      <section className="border-b border-white/8 bg-[#08080e] px-5 py-12">
        <ScrollReveal className="mx-auto max-w-5xl">
          <div className="mb-5 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#a78bfa]">See it in action</span>
            <h2 className="mt-2 text-3xl font-semibold text-white">A real Aurora output, from direction to delivery.</h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Watch the kind of cinematic performance Aurora is built to take from a creative brief to the feed.
            </p>
          </div>
          <ProofReelPlayer />
        </ScrollReveal>
      </section>

      {/* ── Category Strip ──────────────────────────────────────────────── */}
      <div className="border-y border-white/8 bg-zinc-950">
        <div className="flex items-center justify-center gap-4 py-4 px-5 overflow-x-auto">
          {[
            { label: "SCENE STILLS", to: "/studio" },
            { label: "TOUR POSTERS", to: "/studio" },
            { label: "PRESS PHOTOS", to: "/studio" },
          ].map((item, i, arr) => (
            <div key={item.label} className="flex items-center gap-4 shrink-0">
              <Link
                to={item.to}
                className="text-[10px] font-bold tracking-[0.22em] text-zinc-500 hover:text-zinc-200 transition-colors uppercase no-underline"
              >
                {item.label}
              </Link>
              {i < arr.length - 1 && (
                <span className="text-[#8b5cf6] text-sm font-bold">+</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Ticker ──────────────────────────────────────────────────────── */}
      <div className="overflow-hidden border-b border-white/5 bg-zinc-900/40 py-4">
        <div className="flex w-max animate-ticker gap-12 whitespace-nowrap px-6 text-xs font-bold tracking-[0.3em] text-zinc-500 uppercase">
          {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((label, i) => (
            <span key={i} className="flex items-center gap-12">
              <span>{label}</span>
              <span className="text-[#8b5cf6]">✦</span>
            </span>
          ))}
        </div>
      </div>

      <Suspense fallback={null}><StudioWorldsShowcase /></Suspense>

      {/* ── Process ─────────────────────────────────────────────────────── */}
      {/* Never give a landing element the id `process`: browsers expose
          element ids as window globals, so `window.process` became this
          <section> and Vite's dev-time `process.env.TSS_SERVER_FN_BASE`
          define landed on a DOM node. Once hydration swapped the node, every
          route that lazy-loaded a server function from the landing — /auth
          included — crashed at import time with "reading
          'TSS_SERVER_FN_BASE'". Guarded by reserved-dom-ids.test.ts. */}
      <section id="how-it-works" className="px-5 py-12">
        <div className="mb-7">
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#8b5cf6]">
            The studio flow
          </span>
          <h2 className="mt-2 text-3xl font-semibold leading-tight">
            <EditableCopy copyKey="landing_process_heading" fallback="Reference. Direction. Delivered." />
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            <EditableCopy copyKey="landing_process_sub" fallback="Three steps between the sound in your head and the visual on your feed." />
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <ProcessCard
            step="01"
            label="Reference"
            title="Drop inspiration"
            body="A film scan, a moodboard, or a rough sketch. Aurora reads lighting, texture, and intent — not just objects."
            image="/landing/step-reference.jpg"
            alt="Polaroid moodboard reference"
          />
          <ProcessCard
            step="02"
            label="Direction"
            title="Direct the shoot"
            body="Write like a director. Wardrobe, camera angle, mood, grain. Iterate in plain language until it feels like you."
            custom={<PromptMock />}
          />
          <ProcessCard
            step="03"
            label="Generate"
            title="Ship visuals"
            body="Studio-grade output ready for Spotify, Apple Music, DSP tiles, tour billboards, and everything in between."
            image="/landing/step-final.jpg"
            alt="Final rendered artist portrait"
          />
        </div>
        <OutputGallery
          items={DEMO_ASSETS.landing.studio}
          kicker="Studio proof"
          title="A reference becomes a campaign world."
          subtitle="Look through the kinds of visual direction Aurora Studio turns into finished assets."
          showGalleryLink
        />
      </section>



      <OutputGallery
        items={DEMO_ASSETS.landing.colors}
        kicker="Colors Studio"
        title="Grade the feeling before you commit."
        subtitle="Palette choices shown on finished Aurora frames, not color chips alone."
        className="px-5"
        showGalleryLink
      />

      {/* ── UGC Ads (gateable — hidden in artist-only mode) ──────────── */}
      {showFeature("ugc") && (
        <ScrollReveal>
          <Suspense fallback={null}><UGCAdsSection /></Suspense>
          <OutputGallery
            items={DEMO_ASSETS.landing.ugc}
            kicker="UGC proof"
            title="A brief people can see themselves in."
            subtitle="Creator presence, product focus, and the final campaign outcome in one visual story."
            className="px-5"
            showGalleryLink
          />
        </ScrollReveal>
      )}

      {/* ── Viral Engine (TikTok30/Spin — gateable) ──────────────────── */}
      {showFeature("spin") && (
        <ScrollReveal>
          <OutputGallery
            items={DEMO_ASSETS.landing.spin}
            kicker="TikTok30 proof"
            title="One direction. A month of distinct posts."
            subtitle="Templates, campaign stills, and moving vertical output from the same creative lane."
            className="px-5"
            showGalleryLink
          />
        </ScrollReveal>
      )}

      {/* ── Every Face Sings (lip-sync demo) ─────────────────────────── */}
      <Suspense fallback={null}><BalloonLipsync /></Suspense>

      {/* ── CLI — whole studio from your terminal ────────────────────── */}
      <ScrollReveal><Suspense fallback={null}><CliSection /></Suspense></ScrollReveal>
      <OutputGallery
        items={DEMO_ASSETS.landing.canvas}
        kicker="Canvas workflow"
        title="Plan the world, then connect the shots."
        subtitle="Reference frames, scene direction, and a finished motion result in one visual workflow."
        className="px-5"
        showGalleryLink
      />

      {/* ── Playground teaser ────────────────────────────────────────── */}
      <section className="relative z-10 px-5 py-16 border-t border-white/5">
        <div className="rounded-3xl border border-white/8 bg-zinc-900/60 overflow-hidden">
          {/* faint grid overlay */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "linear-gradient(white 1px,transparent 1px),linear-gradient(90deg,white 1px,transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="relative px-6 py-10 flex flex-col gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-400/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-violet-300">
                {"</>"}  Playground
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">
                Script the studio{" "}
                <span className="bg-gradient-to-r from-violet-200 via-fuchsia-200 to-violet-400 bg-clip-text text-transparent">
                  with code.
                </span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 max-w-[44ch]">
                Write small scripts against the pre-authenticated <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-violet-300">aurora</code> client — batches, pipelines, experiments. Runs are sandboxed in your browser and spend your real Aura.
              </p>
            </div>

            <ul className="flex flex-wrap gap-2">
              {["Sandboxed in-browser", "Spends real Aura", "Same models as Studio"].map((f) => (
                <li key={f} className="flex items-center gap-1.5 rounded-full bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300">
                  <span className="size-1.5 rounded-full bg-violet-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            {/* Code preview */}
            <div className="rounded-2xl border border-white/10 bg-[#0d0d14] overflow-hidden">
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/6 bg-white/[0.02]">
                <span className="size-2.5 rounded-full bg-red-500/70" />
                <span className="size-2.5 rounded-full bg-yellow-500/70" />
                <span className="size-2.5 rounded-full bg-green-500/70" />
                <span className="ml-3 text-[10px] text-zinc-600 font-mono">script.js</span>
              </div>
              <pre className="px-5 py-4 text-[12px] leading-relaxed font-mono text-zinc-400 overflow-x-auto whitespace-pre-wrap">
                <span className="text-zinc-600">{"// Scripts run sandboxed — real Aura, real models."}{"\n"}</span>
                <span className="text-zinc-500">{"const "}</span><span className="text-violet-300">{"res"}</span><span className="text-zinc-500">{" = await "}</span><span className="text-cyan-300">{"aurora"}</span><span className="text-zinc-400">{"."}</span><span className="text-emerald-300">{"image"}</span><span className="text-zinc-400">{"("}</span><span className="text-amber-300">{'"a tiny astronaut sticker"'}</span><span className="text-zinc-400">{")"}{"\n"}</span>
                <span className="text-cyan-300">{"aurora"}</span><span className="text-zinc-400">{"."}</span><span className="text-emerald-300">{"show"}</span><span className="text-zinc-400">{"(res.url, "}</span><span className="text-amber-300">{'"Tiny astronaut"'}</span><span className="text-zinc-400">{")"}</span>
              </pre>
            </div>

            <Link
              to="/studio"
              className="self-start inline-flex items-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-[0_6px_24px_-4px_rgba(139,92,246,0.55)] transition-transform hover:scale-[1.02] active:scale-95 no-underline"
            >
              Open Studio <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>


      {/* ── Featured Artist ─────────────────────────────────────────────── */}
      <Suspense fallback={null}><FeaturedArtist /></Suspense>

      {/* ── Complete Artist ──────────────────────────────────────────────── */}
      <section className="py-20 px-5 border-b border-white/5">
        <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#8b5cf6]">
          The director&apos;s chair
        </span>
        <h2 className="mt-3 text-4xl font-semibold leading-tight mb-5">
          Most musicians never get to
          <br />
          <span className="bg-gradient-to-r from-violet-200 via-violet-400 to-fuchsia-300 bg-clip-text font-sans font-semibold text-transparent">direct their own music video.</span>
        </h2>
        <p className="text-zinc-400 text-base leading-relaxed max-w-[38ch] mb-8">
          With Aurora they step into the director&apos;s chair, choose Hollywood-grade cinematic looks, and shape unlimited endings. Because artists deserve the ending they want.
        </p>
        <Link
          to={ctaTo}
          className="inline-flex items-center gap-2 rounded-full bg-white/8 ring-1 ring-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/12 no-underline"
        >
          <Play className="size-4 fill-current" />
          Start directing
        </Link>
      </section>

      <Suspense fallback={null}><ServicesGrid /></Suspense>

      <section aria-label="Reviews" className="py-20 px-5 border-t border-white/5">
        <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#8b5cf6]">Reviews</span>
        <h2 className="mt-3 text-4xl font-semibold leading-tight">Creator reviews are coming.</h2>
        <p className="mt-3 max-w-xl text-sm text-zinc-400">We only show reviews from real Aurora creators. Made something with Aurora? Send us a note above and we may feature it, with your permission.</p>
      </section>

      <Suspense fallback={null}><PricingSection /></Suspense>

      {/* ── Aurora Partners ─────────────────────────────────────────────── */}
      <section className="py-20 px-5 border-t border-white/5">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#8b5cf6]">
            Aurora Partners
          </span>
          <h2 className="mt-3 text-4xl font-semibold leading-tight">
            Earn while you{" "}
            <span className="bg-gradient-to-r from-violet-200 via-violet-400 to-fuchsia-300 bg-clip-text font-sans font-semibold text-transparent">grow the movement.</span>
          </h2>
          <p className="mt-3 text-sm text-zinc-400 max-w-[38ch] leading-relaxed">
            Bring artists into Aurora and earn recurring revenue for every creator who signs up through your link.
          </p>
        </div>
        <ul className="flex flex-col gap-3 mb-8">
          {[
            "Recurring revenue for every active creator you refer",
            "Exclusive partner dashboard with real-time stats",
            "Co-marketing with Aurora — grow your brand alongside ours",
          ].map((b) => (
            <li key={b} className="flex items-start gap-3 text-sm text-zinc-300">
              <Check className="size-4 shrink-0 mt-0.5 text-[#8b5cf6]" />
              {b}
            </li>
          ))}
        </ul>
        <Link
          to="/partners"
          className="inline-flex items-center gap-2 rounded-full bg-[#8b5cf6] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_-4px_rgba(139,92,246,0.5)] transition-transform hover:scale-[1.02] active:scale-95 no-underline"
        >
          Become a Partner
          <ArrowUpRight className="size-4" />
        </Link>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section id="faq" className="py-20 px-5">
        <div className="mb-10 text-center">
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#8b5cf6]">
            Questions
          </span>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight">
            Answered <span className="bg-gradient-to-r from-violet-200 via-violet-400 to-fuchsia-300 bg-clip-text font-sans font-semibold text-transparent">honestly.</span>
          </h2>
        </div>
        <div className="divide-y divide-white/5 border-y border-white/5">
          {FAQS.map((f) => (
            <FaqItem key={f.q} q={f.q} a={f.a} />
          ))}
        </div>
      </section>

      <Suspense fallback={null}><FinalCTA /></Suspense>

      {/* ── Collaborators strip — platforms Aurora plugs into ───────────── */}
      <Suspense fallback={null}><CollaboratorsStrip /></Suspense>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 pt-14 pb-8 px-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-block size-2 rounded-full bg-[#8b5cf6]" />
          <span className="text-sm font-bold tracking-[0.15em] uppercase text-zinc-100">Aurora</span>
        </div>
        <p className="text-sm text-zinc-500 mb-10">
          Built by pro artists, for artists scaling massively. The performance studio for
          the algorithmic age.
        </p>
        <div className="grid grid-cols-3 gap-6 mb-10">
          <FooterCol
            title="Product"
            links={[
              { label: "Studio", to: "/studio" },
              { label: "Pricing", to: "/billing" },
              { label: "Partners", to: "/partners" },
            ]}
          />
          <FooterCol
            title="Create"
            links={[
              { label: "Motion", to: "/motion" },
              { label: "Colors", to: "/colors" },
              { label: "Lip Sync", to: "/lipsync" },
              ...(showFeature("spin") ? [{ label: "TikTok30", to: "/spin" }] : []),
              { label: "Gallery", to: "/gallery" },
            ]}
          />
          <FooterCol
            title="Develop"
            links={[
              { label: "CLI", to: "/cli" },
              { label: "MCP", to: "/studio" },
              { label: "Privacy", to: "/" },
              { label: "Terms", to: "/" },
            ]}
          />
        </div>
        <div className="border-t border-white/5 pt-6 text-xs text-zinc-600">
          © {new Date().getFullYear()} Aurora Performance Studio. Built by pro artists, for artists who scale.
        </div>
      </footer>

      <Suspense fallback={null}><AdminLandingEditor /></Suspense>
      <div className="h-24" aria-hidden />
    </div>
  );
}

function FeaturedToolRow({ tool }: { tool: (typeof FEATURED_TOOLS)[number] }) {
  const Icon = tool.icon;
  const { isHiddenFromUsers } = useFeatureVisibility();
  return (
    <Link
      to={tool.to}
      className="group relative min-h-40 overflow-hidden rounded-2xl border border-white/8 bg-zinc-900/75 p-4 no-underline transition-all hover:-translate-y-0.5 hover:border-white/20 hover:bg-zinc-900"
    >
      <span className="absolute -right-7 -top-7 size-28 rounded-full bg-[#8b5cf6]/10 blur-2xl transition-opacity group-hover:opacity-100" />
      <div className="relative flex h-full flex-col">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white/6 ring-1 ring-white/10">
          <Icon className="size-4 text-zinc-200" />
        </span>
        <div className="mt-auto pt-6">
          <p className="text-sm font-semibold leading-tight text-zinc-100">{tool.label}<HiddenBadge show={isHiddenFromUsers(tool.feature ?? featureKeyForRoute(tool.to))} /></p>
          <p className="mt-1 text-[11px] leading-snug text-zinc-500">{tool.desc}</p>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/7 pt-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8b5cf6]">{tool.price}</span>
          <ArrowUpRight className="size-3.5 text-zinc-600 transition-colors group-hover:text-zinc-200" />
        </div>
      </div>
    </Link>
  );
}


function ProcessCard({
  step,
  label,
  title,
  body,
  image,
  alt,
  custom,
}: {
  step: string;
  label: string;
  title: string;
  body: string;
  image?: string;
  alt?: string;
  custom?: React.ReactNode;
}) {
  return (
    <div className="group">
      <div className="mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/5">
        {image ? (
          <ResponsiveImage
            src={image}
            sizes="(min-width: 760px) 50vw, 100vw"
            alt={alt ?? ""}
            width={800}
            height={600}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          custom
        )}
      </div>
      <div className="flex items-baseline gap-3">
        <span className="text-xs font-bold text-[#8b5cf6] uppercase tracking-[0.25em]">{step}</span>
        <span className="text-xs font-medium text-zinc-500 uppercase tracking-widest">{label}</span>
      </div>
      <h3 className="mt-1.5 text-base font-semibold">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{body}</p>
    </div>
  );
}

function PromptMock() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 p-6">
      <div className="rounded-lg bg-zinc-800/80 px-3 py-2 text-[11px] text-zinc-300 ring-1 ring-white/10">
        Vivid crimson studio lighting, 35mm grain…
      </div>
      <div className="rounded-lg bg-zinc-800/80 px-3 py-2 text-[11px] text-zinc-300 ring-1 ring-white/10 w-4/5">
        Editorial fashion styling, deep shadow
      </div>
      <div className="rounded-lg bg-[#8b5cf6]/15 px-3 py-2 text-[11px] text-[#8b5cf6] ring-1 ring-[#8b5cf6]/50 w-3/5 flex items-center gap-2">
        <span className="inline-block size-1.5 rounded-full bg-[#8b5cf6] animate-pulse" />
        Directing shoot…
      </div>
      <div className="mt-2 rounded-lg bg-zinc-900 px-3 py-2 text-[10px] text-zinc-500 ring-1 ring-white/5">
        Aurora · v1.2 · 4K
      </div>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-semibold uppercase tracking-widest text-zinc-100"
      >
        <span>{q}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          strokeWidth={2}
        />
      </button>
      {open && (
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">{a}</p>
      )}
    </div>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; to: string }[];
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-xs font-bold uppercase tracking-widest text-zinc-100">{title}</span>
      {links.map((l) => (
        <Link
          key={l.label}
          to={l.to}
          className="text-sm text-zinc-500 hover:text-[#8b5cf6] transition-colors"
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}

const FeaturedArtist = lazy(() =>
  import("@/components/landing/FeaturedArtist").then((m) => ({ default: m.FeaturedArtist })),
);
