import React, { useState } from 'react';
import { 
  Camera, Sun, Music, Film, Sliders, Sparkles, Wand2, Info, Eye, Type, Check, RefreshCw, Layers
} from 'lucide-react';
import { Scene, CinematicSettings } from '../types';

export const DEFAULT_CINEMATIC_SETTINGS: CinematicSettings = {
  cameraPathType: 'Orbit',
  horizontalPanAngle: 45,
  verticalTiltPitch: 10,
  zoomFocalLength: 50,
  orbitalRotation: 120,
  cameraRollCant: 0,
  motionSpeedMultiplier: 1.0,
  cinematicFrameRate: 24,
  dynamicShutterAngle: 180,
  apertureDepthOfField: 2.8,
  lensCoating: 'Anamorphic Blue Flare',
  noiseSeed: 485921,
  veoPromptWeight: 75,
  lipSyncVoice: 'Zephyr',
  lipSyncDialogue: '',
  backingFoley: 'Synth Drone',
  dialoguePitchShift: 0,
  acousticReverb: 'Dry Studio',
  volumetricFogDensity: 20,
  lightTemperatureKelvin: 5600,
  colorGradingStyle: 'Teal & Orange',
  aspectRatio: '16:9',
  encodingBitrateTarget: 32,
  keyframeInterpolation: 'Bezier Ease-In-Out',
  temporalConsistency: 'High',
  hdrColorContrast: 'Cinematic HDR',
  visualGrainIntensity: 'Fine 35mm Grain',
  cfgScale: 7.5,
  motionBlurSeverity: 'Medium',
  cameraShakingFreq: 1.2,
  renderEngineMode: 'Veo 3.1 Cinematic High-Fidelity'
};

// Preset reference images for Image to Video & Lip-Sync workflows
export const REFERENCE_IMAGES = [
  { 
    id: 'ref_josh_hoodie', 
    name: 'Actor Josh (Hoodie Style)', 
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
    desc: 'Sleek dark hooded setup, perfect for dramatic narratives and urban scenes.'
  },
  { 
    id: 'ref_cyber_invest', 
    name: 'Cyber Investigator', 
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
    desc: 'Neon rim light, wet leather jacket. Ultimate cyberpunk aesthetic.'
  },
  { 
    id: 'ref_space_ast', 
    name: 'Mysterious Astronaut', 
    url: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&q=80&w=400',
    desc: 'Golden visor reflections, clinical spacesuit textures. Sci-Fi portal anchor.'
  },
  { 
    id: 'ref_elf_princess', 
    name: 'Luminous Elf', 
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    desc: 'Bioluminescent halo sparks, ethereal pastel fantasy vibe.'
  }
];

interface MotionStudioProps {
  scene: Scene;
  onChange: (settings: CinematicSettings) => void;
  onApplyToAll: (settings: CinematicSettings) => void;
  onTriggerVeoGenerate: (prompt: string, startImage: string | null, customSettings: CinematicSettings) => void;
  isGeneratingVideo: boolean;
  onTriggerGeminiGenerateImage?: (prompt: string, size?: '1k' | '2k' | '4k', aspectRatio?: string, quality?: 'speed' | 'quality') => void;
  onTriggerGeminiUpscaleImage?: (imageUrl: string) => void;
  onTriggerGeminiUpscaleVideo?: (videoUrl: string) => void;
  deductCredits?: (amount: number) => boolean;
}

