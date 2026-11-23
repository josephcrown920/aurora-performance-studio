import { defineTool } from "@lovable.dev/mcp-js";
import { KIE_IMAGE_FAMILIES } from "../../kie-image";

export default defineTool({
  name: "list_image_models",
  title: "List image models",
  description: "List the image generation and editing models available in Aurora, with how many reference photos each can edit with.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => {
    const models = KIE_IMAGE_FAMILIES.map((f) => ({ id: f.id, name: f.name, note: f.note, maxReferences: f.maxRefs }));
    return { content: [{ type: "text", text: models.map((m) => `${m.name}: ${m.note}`).join("\n") }], structuredContent: { models } };
  },
});
