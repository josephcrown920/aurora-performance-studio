import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/gifts")({
  head: () => ({
    meta: [
      { title: "Gift Cards — Aurora" },
      { name: "description", content: "Buy, give out and redeem Aurora gift cards for Aura credits or Pro." },
      { property: "og:title", content: "Gift Cards — Aurora" },
      { property: "og:description", content: "Buy, give out and redeem Aurora gift cards for Aura credits or Pro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
