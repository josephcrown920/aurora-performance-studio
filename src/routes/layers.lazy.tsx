import { createLazyFileRoute } from "@tanstack/react-router";
import { AuroraLayersStudio } from "@/components/layers/AuroraLayersStudio";

// Layers is a dedicated still-image editing workspace, not Guy Studio.
export const Route = createLazyFileRoute("/layers")({ component: AuroraLayersStudio });
