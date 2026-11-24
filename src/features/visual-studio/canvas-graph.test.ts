import { describe, expect, test } from "bun:test";
import { CANVAS_EDGES, CANVAS_NODES, canvasSummary, groupElements } from "./canvas-graph";
import { emptyDocument, type ElementRole, type Reference } from "./document";

describe("Visual Studio canvas graph", () => {
  test("every edge endpoint exists", () => {
    const ids = CANVAS_NODES.map(n => n.id);
    for (const edge of CANVAS_EDGES) { expect(ids).toContain(edge.source); expect(ids).toContain(edge.target); }
  });
  test("prompt has exactly four reference inputs", () => {
    expect(CANVAS_EDGES.filter(e => e.target === "prompt").map(e => e.source).sort()).toEqual(["environment", "identity", "secondary", "style"]);
  });
  test("references retain their assigned groups", () => {
    const roles: ElementRole[] = ["Subject", "Fashion", "Product", "Object", "Pose", "Environment"];
    const refs: Reference[] = roles.map(role => ({ id: role, name: role, role, url: "https://example.com/reference.jpg" }));
    const grouped = groupElements(refs);
    expect(grouped.identity.map(e => e.role)).toEqual(["Subject"]);
    expect(grouped.secondary.map(e => e.role)).toEqual(["Fashion", "Product", "Object", "Pose"]);
    expect(grouped.environment.map(e => e.role)).toEqual(["Environment"]);
  });
  test("empty draft blocks generation", () => { expect(canvasSummary(emptyDocument()).blocker.length).toBeGreaterThan(0); });
  test("filled draft reports references and selected look", () => {
    const doc = emptyDocument(); doc.prompt = "Portrait in a courtyard"; doc.look = "kodak";
    doc.elements = (["Subject", "Fashion", "Environment"] as const).map(role => ({ id: role, name: role, role, url: "https://example.com/reference.jpg" }));
    const summary = canvasSummary(doc);
    expect(summary.identityCount).toBe(1); expect(summary.secondaryCount).toBe(1); expect(summary.environmentCount).toBe(1);
    expect(summary.lookName).toBe("Analog Kodak"); expect(summary.blocker).toBe(""); expect(summary.maxRefs).toBe(6);
  });
});