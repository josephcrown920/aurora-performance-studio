import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PerformAnywhereWorkspace } from "@/components/performance/PerformAnywhereWorkspace";

export const Route = createLazyFileRoute("/perform-anywhere")({ component: PerformAnywhere });

function PerformAnywhere() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  useEffect(() => { if (search.experience === "grwm") void navigate({ to: "/grwm", replace: true }); }, [search.experience, navigate]);
  return <PerformAnywhereWorkspace grwm={false} onExperienceChange={() => void navigate({ to: "/grwm" })} />;
}
