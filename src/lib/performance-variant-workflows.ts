export type PerformanceVariantKind = "build_scene" | "luxury_interior";

export type ReferenceSlot = {
  id: string;
  label: string;
  guidance: string;
  /** Optional roles can be left empty; the scene is built from whatever is supplied. */
  optional?: boolean;
};

export type AnglePreset = {
  id: string;
  label: string;
  direction: string;
};

export const REANGLE_PRESETS: AnglePreset[] = [
  { id: "side_superclose", label: "Side-profile super close", direction: "Super-close side profile, shallow depth of field, preserve facial geometry and skin texture." },
  { id: "wide_behind", label: "Wide from behind", direction: "Wide shot from behind, preserve wardrobe, silhouette, set geography and prop placement." },
  { id: "low_angle", label: "Low angle", direction: "Low hero angle looking upward, same subject, outfit, scene and practical lighting." },
  { id: "extreme_face", label: "Extreme face close-up", direction: "Extreme facial close-up with ARRI cinema skin rendering and shallow depth of field." },
  { id: "over_shoulder", label: "Over shoulder", direction: "Over-the-shoulder composition revealing the same environment and action." },
  { id: "dutch", label: "Dutch angle", direction: "Controlled Dutch angle with the same scene geometry and subject continuity." },
];

export const VEHICLES = ["Maybach", "Rolls-Royce", "Lamborghini", "Bentley", "Private jet", "Custom"] as const;
export const LUXURY_INTERIOR_PRESETS: AnglePreset[] = VEHICLES.map((vehicle) => ({
  id: `interior_${vehicle.toLowerCase().replace(/[^a-z]+/g, "_")}`,
  label: `${vehicle} interior`,
  direction: `Place the same seated performer in a ${vehicle} interior. Preserve identity, outfit, seated framing, action and through-window camera position.`,
}));

export const PERFORMANCE_VARIANT_CATALOG = {
  build_scene: {
    label: "Build a Scene",
    description: "Five-role reference composition, one approved base, then continuity-locked re-angles.",
    references: [
      { id: "identity", label: "Selfie", guidance: "Clear face and identity source." },
      { id: "outfit", label: "Outfit", guidance: "Full look, fabric and accessories.", optional: true },
      { id: "location", label: "Location", guidance: "The environment and practical lighting.", optional: true },
      { id: "composition", label: "Pose", guidance: "Body pose and camera framing.", optional: true },
      { id: "prop", label: "Car", guidance: "The exact hero car or prop to preserve.", optional: true },
      { id: "extra_1", label: "More", guidance: "Extra style, detail or angle reference.", optional: true },
      { id: "extra_2", label: "More", guidance: "Extra style, detail or angle reference.", optional: true },
      { id: "extra_3", label: "More", guidance: "Extra style, detail or angle reference.", optional: true },
      { id: "extra_4", label: "More", guidance: "Extra style, detail or angle reference.", optional: true },
      { id: "extra_5", label: "More", guidance: "Extra style, detail or angle reference.", optional: true },
    ] satisfies ReferenceSlot[],
  },
  luxury_interior: {
    label: "Luxury Interior",
    description: "Through-window seated performance with identity and interior continuity.",
    references: [
      { id: "composition", label: "Window composition", guidance: "Required through-window seated framing." },
      { id: "interior", label: "Interior", guidance: "Required cabin materials and layout." },
      { id: "identity", label: "Identity", guidance: "Required subject identity and default outfit." },
    ] satisfies ReferenceSlot[],
  },
} as const;

const slotsOf = (kind: PerformanceVariantKind): readonly ReferenceSlot[] => PERFORMANCE_VARIANT_CATALOG[kind].references;

/** Roles that must be filled before a scene can be built. */
export function requiredReferenceIds(kind: PerformanceVariantKind, swap?: SwapMode): string[] {
  const base = slotsOf(kind).filter((reference) => !reference.optional).map((reference) => reference.id);
  if (kind !== "build_scene" || !swap) return base;
  return [...new Set([...base, ...SWAP_MODES[swap].requires])];
}

/** Every role a draft may carry, required or optional. */
export function allowedReferenceIds(kind: PerformanceVariantKind): string[] {
  return slotsOf(kind).map((reference) => reference.id);
}

/** What the creator wants Genjutsu to change; each mode names the references it needs. */
export const SWAP_MODES = {
  person: { label: "Swap person", requires: ["identity"], direction: "Swap the person: the Character reference becomes the performer. Keep the scene, pose and camera; replace face, body and likeness with the Character reference exactly." },
  outfit: { label: "Swap outfit", requires: ["identity", "outfit"], direction: "Swap the outfit: keep the performer's exact identity and dress them precisely in the Clothing reference, including fabric, colour and accessories." },
  object: { label: "Swap object", requires: ["identity", "prop"], direction: "Swap the object: replace the hero object, car or product with the Props reference exactly. Keep the performer, outfit and scene unchanged." },
  scene: { label: "Full scene", requires: ["identity"], direction: "Build the full scene: combine the Character, Clothing, Location and Props references into one cinematic performance image." },
} as const satisfies Record<string, { label: string; requires: readonly string[]; direction: string }>;
export type SwapMode = keyof typeof SWAP_MODES;
export function parseSwapMode(value: string | undefined | null): SwapMode {
  return value && value in SWAP_MODES ? (value as SwapMode) : "scene";
}

/** Draft settings that steer rendering and must not be pasted into prompts as scene text. */
export const NON_PROMPT_SETTINGS = new Set(["resolution", "swap", "motionModel"]);