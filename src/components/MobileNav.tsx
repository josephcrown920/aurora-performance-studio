import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Images,
  Menu,
  Palette,
  Film,
  Mic,
  Flame,
  Music2,
  Users,
  TrendingUp,
  Sun,
  Moon,
  Clapperboard,
  UserCircle2,
  CreditCard,
  Wand2,
  Workflow,
  Megaphone,
  Brush,
  Shield,
  Layers,
  Camera,
  LayoutGrid,
  UserRound,
  Radio,
  Star,
  BarChart3,
  ScrollText,
  Plug,
  Car,
  Shirt,
  type LucideIcon,
} from "lucide-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { useTheme } from "@/lib/theme-context";
import { WhatsNew } from "@/components/WhatsNew";
import { HiddenBadge, useFeatureVisibility } from "@/components/FeatureVisibilityProvider";
import { featureKeyForRoute, filterNavFeatures } from "@/lib/feature-visibility";

type Feature = {
  to: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  badge?: string;
  previewImg?: string;
  starred?: boolean;
  /** Only rendered once the viewer is a server-verified admin (never before the check settles). */
  adminOnly?: boolean;
};


// ── Grouped navigation (creator-approved look, regrouped without repeats) ──
// Each destination appears in exactly one section. Video Agent, Multi-Angle
// Camera and TikTok30 are also pinned in the bottom tab bar (TAB_ITEMS).
const START_FEATURES: Feature[] = [
  { to: "/create", label: "Create", icon: LayoutGrid },
];

// Perform Anywhere (powered by Genjutsu) — every performance flow in one place.
const PERFORM_FEATURES: Feature[] = [
  { to: "/perform-anywhere", label: "Perform Anywhere", icon: Wand2, previewImg: "/nav-previews/perform-anywhere.jpg", starred: true },
  { to: "/grwm",             label: "Get Ready With Me", icon: Shirt, starred: true },
  { to: "/luxury-interior",  label: "Luxury Interior",   icon: Car, starred: true },
  { to: "/lipsync",          label: "Lip Sync",          icon: Mic, previewImg: "/nav-previews/lipsync.jpg", starred: true },
];

// Flagship premium tools.
const PREMIUM_FEATURES: Feature[] = [
  { to: "/spin",        label: "TikTok30",           icon: Flame,    badge: "Premium", starred: true },
  { to: "/soul",        label: "Soul Studio",        icon: Sparkles, badge: "Premium", starred: true },
  { to: "/video-agent", label: "Video Agent",        icon: Film,     badge: "Premium" },
  { to: "/multiangle",  label: "Multi-Angle Camera", icon: Camera,   previewImg: "/nav-previews/avatar.jpg" },
];

// Create & edit — image, video and scene tools.
const STUDIO_FEATURES: Feature[] = [
  { to: "/visual-studio", label: "Visual Studio", icon: Sparkles },
  { to: "/studio",        label: "GUI Studio",        icon: Clapperboard, previewImg: "/nav-previews/studio.jpg" },
  { to: "/layers",        label: "Layers Studio",     icon: Layers },
  { to: "/canvas",        label: "FlowAurora Canvas", icon: Workflow },
  { to: "/colors",        label: "Colors Studio",     icon: Palette, starred: true },
  { to: "/scene-builder", label: "Scene Builder",     icon: LayoutGrid, previewImg: "/nav-previews/scene-builder.jpg" },
  { to: "/library",       label: "My Video Library",  icon: Images },
];

// ── Music & audio ──────────────────────────────────────────────────────────
const MUSIC_FEATURES: Feature[] = [
  { to: "/puremix", label: "PureMix Mastering", icon: Music2, badge: "Premium" },
  { to: "/lyrics",  label: "Lyrics Studio",     icon: ScrollText, badge: "Premium" },
];

// ── Promotion — artist stats across streaming/social platforms ────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _PROMOTION_FEATURES: Feature[] = [
  { to: "/promotion", label: "Promotion Hub", icon: BarChart3, badge: "New" },
];

// ── Content & ads ──────────────────────────────────────────────────────────
const CONTENT_FEATURES: Feature[] = [
  { to: "/ads",             label: "Aurora Ads",      icon: TrendingUp },
  { to: "/ugc",             label: "UGC Ads",         icon: Megaphone },
  { to: "/ugc-line",        label: "Content Line",    icon: Layers },
  { to: "/avatar",          label: "Talking Avatars", icon: UserCircle2 },
  { to: "/content-machine", label: "Content Machine", icon: LayoutGrid },
];

// ── More ───────────────────────────────────────────────────────────────────
const MORE_FEATURES: Feature[] = [
  { to: "/connect", label: "MCP & Connect", icon: Plug },
  { to: "/tools",       label: "All Tools",       icon: LayoutGrid },
  { to: "/cli",         label: "Aurora CLI",      icon: ScrollText },
  { to: "/admin/comfy", label: "ComfyUI (Admin)", icon: Workflow, adminOnly: true },
];

