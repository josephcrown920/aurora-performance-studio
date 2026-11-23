import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_aura_balance",
  title: "Get my Aura balance",
  description: "Show the signed-in creator's remaining Aura credits and current plan.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const { data, error } = await supabaseForUser(ctx)
      .from("profiles")
      .select("credits, plan")
      .eq("user_id", ctx.getUserId()!)
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const balance = { aura: Number(data?.credits ?? 0), plan: String(data?.plan ?? "free") };
    return { content: [{ type: "text", text: `${balance.aura} Aura · ${balance.plan} plan` }], structuredContent: { balance } };
  },
});
