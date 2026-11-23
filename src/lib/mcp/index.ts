import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listGenerations from "./tools/list-generations";
import listComfyApps from "./tools/list-comfy-apps";
import getAuraBalance from "./tools/get-aura-balance";
import listFeatures from "./tools/list-features";
import listImageModels from "./tools/list-image-models";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "aurora-performance-studio",
  title: "Aurora Performance studio",
  version: "0.2.0",
  instructions:
    "Tools for Aurora Performance studio. Browse the creator's generations and ComfyUI apps, check their Aura balance, and list Aurora's features and image models. All tools act as the signed-in creator.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
    requireOAuthClientClaim: true,
  }),
  tools: [listGenerations, listComfyApps, getAuraBalance, listFeatures, listImageModels],
});