const ACCOUNT_FEATURES: Feature[] = [
  { to: "/gallery", label: "Gallery", icon: Images },
  { to: "/billing", label: "Plan & Billing", icon: CreditCard },
  { to: "/creator/dashboard", label: "Creator Hub", icon: TrendingUp },
  { to: "/settings", label: "Settings", icon: UserRound },
  { to: "/admin", label: "Admin", icon: Shield, adminOnly: true },
  { to: "/admin/looping-officers", label: "Looping Officers", icon: Clapperboard, adminOnly: true },
];

/** Archived — hidden from the main nav; still reachable from /admin.
 *  Add features here when they need more design work before going live. */
export const ARCHIVED_FEATURES: Feature[] = [
  // ── Studio tools (coming soon) ────────────────────────────────────────
  { to: "/photo-edit",      label: "Photo Editor",     icon: Brush },
  { to: "/live-studio",     label: "Live Studios",     icon: Music2 },
  { to: "/scene-weaver",    label: "Scene Weaver",     icon: Camera },
  { to: "/storyboard",      label: "Storyboard",       icon: Clapperboard },
  // ── Legacy / dev tools ───────────────────────────────────────────────
  { to: "/growth",           label: "Growth Tools",     icon: Sparkles },
  { to: "/guides",           label: "Viral Guides",     icon: Sparkles },
  { to: "/dashboard",        label: "Dashboard",        icon: Sparkles },
  { to: "/marketplace",      label: "Marketplace",      icon: Sparkles },
  { to: "/roadmap",          label: "Roadmap",          icon: Sparkles },
  { to: "/workflows",        label: "Workflows",        icon: Sparkles },
  { to: "/clips",            label: "Clips",            icon: Sparkles },
  { to: "/gifts",            label: "Gifts",            icon: Sparkles },
];

// Bottom tab — flagship trio with premium badge treatment.
const TAB_ITEMS: (Feature & { premium?: boolean })[] = [
  { to: "/video-agent",       label: "Video Agent",     icon: Film },
  { to: "/multiangle",      label: "Multi-Angle Camera",     icon: Camera },
  { to: "/spin",         label: "TikTok30",        icon: Flame,    premium: true },
];

type GlobalNavSection = {
  label: string;
  features: Feature[];
};

/**
 * The single source of truth for every globally rendered MobileNav branch.
 * Director's Room tools belong to DirectorRoomRail, never to these sections.
 */
// eslint-disable-next-line react-refresh/only-export-components -- exported for the nav-boundary regression test
export function getGlobalMobileNavBranches({
  isAdmin = true,
  showFeature = () => true,
}: {
  isAdmin?: boolean;
  showFeature?: Parameters<typeof filterNavFeatures>[1]["showFeature"];
} = {}): {
  desktop: GlobalNavSection[];
  mobileDrawer: GlobalNavSection[];
  mobileTabs: Array<Feature & { premium?: boolean }>;
} {
  const visible = (items: Feature[]) => filterNavFeatures(items, { isAdmin, showFeature });
  const visibleTabs = TAB_ITEMS.filter((item) => showFeature(featureKeyForRoute(item.to)));
  const content = visible(CONTENT_FEATURES);

  const sections: GlobalNavSection[] = [
    { label: "Start", features: START_FEATURES },
    { label: "Perform Anywhere", features: visible(PERFORM_FEATURES) },
    { label: "Premium", features: visible(PREMIUM_FEATURES) },
    { label: "Create & Edit", features: visible(STUDIO_FEATURES) },
    { label: "Music & Audio", features: visible(MUSIC_FEATURES) },
    { label: "Content & Ads", features: content },
    { label: "More", features: visible(MORE_FEATURES) },
    { label: "Account", features: visible(ACCOUNT_FEATURES) },
  ].filter((section) => section.features.length > 0);

  return {
    desktop: sections,
    mobileDrawer: sections,
    mobileTabs: visibleTabs,
  };
}


function isActive(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

function NavSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="nav-section-label px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest">
        {label}
      </p>
      {children}
    </div>
  );
}