export default function MotionStudio({ 
  scene, 
  onChange, 
  onApplyToAll, 
  onTriggerVeoGenerate,
  isGeneratingVideo,
  onTriggerGeminiGenerateImage,
  onTriggerGeminiUpscaleImage,
  onTriggerGeminiUpscaleVideo,
  deductCredits
}: MotionStudioProps) {
  const currentSettings = scene.settings || { ...DEFAULT_CINEMATIC_SETTINGS };
  const [activeTab, setActiveTab] = useState<'camera' | 'lens' | 'lip' | 'veo' | 'intel' | 'music'>('camera');
  
  // Local state for temporary changes / custom generator
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState(scene.visualStylePrompt || '');
  const [lipSyncDraft, setLipSyncDraft] = useState(currentSettings.lipSyncDialogue || '');
  const [showAppliedSuccess, setShowAppliedSuccess] = useState(false);

  // New Image Generator spec selections
  const [genSize, setGenSize] = useState<'1k' | '2k' | '4k'>('1k');
  const [genAspectRatio, setGenAspectRatio] = useState<string>('16:9');
  const [genQuality, setGenQuality] = useState<'speed' | 'quality'>('speed');

  // Music Lab states
  const [musicPrompt, setMusicPrompt] = useState(scene.soundFx || '');
  const [musicType, setMusicType] = useState<'clip' | 'track'>('clip');
  const [musicUseImage, setMusicUseImage] = useState(false);
  const [isGeneratingMusic, setIsGeneratingMusic] = useState(false);
  const [musicError, setMusicError] = useState('');

  // Sync music prompt with scene soundFx if scene changes
  React.useEffect(() => {
    setMusicPrompt(scene.soundFx || '');
  }, [scene.shotNumber]);

  const handleComposeMusic = async () => {
    if (!musicPrompt.trim() || isGeneratingMusic) return;

    const creditAmount = musicType === 'track' ? 25 : 10;
    if (deductCredits && !deductCredits(creditAmount)) {
      return;
    }

    setIsGeneratingMusic(true);
    setMusicError('');

    try {
      const response = await fetch('/api/generate-music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: musicPrompt,
          durationType: musicType,
          imageBase64: musicUseImage ? scene.generatedImageUrl : null
        })
      });

      if (!response.ok) {
        throw new Error('Music synthesis server timeout.');
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      // Update scene settings
      const updated = {
        ...currentSettings,
        generatedMusicUrl: data.audioUrl,
        generatedMusicLyrics: data.lyrics,
        generatedMusicModel: data.model
      };
      onChange(updated);
    } catch (err: any) {
      console.error('Audio generation error:', err);
      setMusicError(err.message || 'Failed to communicate with Lyria synth clusters.');
    } finally {
      setIsGeneratingMusic(false);
    }
  };

  // Quick state update helper
  const updateSetting = <K extends keyof CinematicSettings>(key: K, value: CinematicSettings[K]) => {
    const updated = { ...currentSettings, [key]: value };
    onChange(updated);
  };

  const handleApplyToAll = () => {
    onApplyToAll(currentSettings);
    setShowAppliedSuccess(true);
    setTimeout(() => setShowAppliedSuccess(false), 2500);
  };

  return (
    <div id="motion-studio-container" className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden relative">
      <div className="absolute inset-0 grid-bg-dots opacity-20 pointer-events-none" />

      {/* Header Panel */}
      <div className="p-4 border-b border-[var(--border-color)] bg-[var(--surface-color)] flex items-center justify-between z-10 select-none">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-bg-surface text-brand-primary">
            <Sliders className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="font-display font-medium text-[var(--text-color)] text-sm">Cinematography Desk</h3>
            <p className="text-[10px] font-mono text-ui-text/80">SHOT 0{scene.shotNumber}: {scene.title.toUpperCase()}</p>
          </div>
        </div>
        <div className="text-[10px] font-mono bg-bg-surface px-2 py-0.5 rounded border border-ui-border text-ui-text/90">
          VEO CAPABILITIES
        </div>
      </div>

      {/* Navigation Tabs (30x parameter groups + Sandbox generator) */}
      <div className="flex items-center border-b border-ui-border bg-black/15 z-10 text-[11px] font-mono p-1 select-none overflow-x-auto scrollbar-none shrink-0">
        <button 
          onClick={() => setActiveTab('camera')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'camera' 
              ? 'bg-bg-surface opacity-80 hover:opacity-100 text-ui-text font-semibold' 
              : 'text-ui-text/80 hover:text-ui-text'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Camera & Motion (10)</span>
        </button>
        <button 
          onClick={() => setActiveTab('lens')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'lens' 
              ? 'bg-bg-surface text-ui-text font-semibold' 
              : 'text-ui-text/60 hover:text-ui-text'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span>Lens & Color (10)</span>
        </button>
        <button 
          onClick={() => setActiveTab('lip')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'lip' 
              ? 'bg-white/10 text-ui-text font-semibold' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>Lip Sync & Foley (6)</span>
        </button>
        <button 
          onClick={() => setActiveTab('veo')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'veo' 
              ? 'bg-gradient-to-r from-brand-primary/20 to-brand-accent/20 text-brand-accent font-semibold border border-brand-accent/20' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Veo Video Sandbox (4)</span>
        </button>
        <button 
          onClick={() => setActiveTab('intel')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'intel' 
              ? 'bg-gradient-to-r from-purple-500/20 to-brand-accent/20 text-purple-300 font-semibold border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
          <span>Gemini Intelligence (3)</span>
        </button>
        <button 
          onClick={() => setActiveTab('music')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all shrink-0 ${
            activeTab === 'music' 
              ? 'bg-gradient-to-r from-emerald-500/20 to-brand-accent/20 text-emerald-400 font-semibold border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.1)]' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Music className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Lyria Music Lab</span>
        </button>
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-4 z-10 space-y-4">
        
        {/* TAB 1: CAMERA & MOTION CONTROLS */}
        {activeTab === 'camera' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="font-mono text-[10px] text-brand-primary uppercase font-bold tracking-wider">Dynamic Camera Trajectory</span>
              <p className="text-gray-400 text-[11px] mt-0.5 mb-2.5">Configure spatial directions, cant values, and motion factors.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* 1. Camera Path Type */}
                <div>
                  <label className="block text-gray-400 mb-1">Camera Path Type</label>
                  <select 
                    value={currentSettings.cameraPathType} 
                    onChange={(e) => updateSetting('cameraPathType', e.target.value as any)}
                    className="w-full bg-[#111019] text-ui-text p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['Dolly', 'Pan', 'Tilt', 'Orbit', 'Crane', 'Roll', 'Steadicam', 'Handheld Jitter', 'Shoulder Mount', 'Drone Flyover'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Keyframe Interpolation */}
                <div>
                  <label className="block text-gray-400 mb-1">Keyframe Curve</label>
                  <select 
                    value={currentSettings.keyframeInterpolation} 
                    onChange={(e) => updateSetting('keyframeInterpolation', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['Linear', 'Bezier Ease-In-Out', 'Step', 'Elastic', 'Spring Dynamics'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Horizontal Pan slider */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Horizontal Pan Angle</span>
                    <span className="text-brand-primary font-mono">{currentSettings.horizontalPanAngle}°</span>
                  </div>
                  <input 
                    type="range" min="-180" max="180" 
                    value={currentSettings.horizontalPanAngle} 
                    onChange={(e) => updateSetting('horizontalPanAngle', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 4. Vertical Tilt slider */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Vertical Tilt Pitch</span>
                    <span className="text-brand-primary font-mono">{currentSettings.verticalTiltPitch}°</span>
                  </div>
                  <input 
                    type="range" min="-90" max="90" 
                    value={currentSettings.verticalTiltPitch} 
                    onChange={(e) => updateSetting('verticalTiltPitch', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 5. Z-axis Zoom Focal Length */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Lens Focal Length (Zoom)</span>
                    <span className="text-brand-primary font-mono">{currentSettings.zoomFocalLength}mm</span>
                  </div>
                  <input 
                    type="range" min="12" max="300" 
                    value={currentSettings.zoomFocalLength} 
                    onChange={(e) => updateSetting('zoomFocalLength', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 6. Orbital Rotation Angle */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Orbital Arc Rotation</span>
                    <span className="text-brand-primary font-mono">{currentSettings.orbitalRotation}°</span>
                  </div>
                  <input 
                    type="range" min="0" max="360" 
                    value={currentSettings.orbitalRotation} 
                    onChange={(e) => updateSetting('orbitalRotation', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 7. Camera Roll Cant (Dutch angle) */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Camera Roll / Dutch Cant</span>
                    <span className="text-brand-primary font-mono">{currentSettings.cameraRollCant}°</span>
                  </div>
                  <input 
                    type="range" min="-45" max="45" 
                    value={currentSettings.cameraRollCant} 
                    onChange={(e) => updateSetting('cameraRollCant', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 8. Motion Speed Multiplier */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Motion Speed Multiplier</span>
                    <span className="text-brand-primary font-mono">{currentSettings.motionSpeedMultiplier}x</span>
                  </div>
                  <input 
                    type="range" min="0.1" max="4" step="0.1"
                    value={currentSettings.motionSpeedMultiplier} 
                    onChange={(e) => updateSetting('motionSpeedMultiplier', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 9. Camera Shaking Frequency */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Intrusion Jitter (Shake)</span>
                    <span className="text-brand-primary font-mono">{currentSettings.cameraShakingFreq}Hz</span>
                  </div>
                  <input 
                    type="range" min="0" max="15" step="0.2"
                    value={currentSettings.cameraShakingFreq} 
                    onChange={(e) => updateSetting('cameraShakingFreq', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

                {/* 10. Shutter Angle */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Dynamic Shutter Angle</span>
                    <span className="text-brand-primary font-mono">{currentSettings.dynamicShutterAngle}°</span>
                  </div>
                  <input 
                    type="range" min="45" max="360" step="15"
                    value={currentSettings.dynamicShutterAngle} 
                    onChange={(e) => updateSetting('dynamicShutterAngle', Number(e.target.value))}
                    className="w-full accent-brand-primary"
                  />
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LENS, COLOR & LIGHTS CONTROLS */}
        {activeTab === 'lens' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="font-mono text-[10px] text-amber-500 uppercase font-bold tracking-wider">Atmospheric & Lens Controls</span>
              <p className="text-gray-400 text-[11px] mt-0.5 mb-2.5">Configure depth of field, light temperatures, grading styles, and fog.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* 1. Aperture Depth of Field */}
                <div>
                  <label className="block text-gray-400 mb-1">Aperture Size (Depth of Field)</label>
                  <select 
                    value={currentSettings.apertureDepthOfField} 
                    onChange={(e) => updateSetting('apertureDepthOfField', Number(e.target.value))}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {[0.95, 1.4, 2.8, 5.6, 8.0, 16.0].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">f/{v} {v <= 2.8 ? '(Shallow Depth)' : '(Deep Focus)'}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Lens Coating */}
                <div>
                  <label className="block text-gray-400 mb-1">Lens Coating Profile</label>
                  <select 
                    value={currentSettings.lensCoating} 
                    onChange={(e) => updateSetting('lensCoating', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['Anamorphic Blue Flare', 'Spherical Classic', 'Vintage Super-16', 'Holographic Laser Flare', 'Soft Fog', 'Infrared Spectrum'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Color Grading Style */}
                <div>
                  <label className="block text-gray-400 mb-1">Color Grading Profile</label>
                  <select 
                    value={currentSettings.colorGradingStyle} 
                    onChange={(e) => updateSetting('colorGradingStyle', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['Teal & Orange', 'Bleach Bypass', 'Vintage Kodachrome', 'Cyber-neon Pink/Cyan', 'Monochrome Noir', 'Technicolor Classic'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 4. Visual Grain Intensity */}
                <div>
                  <label className="block text-gray-400 mb-1">Digital Grain Intensity</label>
                  <select 
                    value={currentSettings.visualGrainIntensity} 
                    onChange={(e) => updateSetting('visualGrainIntensity', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['None', 'Fine 35mm Grain', 'Heavy 16mm Grain', 'Retro VHS Static'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 5. Motion Blur Severity */}
                <div>
                  <label className="block text-gray-400 mb-1">Shutter Motion Blur</label>
                  <select 
                    value={currentSettings.motionBlurSeverity} 
                    onChange={(e) => updateSetting('motionBlurSeverity', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['None', 'Low', 'Medium', 'High', 'Extreme'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 6. Contra HDR Model */}
                <div>
                  <label className="block text-gray-400 mb-1">Gamma Range (HDR)</label>
                  <select 
                    value={currentSettings.hdrColorContrast} 
                    onChange={(e) => updateSetting('hdrColorContrast', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                  >
                    {['Standard SDR', 'Cinematic HDR', 'Extreme Gamma', 'Soft Pastel'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 7. Volumetric Fog Density slider */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Volumetric Fog / Mist</span>
                    <span className="text-amber-500 font-mono">{currentSettings.volumetricFogDensity}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="100" 
                    value={currentSettings.volumetricFogDensity} 
                    onChange={(e) => updateSetting('volumetricFogDensity', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                {/* 8. Kelvins Light Temp */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Light Color Temperature</span>
                    <span className="text-amber-500 font-mono">{currentSettings.lightTemperatureKelvin}K</span>
                  </div>
                  <input 
                    type="range" min="1500" max="10000" step="100"
                    value={currentSettings.lightTemperatureKelvin} 
                    onChange={(e) => updateSetting('lightTemperatureKelvin', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                {/* 9. CFG Scale (AI Guidance) */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>CFG / Guidance Scale (AI alignment)</span>
                    <span className="text-amber-500 font-mono">{currentSettings.cfgScale}</span>
                  </div>
                  <input 
                    type="range" min="1.0" max="15.0" step="0.5"
                    value={currentSettings.cfgScale} 
                    onChange={(e) => updateSetting('cfgScale', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                {/* 10. Noise Seed Generator */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Deterministic Noise Seed</span>
                    <span className="text-amber-500 font-mono select-all">#{currentSettings.noiseSeed}</span>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      value={currentSettings.noiseSeed} 
                      onChange={(e) => updateSetting('noiseSeed', Number(e.target.value))}
                      className="flex-1 bg-[#111019] text-gray-200 p-1.5 rounded-lg border border-white/5 outline-none font-mono text-[11px]"
                    />
                    <button 
                      onClick={() => updateSetting('noiseSeed', Math.floor(Math.random() * 999999))}
                      className="p-1.5 bg-bg-surface opacity-80 border border-[var(--border-color)] rounded-lg hover:opacity-100 text-ui-text/80"
                      title="Randomize Seed"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FOLEY, VOICE & LIP SYNC CONTROLS */}
        {activeTab === 'lip' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="font-mono text-[10px] text-purple-400 uppercase font-bold tracking-wider">Smart Voice & Sound Foley Matrix</span>
              <p className="text-gray-400 text-[11px] mt-0.5 mb-2.5">Configure dialogue synthesizer script (Lip Sync) and background acoustic environments.</p>

              <div className="space-y-3">
                {/* 1. Speaking dialogue field (The Lip-Sync command text) */}
                <div>
                  <label className="block text-gray-400 mb-1 flex items-center justify-between">
                    <span>Dialogue Speech Script (Lip-Sync Trigger)</span>
                    <span className="text-[10px] bg-purple-500/10 px-1.5 py-0.5 rounded text-purple-400 font-mono uppercase font-bold">LIP SYNCHRONIZED</span>
                  </label>
                  <textarea 
                    rows={2}
                    value={lipSyncDraft} 
                    onChange={(e) => {
                      setLipSyncDraft(e.target.value);
                      updateSetting('lipSyncDialogue', e.target.value);
                    }}
                    placeholder="Enter speech or commentary for the actor to say in sync with their lip motions (e.g. 'We must cross the stargate now...')"
                    className="w-full bg-[#111019] text-gray-200 p-2.5 rounded-lg border border-white/5 focus:border-purple-500/40 outline-none text-xs font-sans resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* 2. Voice Selector */}
                  <div>
                    <label className="block text-gray-400 mb-1">Voice Profile model</label>
                    <select 
                      value={currentSettings.lipSyncVoice} 
                      onChange={(e) => updateSetting('lipSyncVoice', e.target.value as any)}
                      className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                    >
                      {['Kore', 'Zephyr', 'Puck', 'Fenrir', 'Charon'].map((v) => (
                        <option key={v} value={v} className="bg-[#111019]">{v} (Professional {v === 'Kore' || v === 'Zephyr' ? 'Female' : 'Male'})</option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Ambient Backing Foley */}
                  <div>
                    <label className="block text-gray-400 mb-1">Ambient Foley Drone</label>
                    <select 
                      value={currentSettings.backingFoley} 
                      onChange={(e) => updateSetting('backingFoley', e.target.value as any)}
                      className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                    >
                      {['Heavy Rain', 'Urban Subway', 'Wind Sweep', 'Synth Drone', 'Neon Buzz', 'Studio Silence', 'Electric Thunder'].map((v) => (
                        <option key={v} value={v} className="bg-[#111019]">{v}</option>
                      ))}
                    </select>
                  </div>

                  {/* 4. Dialogue Pitch Shift */}
                  <div>
                    <div className="flex justify-between text-gray-400 mb-1">
                      <span>Dialogue Pitch Shift</span>
                      <span className="text-purple-400 font-mono">{currentSettings.dialoguePitchShift > 0 ? `+${currentSettings.dialoguePitchShift}` : currentSettings.dialoguePitchShift} ST</span>
                    </div>
                    <input 
                      type="range" min="-12" max="12" step="1"
                      value={currentSettings.dialoguePitchShift} 
                      onChange={(e) => updateSetting('dialoguePitchShift', Number(e.target.value))}
                      className="w-full accent-purple-500"
                    />
                  </div>

                  {/* 5. Acoustic Reverb Space */}
                  <div>
                    <label className="block text-gray-400 mb-1">Reverb Space Acoustic</label>
                    <select 
                      value={currentSettings.acousticReverb} 
                      onChange={(e) => updateSetting('acousticReverb', e.target.value as any)}
                      className="w-full bg-[#111019] text-gray-200 p-2 rounded-lg border border-white/5 focus:border-brand-primary/40 outline-none"
                    >
                      {['Dry Studio', 'Small Cave', 'Concert Hall', 'Deep Catacomb', 'Retro Radio'].map((v) => (
                        <option key={v} value={v} className="bg-[#111019]">{v}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 6. Speaker Face reference trigger for Image to Video lip sync */}
                <div className="border-t border-white/5 pt-3 mt-2">
                  <span className="block text-gray-400 mb-2 font-semibold">Select Speaking Face Reference (Image-to-Video Anchor):</span>
                  <div className="grid grid-cols-4 gap-2">
                    {REFERENCE_IMAGES.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImage(selectedImage === img.url ? null : img.url)}
                        className={`relative rounded-lg overflow-hidden border-2 aspect-square transition-all ${
                          selectedImage === img.url 
                            ? 'border-purple-500 shadow-lg shadow-purple-500/20 scale-105' 
                            : 'border-white/5 saturate-[0.8] hover:saturate-100'
                        }`}
                        title={`${img.name}: ${img.desc}`}
                      >
                        <img src={img.url} alt={img.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-x-0 bottom-0 bg-black/70 p-1 text-center text-[7px] text-gray-200 truncate select-none">
                          {img.name.split(' ')[0]}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 4: VEO VIDEO SANDBOX GENERATOR */}
        {activeTab === 'veo' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-gradient-to-br from-[#1b152e] to-[#0d091a] border border-brand-accent/25 rounded-xl text-xs relative">
              <span className="font-mono text-[10px] text-brand-accent uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Veo 3.1 AI Generation Sandbox</span>
              </span>
              <p className="text-gray-400 text-[11px] mt-0.5 mb-3 leading-relaxed">
                Render actual high-fidelity, fluid video clips directly from text or starting images. Adjust options below to control master bitrates or temporal rules.
              </p>

              {/* Character reference selections */}
              <div className="mb-3.5">
                <span className="block text-gray-400 mb-1.5 font-bold uppercase tracking-wide text-[10px]">Reference Starting Image (Image-to-Video)</span>
                <div className="grid grid-cols-5 gap-2">
                  <div className="relative rounded-lg overflow-hidden border-2 aspect-square border-dashed border-white/20 hover:border-brand-primary cursor-pointer flex flex-col items-center justify-center transition-all bg-black/20"
                       onClick={() => document.getElementById('custom-image-upload')?.click()}>
                    <Camera className="w-5 h-5 text-gray-400 mb-1" />
                    <span className="text-[7px] text-gray-400 text-center px-1">Upload Photo</span>
                    <input 
                      id="custom-image-upload" 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              setSelectedImage(event.target.result as string);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }} 
                    />
                  </div>
                  {REFERENCE_IMAGES.map((img) => (
                     <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImage(selectedImage === img.url ? null : img.url)}
                        className={`relative rounded-lg overflow-hidden border-2 aspect-square transition-all ${
                          selectedImage === img.url 
                            ? 'border-brand-accent shadow-lg shadow-brand-accent/25 scale-105' 
                            : 'border-white/5 hover:border-ui-border'
                        }`}
                        title={img.name}
                     >
                       <img src={img.url} alt={img.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                       <div className="absolute inset-x-0 bottom-0 bg-[var(--surface-color)] p-0.5 text-center text-[8px] truncate">
                         {img.name}
                       </div>
                     </button>
                  ))}
                </div>
                {selectedImage && (
                  <div className="flex items-center justify-between bg-[var(--surface-color)] px-2 py-1 rounded-md mt-2 border border-white/5 text-[10px]">
                    <span className="text-green-400 font-semibold italic">IMAGE-TO-VIDEO ANCHOR LOADED</span>
                    <button onClick={() => setSelectedImage(null)} className="text-ui-text/60 hover:text-white font-bold font-mono">DISCARD [X]</button>
                  </div>
                )}
              </div>

              {/* Video generator prompt prompt box */}
              <div className="mb-3">
                <label className="block text-gray-400 mb-1 font-bold">Describe the visual action style:</label>
                <textarea 
                  rows={3}
                  value={customPrompt} 
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="A cinematic movement showing..."
                  className="w-full bg-[#111019] text-gray-200 p-2 text-xs rounded-lg border border-white/5 focus:border-brand-accent/40 outline-none font-sans"
                />
              </div>

              {/* Config items */}
              <div className="grid grid-cols-2 gap-3 mb-4 text-[11px]">
                {/* 1. Encoding Bitrate slider */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Bits rate Target</span>
                    <span className="text-brand-accent font-mono">{currentSettings.encodingBitrateTarget} Mbps</span>
                  </div>
                  <input 
                    type="range" min="4" max="80" 
                    value={currentSettings.encodingBitrateTarget} 
                    onChange={(e) => updateSetting('encodingBitrateTarget', Number(e.target.value))}
                    className="w-full accent-brand-accent"
                  />
                </div>

                {/* 2. Temporal Consistency */}
                <div>
                  <label className="block text-gray-400 mb-1">Consistency Factor</label>
                  <select 
                    value={currentSettings.temporalConsistency} 
                    onChange={(e) => updateSetting('temporalConsistency', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-300 p-1.5 rounded-lg border border-white/5 outline-none"
                  >
                    {['Low', 'Medium', 'High', 'Extreme'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Render Engine mode */}
                <div>
                  <label className="block text-gray-400 mb-1">Model Version</label>
                  <select 
                    value={currentSettings.renderEngineMode} 
                    onChange={(e) => updateSetting('renderEngineMode', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-300 p-1.5 rounded-lg border border-white/5 outline-none"
                  >
                    {['Veo 3.1 Fast', 'Veo 3.1 Cinematic High-Fidelity', 'Local Simulation Engine'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>

                {/* 4. Aspect Ratio selection */}
                <div>
                  <label className="block text-gray-400 mb-1">Force aspect ratio</label>
                  <select 
                    value={currentSettings.aspectRatio} 
                    onChange={(e) => updateSetting('aspectRatio', e.target.value as any)}
                    className="w-full bg-[#111019] text-gray-300 p-1.5 rounded-lg border border-white/5 outline-none"
                  >
                    {['16:9', '9:16', '1:1', '4:3', '2.39:1'].map((v) => (
                      <option key={v} value={v} className="bg-[#111019]">{v}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action trigger button */}
              <button
                onClick={() => onTriggerVeoGenerate(customPrompt, selectedImage, currentSettings)}
                disabled={isGeneratingVideo || !customPrompt.trim()}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                  customPrompt.trim() && !isGeneratingVideo
                    ? 'bg-gradient-to-r from-brand-primary via-brand-accent to-[#fb7185] hover:scale-[1.02] active:scale-[0.98] text-white shadow-lg shadow-brand-accent/25 font-bold'
                    : 'bg-white/5 text-ui-text/60 cursor-not-allowed border border-white/5'
                }`}
              >
                {isGeneratingVideo ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>RENDERING VEO GENERATION...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-purple-200" />
                    <span>{selectedImage ? 'Generate Image-to-Video (VEO)' : 'Generate Text-to-Video (VEO)'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: GEMINI INTELLIGENCE & UPSCALING */}
        {activeTab === 'intel' && (
          <div className="space-y-4 text-xs">
            {/* Image Generation Card */}
            <div className="p-3 bg-gradient-to-br from-[#1b152e] to-[#0d091a] border border-purple-500/25 rounded-xl text-xs relative">
              <span className="font-mono text-[10px] text-purple-300 uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                <span>Gemini Image Concept Generator</span>
              </span>
              <p className="text-gray-400 text-[11px] mt-0.5 mb-3 leading-relaxed">
                Co-create scenic reference photos directly with Gemini. Once generated, this image will automatically anchor as the start frame for your Veo Image-to-Video compilation!
              </p>

              <div className="mb-3">
                <label className="block text-gray-400 mb-1 font-bold font-mono text-[9px] uppercase">Concept prompt:</label>
                <textarea 
                  rows={2}
                  value={customPrompt} 
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="A cinematic macro detailed shot of..."
                  className="w-full bg-[#111019] text-gray-200 p-2 text-xs rounded-lg border border-white/5 focus:border-purple-500/40 outline-none font-sans"
                />
              </div>

              {/* Aspect Ratio Selector */}
              <div className="mb-3">
                <label className="block text-gray-400 mb-1.5 font-bold font-mono text-[9px] uppercase">Aspect Ratio:</label>
                <div className="grid grid-cols-4 gap-1">
                  {['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'].map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      id={`btn-gen-ratio-${ratio.replace(':', '-')}`}
                      onClick={() => setGenAspectRatio(ratio)}
                      className={`py-1 text-[10px] font-mono rounded transition-all ${
                        genAspectRatio === ratio
                          ? 'bg-purple-500/30 text-purple-200 border border-purple-500/50 font-bold'
                          : 'bg-[#111019] text-gray-400 border border-white/5 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resolution Selection (1K, 2K, 4K) */}
              <div className="mb-3">
                <label className="block text-gray-400 mb-1.5 font-bold font-mono text-[9px] uppercase">Resolution (Size):</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['1k', '2k', '4k'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      id={`btn-gen-size-${size}`}
                      onClick={() => setGenSize(size)}
                      className={`py-1 text-[10px] font-mono uppercase rounded transition-all ${
                        genSize === size
                          ? 'bg-purple-500/30 text-purple-200 border border-purple-500/50 font-bold'
                          : 'bg-[#111019] text-gray-400 border border-white/5 hover:text-white'
                      }`}
                    >
                      {size.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Selection (Speed vs Quality) */}
              <div className="mb-4">
                <label className="block text-gray-400 mb-1.5 font-bold font-mono text-[9px] uppercase">Engine Fidelity:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    id="btn-gen-qual-speed"
                    onClick={() => setGenQuality('speed')}
                    className={`py-1.5 px-2 text-left rounded transition-all flex flex-col ${
                      genQuality === 'speed'
                        ? 'bg-purple-500/30 text-purple-200 border border-purple-500/50'
                        : 'bg-[#111019] text-gray-400 border border-white/5 hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] font-bold">Fast Draft (Flash)</span>
                    <span className="text-[8px] opacity-75 mt-0.5">gemini-3.1-flash-image-preview</span>
                  </button>

                  <button
                    type="button"
                    id="btn-gen-qual-quality"
                    onClick={() => setGenQuality('quality')}
                    className={`py-1.5 px-2 text-left rounded transition-all flex flex-col ${
                      genQuality === 'quality'
                        ? 'bg-purple-500/30 text-purple-200 border border-purple-500/50'
                        : 'bg-[#111019] text-gray-400 border border-white/5 hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] font-bold">Studio Quality (Pro)</span>
                    <span className="text-[8px] opacity-75 mt-0.5">gemini-3-pro-image-preview</span>
                  </button>
                </div>
              </div>

              {/* Paint Scene Concept Button */}
              <button
                onClick={() => onTriggerGeminiGenerateImage && onTriggerGeminiGenerateImage(customPrompt, genSize, genAspectRatio, genQuality)}
                disabled={isGeneratingVideo || !customPrompt.trim()}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                  customPrompt.trim() && !isGeneratingVideo
                    ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-brand-accent hover:scale-[1.01] text-white shadow-lg shadow-purple-950/40 font-bold'
                    : 'bg-white/5 text-ui-text/40 cursor-not-allowed border border-white/5'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-200" />
                <span>Paint Scene Concept (5 Tokens)</span>
              </button>

              {scene.generatedImageUrl && (
                <div className="mt-3 p-2 bg-black/40 rounded-lg border border-white/5">
                  <span className="text-[9px] font-mono text-gray-400 block mb-1 uppercase">Active Start Frame:</span>
                  <div className="flex gap-2.5 items-center">
                    <img 
                      src={scene.generatedImageUrl} 
                      alt="Previs scene reference" 
                      className="w-12 h-12 object-cover rounded border border-white/15"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[10px] text-gray-400 truncate italic">"{scene.visualStylePrompt || 'Custom Prompt'}"</p>
                      <span className="text-[8px] font-mono text-emerald-400 font-semibold uppercase mt-0.5 block">READY FOR VEO CONVERSION</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Upscaling Card */}
            <div className="p-3 bg-[#0d091a] border border-white/5 rounded-xl text-xs space-y-3">
              <span className="font-mono text-[10px] text-brand-accent uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-brand-accent" />
                <span>Gemini Cinematic Upscaling Suite</span>
              </span>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Upgrade spatial fidelity using state-of-the-art cinematic image and video upscaling matrix models.
              </p>

              {/* Image Upscale Option */}
              <div className="p-2.5 bg-white/[0.02] border border-white/5 rounded-lg space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-300">1. Image Upscaler</span>
                  {(scene as any).isImageUpscaled ? (
                    <span className="text-[9px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-bold">Image Upscaled ✓</span>
                  ) : (
                    <span className="text-[9px] font-mono text-gray-500 uppercase">Standard Resolution</span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400">Enhance clarity, sharp texture mapping, denoise borders, and maximize contrast.</p>
                <button
                  onClick={() => onTriggerGeminiUpscaleImage && scene.generatedImageUrl && onTriggerGeminiUpscaleImage(scene.generatedImageUrl)}
                  disabled={isGeneratingVideo || !scene.generatedImageUrl || (scene as any).isImageUpscaled}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                    scene.generatedImageUrl && !(scene as any).isImageUpscaled && !isGeneratingVideo
                      ? 'bg-white/5 hover:bg-white/10 border border-white/10 text-white'
                      : 'bg-white/[0.02] text-ui-text/30 cursor-not-allowed border border-white/5'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Upscale Scene Image (10 Tokens)</span>
                </button>
              </div>

              {/* Video Upscale Option */}
              <div className="p-2.5 bg-white/[0.02] border border-white/5 rounded-lg space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-300">2. Video Upscaler</span>
                  {(scene as any).isVideoUpscaled ? (
                    <span className="text-[9px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-bold">4K Cinema Ready ✓</span>
                  ) : (
                    <span className="text-[9px] font-mono text-gray-500 uppercase">720p Preview</span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400">Boost video frame up to 4K Cinema. Applies temporal consistency sharpening and de-noise.</p>
                <button
                  onClick={() => onTriggerGeminiUpscaleVideo && scene.generatedVideoUrl && onTriggerGeminiUpscaleVideo(scene.generatedVideoUrl)}
                  disabled={isGeneratingVideo || !scene.generatedVideoUrl || (scene as any).isVideoUpscaled}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                    scene.generatedVideoUrl && !(scene as any).isVideoUpscaled && !isGeneratingVideo
                      ? 'bg-white/5 hover:bg-white/10 border border-white/10 text-white'
                      : 'bg-white/[0.02] text-ui-text/30 cursor-not-allowed border border-white/5'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Upscale Video to 4K (20 Tokens)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: LYRIA MUSIC LAB */}
        {activeTab === 'music' && (
          <div className="space-y-4 text-xs">
            {/* Lyria Music Header */}
            <div className="p-3.5 bg-gradient-to-r from-emerald-950/30 to-teal-950/20 border border-emerald-500/20 rounded-xl space-y-1.5">
              <span className="px-2 py-0.5 bg-emerald-400/10 border border-emerald-400/20 rounded text-[9px] font-mono uppercase tracking-wider text-emerald-400 font-bold inline-block">
                Google DeepMind Lyria
              </span>
              <h4 className="font-display font-semibold text-white text-sm">
                Cinematic Soundscape & Vocal Composer
              </h4>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Synthesize custom, studio-quality soundtracks or vocal accompaniments themed perfectly to your visual storyboard shots.
              </p>
            </div>

            {/* Music Prompt Field */}
            <div className="space-y-1.5">
              <label className="block text-gray-400 font-bold font-mono text-[9px] uppercase">Composer Audio Brief:</label>
              <textarea
                value={musicPrompt}
                onChange={(e) => setMusicPrompt(e.target.value)}
                placeholder="Describe the mood, instruments, rhythm, or vocal style (e.g. A melancholic cello solo with atmospheric synth pads and slow rain drops pacing...)"
                rows={3}
                className="w-full bg-[#0b0914] border border-white/5 rounded-xl p-3 text-white text-xs outline-none focus:border-emerald-500/30 font-sans leading-relaxed resize-none"
              />
            </div>

            {/* Length Duration Choice */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-400 mb-1 font-bold font-mono text-[9px] uppercase">Format Style:</label>
                <div className="flex bg-[#0b0914] p-1 rounded-lg border border-white/5">
                  <button
                    type="button"
                    onClick={() => setMusicType('clip')}
                    className={`flex-1 py-1 px-2 text-center rounded transition-all text-[10px] font-bold ${
                      musicType === 'clip'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Short Clip (&lt;30s)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicType('track')}
                    className={`flex-1 py-1 px-2 text-center rounded transition-all text-[10px] font-bold ${
                      musicType === 'track'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Full Track (Pro)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-400 mb-1 font-bold font-mono text-[9px] uppercase">Starting Image Prompting:</label>
                <div className="flex bg-[#0b0914] p-1 rounded-lg border border-white/5">
                  <button
                    type="button"
                    onClick={() => setMusicUseImage(!musicUseImage)}
                    disabled={!scene.generatedImageUrl}
                    className={`w-full py-1 px-2 text-center rounded transition-all text-[10px] font-bold flex items-center justify-center gap-1 ${
                      !scene.generatedImageUrl 
                        ? 'text-gray-600 cursor-not-allowed' 
                        : musicUseImage
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <span>{musicUseImage ? 'Using Scene Image ✓' : 'Use Scene Image'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Audio Synthesis Action Button */}
            <button
              onClick={handleComposeMusic}
              disabled={isGeneratingMusic || !musicPrompt.trim()}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                musicPrompt.trim() && !isGeneratingMusic
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:scale-[1.01] text-white shadow-lg shadow-emerald-950/40 font-bold'
                  : 'bg-white/5 text-ui-text/40 cursor-not-allowed border border-white/5'
              }`}
            >
              {isGeneratingMusic ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Synthesizing Audio Matrix...</span>
                </>
              ) : (
                <>
                  <Music className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Compose Soundtrack ({musicType === 'track' ? '25' : '10'} Tokens)</span>
                </>
              )}
            </button>

            {/* Error state */}
            {musicError && (
              <p className="text-[10px] font-mono text-rose-400 leading-normal bg-rose-950/20 border border-rose-500/20 p-2.5 rounded-lg">
                ✕ Composer interlock failed: {musicError}
              </p>
            )}

            {/* Player block & Lyrics display */}
            {currentSettings.generatedMusicUrl && (
              <div className="p-3 bg-black/40 rounded-xl border border-emerald-500/15 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono text-emerald-400 uppercase font-bold tracking-wider">
                    Synthesized OST
                  </span>
                  <span className="text-[8px] text-gray-500 font-mono">
                    Model: {currentSettings.generatedMusicModel || 'lyria-3-pro-preview'}
                  </span>
                </div>
                
                {/* Audio player */}
                <audio 
                  src={currentSettings.generatedMusicUrl} 
                  controls 
                  className="w-full h-8 opacity-80"
                />

                {/* Lyrics Section */}
                {currentSettings.generatedMusicLyrics && (
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-gray-400 uppercase">Synchronized Vocal Transcript:</span>
                    <pre className="text-[10px] font-sans text-gray-300 bg-[#07060c] p-2.5 rounded-lg max-h-32 overflow-y-auto whitespace-pre-wrap leading-relaxed italic">
                      {currentSettings.generatedMusicLyrics}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Footer Settings Deck */}
      <div className="p-4 border-t border-white/5 bg-bg-surface flex items-center justify-between z-10 select-none text-xs gap-3">
        <button 
          onClick={handleApplyToAll}
          className={`px-3.5 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/5 hover:border-ui-border rounded-lg font-semibold transition-all ${
            showAppliedSuccess ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-400' : ''
          }`}
        >
          {showAppliedSuccess ? 'APPLIED CRITERIA TO ALL SHOTS ✓' : 'Apply Settings to All Shots'}
        </button>
        <span className="text-[10px] font-mono text-ui-text/50 hidden sm:inline">30x Cinema Engine Loaded v3.1</span>
      </div>
    </div>
  );
}
