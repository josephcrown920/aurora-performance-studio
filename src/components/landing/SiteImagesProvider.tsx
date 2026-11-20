import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { resolveSiteMedia } from "@/lib/site-media";
import type { DemoMediaAsset } from "@/lib/demo-assets";

export type SiteImageKey =
  | "hero_1" | "hero_2" | "hero_3" | "hero_4" | "hero_5" | "hero_6"
  | "creator_1" | "creator_2" | "creator_3" | "creator_4" | "creator_5" | "creator_6"
  | "studio-example-golden-hour-perf"
  | "studio-example-tokyo-rain"
  | "studio-example-editorial-split"
  | "studio-example-concert-stage"
  | "studio-example-gold-luxury"
  | "studio-example-yuki-editorial";

export const SITE_IMAGE_DEFAULTS: Record<SiteImageKey, { url: string; label: string; section: string }> = {
  hero_1:    { url: "/__l5e/assets-v1/9a42cb3e-bbff-4acc-8f70-7d07dbfb0144/josh-pink-mic.png",          label: "Concert Wash",       section: "hero" },
  hero_2:    { url: "/josh/josh-concert-performance.webp", label: "Editorial",           section: "hero" },
  hero_3:    { url: "/josh/josh-orange-performance.jpg",   label: "Golden Hour",         section: "hero" },
  hero_4:    { url: "/__l5e/assets-v1/5288e308-21ef-466a-bbd7-b0468fac0c90/josh-neon-tech.png",         label: "Neon Dreams",         section: "hero" },
  hero_5:    { url: "/__l5e/assets-v1/54af7167-3053-4109-9d15-d62c5cb54a11/josh-blue-portrait.png",     label: "Rembrandt",           section: "hero" },
  hero_6:    { url: "/gallery/violet-haze.webp",           label: "Violet Haze",         section: "hero" },
  creator_1: { url: "/__l5e/assets-v1/3dc187cd-d331-42ac-b90e-6ba5a466a297/glitter-bath.jpg",           label: "Boudoir Editorial",   section: "creator" },
  creator_2: { url: "/gallery/violet-haze.webp",           label: "Velvet Fantasy",      section: "creator" },
  creator_3: { url: "/__l5e/assets-v1/6f524678-eb51-4d86-9809-9ed18cdfec07/blonde-selfie.png",          label: "Golden Seduction",    section: "creator" },
  creator_4: { url: "/__l5e/assets-v1/9a42cb3e-bbff-4acc-8f70-7d07dbfb0144/josh-pink-mic.png",          label: "Neon Temptation",     section: "creator" },
  creator_5: { url: "/gallery/ski-selfie.jpg",             label: "Luxury Suite",        section: "creator" },
  creator_6: { url: "/gallery/ichroma-cover.webp",         label: "Private Collection",  section: "creator" },
  "studio-example-golden-hour-perf": { url: "/sample-photos/fire-street.png", label: "Golden Hour", section: "studio_examples" },
  "studio-example-tokyo-rain": { url: "/__l5e/assets-v1/88e82182-edda-4bad-88cc-8c303adf6840/demo-tokyo-rain-1.png", label: "Tokyo Rain", section: "studio_examples" },
  "studio-example-editorial-split": { url: "/sample-photos/red-dreads-chain.png", label: "Editorial", section: "studio_examples" },
  "studio-example-concert-stage": { url: "/__l5e/assets-v1/b7648a1b-297a-48cd-be0f-2effe57dc46f/josh-stage-shades.jpg", label: "Stage", section: "studio_examples" },
  "studio-example-gold-luxury": { url: "/sample-photos/balloon-josh.png", label: "Gold Luxury", section: "studio_examples" },
  "studio-example-yuki-editorial": { url: "/sample-photos/model-yuki-1.jpg", label: "Yuki · Editorial", section: "studio_examples" },
};

function buildDefaults(): Record<SiteImageKey, string> {
  return Object.fromEntries(
    Object.entries(SITE_IMAGE_DEFAULTS).map(([k, v]) => [k, v.url]),
  ) as Record<SiteImageKey, string>;
}

const SiteImagesContext = createContext<Record<string, string>>(buildDefaults());

export function useSiteImage(key: SiteImageKey): string {
  const ctx = useContext(SiteImagesContext);
  return ctx[key] ?? SITE_IMAGE_DEFAULTS[key].url;
}

export function useFeatureMedia(feature: string, fallback: DemoMediaAsset): DemoMediaAsset {
  const images = useContext(SiteImagesContext);
  return resolveSiteMedia(fallback, images[`feature-box-${feature}`]);
}

export const SITE_IMAGES_REFRESH_EVENT = "site-images:refresh";

export function SiteImagesProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<Record<string, string>>(buildDefaults);

  useEffect(() => {
    let active = true;
    const refresh = () => fetch("/api/public/site-images", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows: Array<{ key: string; url: string; default_url?: string }> | null) => {
        if (!active || !rows?.length) return;
        setImages((prev) => {
          const next: Record<string, string> = buildDefaults();
          for (const row of rows) {
            if (!row.key.startsWith("feature-box-") || row.url !== row.default_url) next[row.key] = row.url;
          }
          return next;
        });
      })
      .catch(() => {});
    void refresh();
    window.addEventListener(SITE_IMAGES_REFRESH_EVENT, refresh);
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(SITE_IMAGES_REFRESH_EVENT) : null;
    if (channel) channel.onmessage = () => { void refresh(); };
    return () => { active = false; window.removeEventListener(SITE_IMAGES_REFRESH_EVENT, refresh); channel?.close(); };
  }, []);

  return <SiteImagesContext.Provider value={images}>{children}</SiteImagesContext.Provider>;
}