function LiveNavItem({ f, active, onClick, hiddenBadge }: { f: Feature; active: boolean; onClick: () => void; hiddenBadge?: boolean }) {
  const className = cn(
    "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm no-underline transition-all duration-150",
    active
      ? "nav-item-active"
      : "hover:bg-accent/40",
  );
  const content = (
    <>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
          active ? "bg-primary-foreground/20" : "aurora-glass group-hover:bg-accent/50",
        )}
      >
        <f.icon className="size-3.5" />
      </span>
      <span
        className={cn(
          "flex-1 min-w-0 inline-flex items-center gap-1.5 font-semibold tracking-wide",
          !active && "nav-gold-text",
        )}
      >
        {f.label}
        {f.starred && (
          <Star
            className="nav-gold-star size-3.5 shrink-0"
            aria-label="Featured"
          />
        )}
        <HiddenBadge show={!!hiddenBadge} />
      </span>

      {f.previewImg && (
        <span
          className="shrink-0 overflow-hidden rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          style={{ width: 38, height: 27, border: "1px solid oklch(0.60 0.27 295 / 0.25)" }}
        >
          <img
            src={f.previewImg}
            alt=""
            aria-hidden
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center", display: "block" }}
          />
        </span>
      )}
    </>
  );

  if (f.href) {
    return (
      <a href={f.href} onClick={onClick} aria-current={active ? "page" : undefined} className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link
      to={f.to}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {content}
    </Link>
  );
}


