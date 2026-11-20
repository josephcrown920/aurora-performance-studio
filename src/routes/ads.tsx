import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CANONICAL_ORIGIN } from "@/lib/seo";

type AdsSearch = { generationId?: string };

export const Route = createFileRoute("/ads")({
  validateSearch: (search: Record<string, unknown>): AdsSearch => {
    return z.object({ generationId: z.string().uuid().optional() }).parse(search);
  },
  head: () => ({
    meta: [
      { title: "Ads Studio — Aurora" },
      { name: "description", content: "Plan campaign objectives, audiences, budgets and creative for Meta, Instagram, WhatsApp, TikTok and Google advertising." },
      { property: "og:title", content: "Ads Studio — Aurora" },
      { property: "og:description", content: "Build and review multi-platform advertising plans and export them to your Ads Manager." },
      { property: "og:url", content: `${CANONICAL_ORIGIN}/ads` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${CANONICAL_ORIGIN}/ads` }],
  }),
});