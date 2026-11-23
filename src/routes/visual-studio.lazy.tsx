import { createLazyFileRoute } from "@tanstack/react-router";
import VisualStudio from "@/features/visual-studio/VisualStudio";

export const Route = createLazyFileRoute("/visual-studio")({ component: VisualStudio });