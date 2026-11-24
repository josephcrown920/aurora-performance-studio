import { capabilities, estimatedAura, validateDocument, type ElementRole, type Reference, type StudioDocument } from "./document";
import { LOOKS } from "./library";

export type CanvasKind = "identity" | "secondary" | "environment" | "style" | "prompt" | "output";
export const SECONDARY_ROLES: ElementRole[] = ["Fashion", "Product", "Object", "Pose"];
export const CANVAS_NODES: { id: CanvasKind; x: number; y: number }[] = [
  { id: "identity", x: 0, y: 0 }, { id: "secondary", x: 0, y: 240 },
  { id: "environment", x: 0, y: 480 }, { id: "style", x: 0, y: 720 },
  { id: "prompt", x: 400, y: 260 }, { id: "output", x: 800, y: 260 },
];
export const CANVAS_EDGES: { id: string; source: CanvasKind; target: CanvasKind }[] = [
  ...(["identity", "secondary", "environment", "style"] as const).map(source => ({ id: `${source}-prompt`, source, target: "prompt" as const })),
  { id: "prompt-output", source: "prompt", target: "output" },
];
export function groupElements(elements: Reference[]) {
  return {
    identity: elements.filter(e => e.role === "Subject"),
    secondary: elements.filter(e => SECONDARY_ROLES.includes(e.role)),
    environment: elements.filter(e => e.role === "Environment"),
  };
}
export function canvasSummary(doc: StudioDocument) {
  const groups = groupElements(doc.elements);
  const cap = capabilities(doc.kind, doc.model);
  return { identityCount: groups.identity.length, secondaryCount: groups.secondary.length, environmentCount: groups.environment.length,
    lookName: LOOKS.find(l => l.id === doc.look)?.name ?? "No style", blocker: cap.blocker || validateDocument(doc), estimate: estimatedAura(doc), maxRefs: cap.maxRefs };
}