export function MobileNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const { theme, toggle } = useTheme();
  const { showFeature, isHiddenFromUsers, isAdmin } = useFeatureVisibility();

  // Artist-only gating: drop nav items whose feature is hidden for this
  // viewer. Admins keep every item (with a "Hidden" badge on gated ones).
  // Admin-only entries (the Admin console) are dropped for everyone until the
  // server-verified admin check has settled as admin — partner, referral and
  // ordinary accounts never see them, whatever sits in session/local storage.
  const gatedBadge = (f: Feature) => isHiddenFromUsers(featureKeyForRoute(f.to));
  // Hidden features stay out of the sidebar for everyone (admins manage them from /admin).
  const navShowFeature = (key: Parameters<typeof showFeature>[0]) => showFeature(key) && !isHiddenFromUsers(key);
  const globalNav = getGlobalMobileNavBranches({ isAdmin, showFeature: navShowFeature });
  const visibleTabs = globalNav.mobileTabs;

  const isCanvas  = isActive(pathname, "/canvas");

  // Keep the overlay from surviving a route transition triggered by a link,
  // browser history, or an imperative navigate call. Radix handles Escape,
  // backdrop, focus, and body scroll restoration; this closes the controlled
  // state for transitions that happen outside the drawer itself.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Pages with their own menu button (Video Agent's Mac bar) open this drawer.
  useEffect(() => {
    const openNav = () => setOpen(true);
    window.addEventListener("aurora-open-nav", openNav);
    return () => window.removeEventListener("aurora-open-nav", openNav);
  }, []);
  const ownTrigger = pathname === "/video-agent";

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.touches[0]?.clientX ?? 0) - touchStartX.current;
    if (dx < -50) {
      setOpen(false);
      touchStartX.current = null;
    }
  };
  const onTouchEnd = () => {
    touchStartX.current = null;
  };

  return (
    <>
      <style>{`
        @keyframes tab-breathe {
          0%, 100% { opacity: 0.55; transform: scaleX(0.7); }
          50%       { opacity: 1;    transform: scaleX(1);   }
        }
        @keyframes tab-glow-breathe {
          0%, 100% { box-shadow: 0 0 10px -4px oklch(0.60 0.27 295 / 0.4); }
          50%       { box-shadow: 0 0 22px -4px oklch(0.60 0.27 295 / 0.75); }
        }
        .tab-breathe-bar {
          animation: tab-breathe 3s ease-in-out infinite;
        }
        .tab-active-glow {
          animation: tab-glow-breathe 3s ease-in-out infinite;
        }
      `}</style>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open navigation menu"
        style={{ top: isCanvas ? "0.75rem" : "calc(env(safe-area-inset-top, 0px) + 4.25rem)" }}
        hidden={ownTrigger || pathname !== "/"}
        className={cn(
          "phone-edge-left aurora-navigation-trigger fixed z-40 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium shadow-[var(--shadow-soft)] transition-[filter,color] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          open ? "text-primary" : "text-foreground",
        )}
      >
        <Menu className="size-4" />
        <span className="sr-only">Menu</span>
      </button>

      {(
        <>
          <div aria-hidden className="aurora-mobile-chrome" style={{ height: "calc(4rem + env(safe-area-inset-bottom))" }} />
            <nav
            aria-label="Primary"
              className="aurora-mobile-chrome aurora-bottom-nav phone-fixed-x fixed bottom-0 z-50 border-t border-border"
            style={{
              paddingBottom: "env(safe-area-inset-bottom)",
              background: "oklch(0.085 0.022 272 / 0.92)",
              backdropFilter: "blur(24px) saturate(1.6)",
              WebkitBackdropFilter: "blur(24px) saturate(1.6)",
              borderTop: "1px solid oklch(0.60 0.27 295 / 0.15)",
              boxShadow: "0 -1px 40px -12px oklch(0.60 0.27 295 / 0.2), 0 -1px 0 oklch(1 0 0 / 0.06) inset",
            }}
          >
            {/* Top accent line */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{ background: "linear-gradient(90deg, transparent 0%, oklch(0.60 0.27 295 / 0.5) 50%, transparent 100%)" }}
            />

            <ul className="grid" style={{ gridTemplateColumns: `repeat(${Math.max(visibleTabs.length, 1)}, minmax(0, 1fr))` }}>
              {visibleTabs.map((t) => {
                const active = isActive(pathname, t.to);
                return (
                  <li key={t.to}>
                    <Link
                      to={t.to}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-16 flex-col items-center justify-center gap-1 px-2 text-[10px] font-semibold no-underline transition-colors duration-200",
                        active ? "text-primary" : "text-muted-foreground/70 hover:text-foreground",
                      )}
                      style={active ? { textShadow: "0 0 12px oklch(0.60 0.27 295 / 0.6)" } : undefined}
                    >
                      {/* Breathing indicator bar */}
                      {active && (
                        <span
                          aria-hidden
                          className="tab-breathe-bar absolute top-0 h-[2px] w-10 rounded-full"
                          style={{ background: "linear-gradient(90deg, oklch(0.60 0.27 295), oklch(0.72 0.22 315))" }}
                        />
                      )}

                      {/* Premium badge */}
                      {t.premium && (
                        <span
                          aria-hidden
                          className="absolute right-1.5 top-1 rounded-full px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wider"
                          style={{
                            background: "linear-gradient(90deg, oklch(0.78 0.16 85), oklch(0.72 0.18 55))",
                            color: "oklch(0.15 0.02 60)",
                            letterSpacing: "0.08em",
                          }}
                        >
                          Premium
                        </span>
                      )}

                      {/* Icon wrapper — glass pill when active */}
                      <span
                        className={cn(
                          "relative flex items-center justify-center rounded-xl transition-all duration-300",
                          active
                            ? "tab-active-glow size-9 bg-[oklch(0.60_0.27_295/0.15)] ring-1 ring-[oklch(0.60_0.27_295/0.25)]"
                            : "size-8",
                        )}
                      >
                        <t.icon className={cn("transition-all duration-200", active ? "size-[18px]" : "size-5")} />
                      </span>

                      <span className="tracking-wide text-center leading-tight whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
                        {t.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          overlayClassName="!bg-black/35 backdrop-blur-[2px] !z-[10000]"
          className="phone-drawer-left aurora-navigation-drawer flex flex-col gap-0 overflow-hidden p-0 !z-[10001]"
        >
          <span aria-hidden className="aurora-ambient opacity-70" />

          {/* ── Header ──────────────────────────────────────────────────── */}
          <SheetHeader className="relative shrink-0 border-b border-border p-4 text-left">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[image:var(--gradient-hero)] opacity-60"
            />
            <SheetTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <img
                    src="/__l5e/assets-v1/d0d72e6b-2edd-4740-af3e-48e27934cef8/aurora-logo.png"
                    alt=""
                    className="size-10 rounded-2xl object-contain shadow-[var(--shadow-glow-soft)]"
                  />
                  <span aria-hidden className="absolute inset-0 rounded-2xl ring-1 ring-white/10" />
                </div>
                <span className="flex flex-col leading-tight">
                  <span className="text-[13px] font-bold tracking-tight text-foreground uppercase">AURORA PERFORMANCE STUDIO</span>
                  <span className="text-[10px] text-muted-foreground font-normal uppercase tracking-widest">Creative Studio</span>
                </span>
              </div>
              <WhatsNew />
            </SheetTitle>
          </SheetHeader>

          {/* ── Nav body ────────────────────────────────────────────────── */}
          <nav aria-label="All features" className="relative flex flex-1 flex-col gap-3 overflow-y-auto p-3 pb-4">
            {globalNav.mobileDrawer.map((section) => (
              <NavSection key={section.label} label={section.label}>
                {section.features.map((f) => (
                <LiveNavItem key={f.to} f={f} active={isActive(pathname, f.to)} onClick={() => setOpen(false)} hiddenBadge={gatedBadge(f)} />
                ))}
              </NavSection>
            ))}
          </nav>

          {/* ── Footer ──────────────────────────────────────────────────── */}
          <div className="relative shrink-0 border-t border-border p-3 flex flex-col gap-1">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
            />

            <button
              type="button"
              onClick={toggle}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground"
            >
              <span className="flex items-center gap-3">
                {theme === "dark" ? <Moon className="size-4 shrink-0" /> : <Sun className="size-4 shrink-0" />}
                <span className="font-medium">{theme === "dark" ? "Dark mode" : "Light mode"}</span>
              </span>
              <span
                className={cn(
                  "relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200",
                  theme === "light" ? "bg-primary" : "bg-muted-foreground/30",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200",
                    theme === "light" ? "translate-x-[18px]" : "translate-x-[3px]",
                  )}
                />
              </span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
