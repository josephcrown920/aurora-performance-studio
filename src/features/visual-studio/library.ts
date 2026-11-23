import libraryAsset from "./assets/library.asset.json";
import gardenAsset from "./assets/garden.asset.json";
import poolAsset from "./assets/pool.asset.json";
import fieldAsset from "./assets/field.asset.json";
import atriumAsset from "./assets/atrium.asset.json";
import courtyardAsset from "./assets/courtyard.asset.json";
import fashionAsset from "./assets/fashion.asset.json";
import productAsset from "./assets/product.asset.json";
import objectAsset from "./assets/objects.asset.json";
import poseAsset from "./assets/pose.asset.json";
import type { ElementRole } from "./document";
const interior = libraryAsset.url;
const wide = fieldAsset.url;
const portrait = poseAsset.url;
const action = fashionAsset.url;
const hero = atriumAsset.url;

export const CATEGORIES = ["Environments", "Fashion", "Product", "Objects", "Cinematic Poses"] as const;
export type LibraryItem = { id: string; name: string; category: typeof CATEGORIES[number]; role: ElementRole; image: string; description: string };
export const LIBRARY: LibraryItem[] = [
  { id: "classic-library", name: "Classic library", category: "Environments", role: "Environment", image: interior, description: "Wood-paneled classic library, tall bookshelves, leather chairs, warm reading lamps" },
  { id: "sculptural-garden", name: "Sculptural garden", category: "Environments", role: "Environment", image: gardenAsset.url, description: "Sculptural garden with stone forms, clipped hedges and open sky" },
  { id: "geothermal-pool", name: "Geothermal pool", category: "Environments", role: "Environment", image: poolAsset.url, description: "Geothermal pool, mineral-blue water, volcanic rock and rising steam" },
  { id: "vintage-couch", name: "Field & vintage couch", category: "Environments", role: "Environment", image: wide, description: "Grassy field with a vintage couch, cinematic open countryside" },
  { id: "golden-atrium", name: "Golden glass atrium", category: "Environments", role: "Environment", image: atriumAsset.url, description: "Golden glass atrium with sculptural architecture and warm sunlight" },
  { id: "european-courtyard", name: "European courtyard", category: "Environments", role: "Environment", image: courtyardAsset.url, description: "Old European courtyard, weathered stone, arched doorways and climbing vines" },
  { id: "tailored", name: "Sculptural tailoring", category: "Fashion", role: "Fashion", image: portrait, description: "Sculptural tailoring, oversized structured jacket, editorial styling" },
  { id: "streetwear", name: "Contemporary streetwear", category: "Fashion", role: "Fashion", image: action, description: "Contemporary streetwear, layered textiles and statement silhouette" },
  { id: "fragrance", name: "Glass fragrance", category: "Product", role: "Product", image: productAsset.url, description: "Minimal glass fragrance bottle, crisp product photography" },
  { id: "sneaker", name: "Sculptural sneaker", category: "Product", role: "Product", image: productAsset.url, description: "Sculptural sneaker on a clean plinth, precise material detail" },
  { id: "chrome", name: "Chrome sculpture", category: "Objects", role: "Object", image: objectAsset.url, description: "Polished chrome sculpture reflecting prismatic light" },
  { id: "chair", name: "Vintage lounge chair", category: "Objects", role: "Object", image: objectAsset.url, description: "Vintage lounge chair, elegant curved form, tactile fabric" },
  { id: "profile", name: "Quiet profile", category: "Cinematic Poses", role: "Pose", image: portrait, description: "Quiet profile pose, relaxed shoulders, gaze outside the frame" },
  { id: "walking", name: "Walking into frame", category: "Cinematic Poses", role: "Pose", image: action, description: "Walking into frame, confident stride, natural candid body language" },
];
export const LOOKS = [
  { id: "iphone", name: "iPhone", image: action, treatment: "natural", prompt: "Candid iPhone photography, natural available light, authentic everyday texture" },
  { id: "pro", name: "Pro Camera", image: portrait, treatment: "crisp", prompt: "Professional camera, precise focus, lifelike textures, balanced dynamic range" },
  { id: "kodak", name: "Analog Kodak", image: wide, treatment: "warm", prompt: "Analog Kodak-inspired color film, warm tones, organic grain" },
  { id: "flash", name: "Flash Point-and-Shoot", image: action, treatment: "flash", prompt: "Direct on-camera flash, point-and-shoot photography, spontaneous moment, hard shadows" },
  { id: "leica", name: "Leica Street", image: portrait, treatment: "crisp", prompt: "Leica-inspired street photography, documentary realism, decisive moment" },
  { id: "postcard", name: "Retro Postcard", image: wide, treatment: "warm", prompt: "Retro postcard palette, nostalgic sunlit colors and soft printed texture" },
  { id: "faded", name: "Analog Faded", image: wide, treatment: "faded", prompt: "Faded analog film, lifted blacks, muted colors and delicate grain" },
  { id: "indie", name: "A24-inspired Indie Film", image: interior, treatment: "indie", prompt: "Independent cinema, intimate framing, available light, restrained colors, subtle film grain; no logos" },
  { id: "still", name: "Soft Shadow Still Life", image: interior, treatment: "faded", prompt: "Soft shadow still life, sculptural composition, diffused studio daylight" },
  { id: "vogue", name: "Vogue Editorial", image: portrait, treatment: "crisp", prompt: "High-fashion magazine editorial, deliberate styling, sculptural light, no text or logos" },
  { id: "y2k", name: "Y2K Editorial", image: action, treatment: "flash", prompt: "Y2K fashion editorial, bold flash, metallic details and playful futuristic styling" },
  { id: "ilford", name: "Ilford B&W", image: portrait, treatment: "mono", prompt: "Ilford-inspired black-and-white film, rich monochrome contrast and natural grain" },
];
export function libraryImage(id?: string) { return LIBRARY.find(item => item.id === id)?.image; }