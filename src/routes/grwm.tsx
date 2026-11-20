import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PerformanceVariantWorkflow } from "@/components/performance/PerformanceVariantWorkflow";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { FeatureTopBox } from "@/components/visual/FeatureTopBox";
import "@/components/performance/genjutsu.css";

export const Route = createFileRoute("/grwm")({
  head: () => ({
    meta: [
      { title: "Get Ready With Me — Aurora" },
      { name: "description", content: "Turn a mirror clip into a styled vanity moment with your own face and outfit." },
      { property: "og:title", content: "Get Ready With Me — Aurora" },
      { property: "og:description", content: "Restyle the look. Keep the moment. Powered by Genjutsu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GrwmPage,
});

function GrwmPage() {
  const { user } = useAuth();
  return <main className="genjutsu min-h-screen pb-24">
    <div className="genjutsu-inner">
      <header className="genjutsu-nav">
        <div className="flex items-center gap-3">
          <Link to="/perform-anywhere" aria-label="Back to Perform Anywhere" className="text-muted-foreground"><ArrowLeft size={16} /></Link>
          <strong>GET READY WITH ME · GENJUTSU</strong>
        </div>
      </header>
      <FeatureTopBox feature="grwm" className="mx-0 mb-6 sm:mx-0" />
      <section aria-label="Get Ready With Me" className="genjutsu-band">
        {user ? <PerformanceVariantWorkflow kind="build_scene" mode="anywhere" compact experience="grwm" /> : <Button asChild><Link to="/auth" search={{ next: "/grwm" }}>Sign in to create</Link></Button>}
      </section>
    </div>
  </main>;
}
