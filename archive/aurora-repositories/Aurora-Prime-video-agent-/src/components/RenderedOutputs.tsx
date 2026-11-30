import { useState, useEffect } from 'react';
import { Film, Play, Check, Sparkles, Clock, ArrowRight, Video, List, Split, Sliders, Volume2, Info, ArrowLeftRight, CheckCircle } from 'lucide-react';
import { Project, Scene } from '../types';

interface RenderedOutputsProps {
  project: Project;
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
  onLoadGeneration: (sceneIndex: number, generation: any) => void;
  onGoToSandbox: () => void;
}

export default function RenderedOutputs({
  project,
  activeSceneIndex,
  onSelectScene,
  onLoadGeneration,
  onGoToSandbox
}: RenderedOutputsProps) {
  
  // View states: 'list' (chronological layout) or 'split' (comparison workspace)
  const [viewMode, setViewMode] = useState<'list' | 'split'>('list');
  const [compareSceneIndex, setCompareSceneIndex] = useState(activeSceneIndex);

  // Sync compare scene index when active storyboard scene switches from outside
  useEffect(() => {
    setCompareSceneIndex(activeSceneIndex);
  }, [activeSceneIndex]);

  // Flatten all generations containing their structural shot info for general chronological history list
  interface FlattenedGen {
    sceneIndex: number;
    shotNumber: number;
    shotTitle: string;
    id: string;
    prompt: string;
    imageUrl?: string;
    videoUrl?: string;
    settings: any;
    timestamp: string;
  }

  const allGenerations: FlattenedGen[] = [];
  project.scenes.forEach((sc, sIdx) => {
    if (sc.generations) {
      sc.generations.forEach((g) => {
        allGenerations.push({
          sceneIndex: sIdx,
          shotNumber: sc.shotNumber,
          shotTitle: sc.title,
          ...g
        });
      });
    }
  });

  // Sort chronological (newest first)
  allGenerations.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Split-screen comparison configuration for focused shot
  const sceneToCompare = project.scenes[compareSceneIndex] || project.scenes[0] || null;
  const currentSceneGenerations = sceneToCompare?.generations || [];

  interface CompareItem {
    id: string; // 'active' or generation id
    title: string;
    prompt: string;
    videoUrl?: string;
    imageUrl?: string;
    settings: any;
    timestamp: string;
    isLive?: boolean;
  }

  // Construct comparison options: Live Active State vs Historical Generations
  const compareOptions: CompareItem[] = [];
  if (sceneToCompare) {
    compareOptions.push({
      id: 'active',
      title: 'Current Active Workspace State',
      prompt: sceneToCompare.visualStylePrompt || sceneToCompare.description,
      videoUrl: sceneToCompare.generatedVideoUrl,
      imageUrl: sceneToCompare.generatedImageUrl,
      settings: sceneToCompare.settings || {},
      timestamp: 'Active pre-viz',
      isLive: true
    });

    currentSceneGenerations.forEach((g, index) => {
      compareOptions.push({
        id: g.id,
        title: `Version ${currentSceneGenerations.length - index} (${new Date(g.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        prompt: g.prompt,
        videoUrl: g.videoUrl,
        imageUrl: g.imageUrl,
        settings: g.settings || {},
        timestamp: new Date(g.timestamp).toLocaleDateString()
      });
    });
  }

  // Choose side compare points
  const [leftItemId, setLeftItemId] = useState<string>('active');
  const [rightItemId, setRightItemId] = useState<string>('');

  // Fallback / automatic selection of comparison anchors
  useEffect(() => {
    setLeftItemId('active');
    if (compareOptions.length > 1) {
      // Pick first generation as default for the right comparisons panel
      const firstGen = compareOptions.find(o => o.id !== 'active');
      setRightItemId(firstGen ? firstGen.id : 'active');
    } else {
      setRightItemId('active');
    }
  }, [compareSceneIndex, currentSceneGenerations.length]);

  const leftItem = compareOptions.find(o => o.id === leftItemId) || compareOptions[0] || null;
  const rightItem = compareOptions.find(o => o.id === rightItemId) || compareOptions[1] || compareOptions[0] || null;

  return (
    <div className="flex flex-col h-full bg-slate-900/40 border border-[var(--border-color)] rounded-2xl p-4 overflow-y-auto" id="rendered-outputs-panel">
      
      {/* Header section with Stats & Subtabs switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-ui-border pb-3.5 mb-4 shrink-0 gap-3">
        <div className="flex items-center gap-2 select-none">
          <div className="bg-brand-accent/15 p-1.5 rounded-lg border border-brand-accent/20">
            <Video className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-[var(--text-color)] tracking-wide">AI RENDERED OUTPUTS</h3>
            <p className="text-[10px] font-mono text-ui-text/80">Project Workspace Compilation Record</p>
          </div>
        </div>

        {/* List vs Split Screen Compare toggle switcher */}
        <div className="flex bg-[#0c0b14]/80 p-0.5 rounded-lg border border-white/5 self-start sm:self-auto gap-0.5 select-none shrink-0">
          <button
            onClick={() => setViewMode('list')}
            className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all ${
              viewMode === 'list'
                ? 'bg-white/10 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <List className="w-3 h-3" />
            <span>Timeline List</span>
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all ${
              viewMode === 'split'
                ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Split className="w-3 h-3" />
            <span>Split Compare</span>
          </button>
        </div>
      </div>

      {allGenerations.length === 0 ? (
        /* Empty feedback deck */
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-[var(--surface-color)] rounded-xl border border-dashed border-ui-border my-2">
          <div className="relative mb-3">
            <Film className="w-10 h-10 text-ui-text/15 animate-pulse" />
            <Sparkles className="w-4 h-4 text-brand-accent absolute -top-1 -right-1 animate-bounce" />
          </div>
          <h4 className="text-xs font-mono font-bold text-ui-text uppercase tracking-wider mb-1">
            Sandbox Rendering Deck Empty
          </h4>
          <p className="text-[11px] text-ui-text/80 font-sans max-w-[240px] leading-relaxed mb-4">
            You haven't compiled any customized video shots yet. Adjust cinematic presets, camera roll/shakes, or script lip-sync dialogues to render.
          </p>
          <button
            onClick={onGoToSandbox}
            className="flex items-center gap-1.5 bg-brand-accent hover:bg-brand-accent/90 text-ui-text hover:text-ui-text px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all shadow-[0_0_15px_rgba(var(--primary-color),0.4)] group border border-ui-border"
          >
            <span>Open Veo Sandbox</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      ) : viewMode === 'split' ? (
        
        /* SPLIT-SCREEN SIDE BY SIDE VERSION COMPARER */
        <div className="flex flex-col gap-4 animate-fade-in">
          
          {/* Active scene filter select row */}
          <div className="bg-[#12101c]/50 p-3 rounded-xl border border-white/5 flex flex-col xs:flex-row xs:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest font-semibold flex items-center gap-1">
                <Sliders className="w-3 h-3 text-brand-primary" /> Active Scene:
              </span>
              <select
                value={compareSceneIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setCompareSceneIndex(idx);
                  onSelectScene(idx);
                }}
                className="bg-[#0c0b14] border border-white/10 text-white rounded-lg py-1 px-1.5 font-mono text-xs font-extrabold focus:outline-none cursor-pointer"
              >
                {project.scenes.map((sc, index) => (
                  <option key={sc.shotNumber} value={index} className="bg-slate-950 text-white">
                    Shot 0{sc.shotNumber} — {sc.title.substring(0, 15)}...
                  </option>
                ))}
              </select>
            </div>
            
            <span className="text-[9px] font-mono text-brand-accent bg-brand-accent/5 border border-brand-accent/10 px-2 py-0.5 rounded-md self-start xs:self-auto">
              Comparing {compareOptions.length} available iterations
            </span>
          </div>

          <p className="text-[11px] text-gray-400 font-sans leading-normal px-1">
            Compare camera speeds, grading profiles, and audio details side-by-side. Spot differences instantly or deploy either option with automatic setup alignment.
          </p>

          {/* DUAL SCREEN DIVISION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* LEFT COMPARISON SCREEN (VERSION A) */}
            <div className="bg-black/30 border border-white/5 rounded-xl p-3 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[9px] font-extrabold text-brand-primary uppercase tracking-widest bg-brand-primary/10 px-1.5 py-0.5 rounded w-fit leading-none">
                  Left Panel — Option A
                </span>
                <select
                  value={leftItemId}
                  onChange={(e) => setLeftItemId(e.target.value)}
                  className="w-full bg-[#0c0b14]/90 border border-white/10 rounded-lg p-1.5 text-xs text-white font-mono"
                >
                  {compareOptions.map((opt) => (
                    <option key={`left-${opt.id}`} value={opt.id} className="bg-slate-950 text-xs">
                      {opt.title} {opt.isLive ? '⭐️' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Render Media Left */}
              {leftItem && (
                <div className="flex flex-col flex-1 gap-2.5">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-950 border border-white/5 group">
                    {leftItem.videoUrl ? (
                      <video 
                        src={leftItem.videoUrl} 
                        className="w-full h-full object-cover"
                        playsInline
                        crossOrigin="anonymous"
                        controls
                        muted
                      />
                    ) : leftItem.imageUrl ? (
                      <img 
                        src={leftItem.imageUrl} 
                        alt="Left view rendering" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 bg-slate-950 p-4 text-center">
                        <Info className="w-5 h-5 mb-1" />
                        <span className="text-[10px] font-mono">No visual pre-viz compiled</span>
                      </div>
                    )}
                  </div>
                  
                  {/* prompt container */}
                  <div className="p-2.5 rounded-lg bg-[#0c0b14]/50 border border-white/5 text-[10px] text-gray-300 italic min-h-[48px] line-clamp-3 leading-relaxed">
                    "{leftItem.prompt}"
                  </div>

                  {/* Deploy button Left */}
                  {leftItem.id !== 'active' ? (
                    <button
                      onClick={() => {
                        const origGen = currentSceneGenerations.find(g => g.id === leftItem.id);
                        if (origGen) onLoadGeneration(compareSceneIndex, origGen);
                      }}
                      className="w-full py-1.5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[10px] font-mono font-bold tracking-wider uppercase transition-colors flex items-center justify-center gap-1 shrink-0 border border-white/5"
                    >
                      <CheckCircle className="w-3 h-3" />
                      <span>Deploy Option A</span>
                    </button>
                  ) : (
                    <div className="w-full py-1.5 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 rounded-lg text-[10px] font-mono font-bold tracking-wider uppercase text-center shrink-0">
                      Live Active Model
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT COMPARISON SCREEN (VERSION B) */}
            <div className="bg-black/30 border border-white/5 rounded-xl p-3 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[9px] font-extrabold text-brand-accent uppercase tracking-widest bg-brand-accent/10 px-1.5 py-0.5 rounded w-fit leading-none">
                  Right Panel — Option B
                </span>
                <select
                  value={rightItemId}
                  onChange={(e) => setRightItemId(e.target.value)}
                  className="w-full bg-[#0c0b14]/90 border border-white/10 rounded-lg p-1.5 text-xs text-white font-mono"
                >
                  {compareOptions.map((opt) => (
                    <option key={`right-${opt.id}`} value={opt.id} className="bg-slate-950 text-xs">
                      {opt.title} {opt.isLive ? '⭐️' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Render Media Right */}
              {rightItem && (
                <div className="flex flex-col flex-1 gap-2.5">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-950 border border-white/5 group">
                    {rightItem.videoUrl ? (
                      <video 
                        src={rightItem.videoUrl} 
                        className="w-full h-full object-cover"
                        playsInline
                        crossOrigin="anonymous"
                        controls
                        muted
                      />
                    ) : rightItem.imageUrl ? (
                      <img 
                        src={rightItem.imageUrl} 
                        alt="Right view rendering" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 bg-slate-950 p-4 text-center">
                        <Info className="w-5 h-5 mb-1" />
                        <span className="text-[10px] font-mono">No visual pre-viz compiled</span>
                      </div>
                    )}
                  </div>
                  
                  {/* prompt container */}
                  <div className="p-2.5 rounded-lg bg-[#0c0b14]/50 border border-white/5 text-[10px] text-gray-300 italic min-h-[48px] line-clamp-3 leading-relaxed">
                    "{rightItem.prompt}"
                  </div>

                  {/* Deploy button Right */}
                  {rightItem.id !== 'active' ? (
                    <button
                      onClick={() => {
                        const origGen = currentSceneGenerations.find(g => g.id === rightItem.id);
                        if (origGen) onLoadGeneration(compareSceneIndex, origGen);
                      }}
                      className="w-full py-1.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-[10px] font-mono font-bold tracking-wider uppercase transition-colors flex items-center justify-center gap-1 shrink-0 border border-white/5"
                    >
                      <CheckCircle className="w-3 h-3" />
                      <span>Deploy Option B</span>
                    </button>
                  ) : (
                    <div className="w-full py-1.5 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 rounded-lg text-[10px] font-mono font-bold tracking-wider uppercase text-center shrink-0">
                      Live Active Model
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* PARAMETER COMPARISON MATRIX BOARD */}
          {leftItem && rightItem && (
            <div className="border border-white/5 bg-[#0c0b14]/30 rounded-xl overflow-hidden mt-2 shrink-0">
              <div className="px-3.5 py-2 bg-white/5 border-b border-white/5 flex items-center justify-between">
                <span className="text-[10px] font-mono font-extrabold text-ui-text uppercase tracking-widest flex items-center gap-1">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-brand-primary" /> Cinematic Meta-Comparison Matrix
                </span>
                <span className="text-[9px] font-mono text-gray-500">Row Comparison Spectrum</span>
              </div>
              
              <div className="divide-y divide-white/5 font-sans text-xs">
                {/* Camera Path */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Preset Path</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.cameraPathType !== rightItem.settings?.cameraPathType ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.cameraPathType || 'Orbit'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.cameraPathType !== rightItem.settings?.cameraPathType ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.cameraPathType || 'Orbit'}
                  </div>
                </div>

                {/* Speed Multiplier */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Speed Scale</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.motionSpeedMultiplier !== rightItem.settings?.motionSpeedMultiplier ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.motionSpeedMultiplier || 1.0}x
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.motionSpeedMultiplier !== rightItem.settings?.motionSpeedMultiplier ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.motionSpeedMultiplier || 1.0}x
                  </div>
                </div>

                {/* Aperture */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Aperture DOF</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.apertureDepthOfField !== rightItem.settings?.apertureDepthOfField ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    f/{leftItem.settings?.apertureDepthOfField || '2.8'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.apertureDepthOfField !== rightItem.settings?.apertureDepthOfField ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    f/{rightItem.settings?.apertureDepthOfField || '2.8'}
                  </div>
                </div>

                {/* Color style */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Color Grade</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.colorGradingStyle !== rightItem.settings?.colorGradingStyle ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.colorGradingStyle || 'Teal & Orange'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.colorGradingStyle !== rightItem.settings?.colorGradingStyle ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.colorGradingStyle || 'Teal & Orange'}
                  </div>
                </div>

                {/* Light Kelvin temperature */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Kelvin Lighting</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.lightTemperatureKelvin !== rightItem.settings?.lightTemperatureKelvin ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.lightTemperatureKelvin || 5600}K
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.lightTemperatureKelvin !== rightItem.settings?.lightTemperatureKelvin ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.lightTemperatureKelvin || 5600}K
                  </div>
                </div>

                {/* Voice Model */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Lip Voice</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.lipSyncVoice !== rightItem.settings?.lipSyncVoice ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.lipSyncVoice || 'Zephyr'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.lipSyncVoice !== rightItem.settings?.lipSyncVoice ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.lipSyncVoice || 'Zephyr'}
                  </div>
                </div>

                {/* Foley FX */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Audio Foley</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.backingFoley !== rightItem.settings?.backingFoley ? 'text-brand-primary font-bold' : 'text-gray-300'}`}>
                    {leftItem.settings?.backingFoley || 'Synth Drone'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.backingFoley !== rightItem.settings?.backingFoley ? 'text-brand-accent font-bold' : 'text-gray-300'}`}>
                    {rightItem.settings?.backingFoley || 'Synth Drone'}
                  </div>
                </div>

                {/* Noise Seed */}
                <div className="grid grid-cols-3 p-2.5 items-center">
                  <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">Render Seed</div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.noiseSeed !== rightItem.settings?.noiseSeed ? 'text-brand-primary' : 'text-gray-300'}`}>
                    {leftItem.settings?.noiseSeed || 'Dynamic'}
                  </div>
                  <div className={`text-center font-mono text-[11px] ${leftItem.settings?.noiseSeed !== rightItem.settings?.noiseSeed ? 'text-brand-accent' : 'text-gray-300'}`}>
                    {rightItem.settings?.noiseSeed || 'Dynamic'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="xs:h-4" />
        </div>
      ) : (
        /* CHRONOLOGICAL HISTORICAL TIMELINE VIEW */
        <div className="flex flex-col gap-4">
          
          {/* Active scene filter notice */}
          <div className="bg-[#12101c]/50 border border-brand-primary/20 rounded-xl p-3 flex gap-2.5">
            <div className="text-brand-primary flex items-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
            </div>
            <p className="text-[11px] text-ui-text/90 leading-normal font-sans">
              Click <strong className="text-ui-text font-bold">"DEPLOY TO WORKSPACE"</strong> below to roll back or reload any past generation into the left cinema simulation pre-viz player!
            </p>
          </div>

          <div className="flex items-center gap-1 py-1">
            <span className="text-[10px] font-mono font-bold text-ui-text/60 uppercase tracking-widest bg-[#12101c] py-0.5 px-2 rounded-md border border-white/5">
              Chronological History
            </span>
            <div className="flex-1 h-px bg-white/5" />
          </div>

          <div className="flex flex-col gap-3.5">
            {allGenerations.map((gen) => {
              const isActiveScene = activeSceneIndex === gen.sceneIndex;
              const isLoadedInScene = (gen.videoUrl && project.scenes[gen.sceneIndex]?.generatedVideoUrl === gen.videoUrl) || 
                                      (!gen.videoUrl && project.scenes[gen.sceneIndex]?.generatedImageUrl === gen.imageUrl);

              return (
                <div 
                  key={gen.id} 
                  className={`bg-[var(--surface-color)] border rounded-xl overflow-hidden transition-all flex flex-col ${
                    isLoadedInScene 
                      ? 'border-brand-accent/50 ring-1 ring-brand-accent/30 shadow-[0_4px_20px_-5px_rgba(249,115,22,0.15)]' 
                      : 'border-white/5 hover:border-ui-border hover:bg-black/40'
                  }`}
                  id={`gen-${gen.id}`}
                >
                  
                  {/* Top Bar label with shot details */}
                  <div className="px-3 py-2 bg-white/5 flex items-center justify-between border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] font-extrabold text-brand-primary bg-brand-primary/15 border border-brand-primary/25 px-1.5 py-0.5 rounded uppercase leading-none">
                        Shot 0{gen.shotNumber}
                      </span>
                      <span 
                        onClick={() => {
                          onSelectScene(gen.sceneIndex);
                          setCompareSceneIndex(gen.sceneIndex);
                        }}
                        className="text-xs font-display font-bold text-ui-text/80 hover:text-white cursor-pointer truncate max-w-[150px] transition-colors font-semibold"
                        title="Focus this shot in timeline"
                      >
                        {gen.shotTitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[9px] font-mono text-ui-text/60">
                      <Clock className="w-3 h-3 text-gray-600" />
                      <span>{new Date(gen.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                    </div>
                  </div>

                  {/* Body grid */}
                  <div className="p-3 flex gap-3">
                    
                    {/* Visual Preview Frame */}
                    <div className="relative w-24 h-24 sm:w-28 sm:h-16 rounded-lg overflow-hidden border border-white/5 bg-slate-950 shrink-0 select-none group">
                      {gen.videoUrl ? (
                        <video 
                          src={gen.videoUrl} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                          playsInline
                          crossOrigin="anonymous"
                          muted
                        />
                      ) : (
                        <img 
                          src={gen.imageUrl} 
                          alt="Veo render frame" 
                          className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="absolute inset-0 bg-transparent group-hover:bg-black/10 transition-colors flex items-center justify-center">
                        <div className="bg-black/70 p-1.5 rounded-full border border-ui-border opacity-90 group-hover:scale-110 transition-all cursor-pointer" title="Preview Frame">
                          <Play className="w-2.5 h-2.5 text-white fill-white" />
                        </div>
                      </div>
                    </div>

                    {/* Metadata & Prompts */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-gray-300 font-sans italic line-clamp-2 leading-relaxed" title={gen.prompt}>
                          "{gen.prompt}"
                        </p>
                        
                        {/* Tags list */}
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          <span className="text-[9px] font-mono text-gray-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                            {gen.settings?.cameraPathType || 'Orbit'} motion
                          </span>
                          <span className="text-[9px] font-mono text-gray-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                            f/{gen.settings?.apertureDepthOfField || '2.8'} DOF
                          </span>
                          {gen.settings?.colorGradingStyle && (
                            <span className="text-[9px] font-mono text-brand-primary bg-brand-primary/5 px-1.5 py-0.5 rounded border border-brand-primary/10">
                              {gen.settings.colorGradingStyle}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Deploys action */}
                      <div className="mt-2.5 flex items-center justify-between gap-2.5 pt-2 border-t border-white/5">
                        <span className="text-[9px] font-mono text-gray-400 truncate">
                          Seed: {gen.settings?.noiseSeed || 'Dynamic'}
                        </span>
                        
                        {isLoadedInScene ? (
                          <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px] bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-500/25 select-none font-bold">
                            <Check className="w-3 h-3 text-emerald-400 animate-pulse" />
                            <span>DEPLOYED ACTIVE</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              onSelectScene(gen.sceneIndex);
                              setCompareSceneIndex(gen.sceneIndex);
                              onLoadGeneration(gen.sceneIndex, gen);
                            }}
                            className="bg-brand-primary hover:bg-brand-primary/90 text-white hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all border border-brand-primary/20 flex items-center gap-1 w-fit"
                          >
                            <span>DEPLOY TO WORKSPACE</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>

                    </div>

                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

    </div>
  );
}
