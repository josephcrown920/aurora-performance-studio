/** Aurora VFX catalog: executable pixel looks and declarative camera/motion presets.
 * Motion presets require a renderer with depth/camera tracking; do not claim
 * a completed bullet-time or earth-zoom render from metadata alone.
 */
export type AuroraEffectId =
  | "night-vision" | "cold-vision" | "thermal-vision" | "infrared"
  | "vhs-glitch" | "cinematic-rain" | "bullet-time" | "earth-zoom"
  | "gold-grill-mouth-zoom" | "hyper-switch" | "speed-ramp"
  | "freeze-frame" | "dolly-zoom" | "whip-pan" | "strobe";
export type EffectKind = "pixel" | "composite" | "camera" | "temporal";
export interface AuroraEffect {
  id: AuroraEffectId;
  title: string;
  kind: EffectKind;
  description: string;
  requires: readonly string[];
  supportedByLocalPreview: boolean;
  prompt: string;
}
export const AURORA_VFX_PRESETS: readonly AuroraEffect[] = [
  {id:"night-vision",title:"Night Vision",kind:"pixel",description:"Green phosphor low-light surveillance",requires:[],supportedByLocalPreview:true,prompt:"green monochrome night-vision, subtle grain, optical vignette"},
  {id:"cold-vision",title:"Cold Vision",kind:"pixel",description:"Icy blue high-contrast sensor look",requires:[],supportedByLocalPreview:true,prompt:"cold cyan blue spectral imaging, deep shadows"},
  {id:"thermal-vision",title:"Thermal Vision",kind:"pixel",description:"False-color heat-map simulation (artistic, not actual temperature measurement)",requires:[],supportedByLocalPreview:true,prompt:"stylized false-color thermal camera"},
  {id:"infrared",title:"Infrared",kind:"pixel",description:"Monochrome infrared-inspired contrast",requires:[],supportedByLocalPreview:true,prompt:"high contrast monochrome infrared surveillance"},
  {id:"vhs-glitch",title:"VHS Glitch",kind:"composite",description:"Analog distortion, chromatic fringing and scan lines",requires:["compositor"],supportedByLocalPreview:false,prompt:"analog VHS tracking glitches, chromatic aberration"},
  {id:"cinematic-rain",title:"Cinematic Rain",kind:"composite",description:"Rain streaks and wet reflections",requires:["compositor","rain-overlay"],supportedByLocalPreview:false,prompt:"cinematic rain, wet street reflections"},
  {id:"bullet-time",title:"Bullet Time",kind:"temporal",description:"Subject freezes while virtual camera orbits",requires:["depth-or-multiview","camera-renderer"],supportedByLocalPreview:false,prompt:"freeze subject in time, orbit camera smoothly 180 degrees"},
  {id:"earth-zoom",title:"Earth Zoom",kind:"camera",description:"Orbit-to-ground camera descent",requires:["licensed-earth-imagery","camera-renderer"],supportedByLocalPreview:false,prompt:"continuous cinematic zoom from orbit down to subject location"},
  {id:"gold-grill-mouth-zoom",title:"Gold Grill Mouth Zoom",kind:"camera",description:"Macro push through gold grill into next scene",requires:["masking","camera-renderer"],supportedByLocalPreview:false,prompt:"macro push toward gold grill teeth, transition through mouth into new scene"},
  {id:"hyper-switch",title:"Hyper Switch",kind:"temporal",description:"Beat-synced rapid outfit, light and location switching",requires:["beat-grid","multi-shot-assets","compositor"],supportedByLocalPreview:false,prompt:"rapid beat-synced outfit, lighting and location jump cuts with locked face"},
  {id:"speed-ramp",title:"Speed Ramp",kind:"temporal",description:"Variable-speed action with optical-flow interpolation",requires:["time-remap"],supportedByLocalPreview:false,prompt:"smooth action speed ramp from slow motion to fast motion"},
  {id:"freeze-frame",title:"Freeze Frame",kind:"temporal",description:"Hold a selected frame",requires:["timeline"],supportedByLocalPreview:false,prompt:"dramatic freeze frame"},
  {id:"dolly-zoom",title:"Dolly Zoom",kind:"camera",description:"Vertigo lens compensation effect",requires:["camera-renderer"],supportedByLocalPreview:false,prompt:"dolly zoom, subject scale constant as background perspective shifts"},
  {id:"whip-pan",title:"Whip Pan",kind:"camera",description:"Fast camera sweep transition",requires:["camera-renderer"],supportedByLocalPreview:false,prompt:"fast whip pan transition"},
  {id:"strobe",title:"Strobe",kind:"temporal",description:"Beat-synced flashes, photosensitivity warning required",requires:["timeline","photosensitivity-warning"],supportedByLocalPreview:false,prompt:"subtle beat-synced light flashes"},
];
export function getAuroraEffect(id: string): AuroraEffect | undefined {
  return AURORA_VFX_PRESETS.find(effect => effect.id === id);
}
/** Apply genuine Canvas2D pixel transformations to an ImageData frame.
 * The thermal palette is a visual approximation, not physical heat sensing.
 */
export function applyAuroraPixelEffect(frame: ImageData, id: AuroraEffectId, intensity = 1): ImageData {
  if (!["night-vision","cold-vision","thermal-vision","infrared"].includes(id)) {
    throw new Error("This effect requires a compositor, timeline or camera renderer");
  }
  const amount = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 1));
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    const r=d[i],g=d[i+1],b=d[i+2],lum=0.2126*r+0.7152*g+0.0722*b;
    let nr=r,ng=g,nb=b;
    if(id==="night-vision"){nr=lum*.13;ng=Math.min(255,lum*1.4+20);nb=lum*.12;}
    if(id==="cold-vision"){nr=lum*.38;ng=Math.min(255,lum*.95+15);nb=Math.min(255,lum*1.4+30);}
    if(id==="infrared"){nr=ng=nb=Math.max(0,Math.min(255,(lum-110)*1.35+128));}
    if(id==="thermal-vision"){const t=lum/255;nr=Math.min(255,Math.max(0,(t-.25)*510));ng=Math.min(255,Math.max(0,255-Math.abs(t-.55)*510));nb=Math.min(255,Math.max(0,(.65-t)*510));}
    d[i]=r+(nr-r)*amount;d[i+1]=g+(ng-g)*amount;d[i+2]=b+(nb-b)*amount;
  }
  return frame;
}
