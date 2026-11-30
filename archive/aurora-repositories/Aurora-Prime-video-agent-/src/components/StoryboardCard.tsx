import React, { useState } from 'react';
import { Camera, Sun, Music, Copy, Check, Sparkles, Clock, Compass, Clipboard } from 'lucide-react';
import { motion } from 'motion/react';
import { Scene } from '../types';

interface StoryboardCardProps {
  key?: number;
  scene: Scene;
  isSelected: boolean;
  onSelect: () => void;
  onUpdateNotes?: (notes: string) => void;
  index?: number;
}

export default function StoryboardCard({ scene, isSelected, onSelect, onUpdateNotes, index = 0 }: StoryboardCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card selection
    navigator.clipboard.writeText(scene.visualStylePrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      id={`storyboard-card-${scene.shotNumber}`}
      onClick={onSelect}
      initial={{ opacity: 0, y: 22, scale: 0.97 }}
      animate={{ 
        opacity: isSelected ? 1 : 0.75,
        scale: isSelected ? 1.015 : 1,
        x: isSelected ? 6 : 0,
        y: 0,
        borderColor: isSelected ? 'rgba(168, 85, 247, 0.5)' : 'rgba(255, 255, 255, 0.05)',
        backgroundColor: isSelected ? 'rgba(20, 18, 32, 0.85)' : 'rgba(16, 15, 26, 0.25)',
        boxShadow: isSelected ? '0 12px 35px -10px rgba(168, 85, 247, 0.18)' : 'none'
      }}
      transition={{ 
        type: 'spring',
        stiffness: 155,
        damping: 19,
        mass: 0.92,
        opacity: { duration: 0.5, delay: index * 0.06, ease: 'easeOut' },
        y: { type: 'spring', stiffness: 120, damping: 15, delay: index * 0.06 }
      }}
      whileHover={{ 
        scale: isSelected ? 1.025 : 1.015,
        opacity: 1,
        borderColor: isSelected ? 'rgba(168, 85, 247, 0.65)' : 'rgba(255, 255, 255, 0.15)',
        backgroundColor: isSelected ? 'rgba(24, 22, 38, 0.9)' : 'rgba(20, 19, 30, 0.45)',
        boxShadow: isSelected 
          ? '0 15px 40px -8px rgba(168, 85, 247, 0.25)' 
          : '0 8px 25px -12px rgba(0, 0, 0, 0.5)'
      }}
      className="group w-full text-left rounded-xl p-5 border cursor-pointer backdrop-blur-md"
    >
      {/* Header and Index */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <div className={`font-mono text-xs px-2.5 py-1 rounded-md font-bold transition-all ${
            isSelected 
              ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[var(--text-color)]' 
              : 'bg-bg-surface text-ui-text/80 group-hover:bg-bg-surface opacity-80 hover:opacity-100 group-hover:text-ui-text'
          }`}>
            SHOT 0{scene.shotNumber}
          </div>
          <h4 className="font-display font-medium text-gray-100 text-base leading-tight group-hover:text-ui-text">
            {scene.title}
          </h4>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono text-ui-text/80">
          <Clock className="w-3.5 h-3.5" />
          <span>{scene.estimatedDuration}s</span>
        </div>
      </div>

      {/* Main Narrative Description */}
      <p className="text-ui-text/90 text-sm leading-relaxed mb-4 font-sans line-clamp-3 group-hover:text-ui-text">
        {scene.description}
      </p>

      {/* Grid Specification Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs">
        {/* Camera specs */}
        <div className="p-2.5 bg-[var(--surface-color)] rounded-lg flex gap-2 items-start border border-white/[0.03]">
          <Camera className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
          <div>
            <span className="block font-mono text-[10px] text-ui-text/60 uppercase tracking-wider font-semibold">Camera Direction</span>
            <span className="text-ui-text/80 italic font-mono text-[11px]">{scene.cameraMovement || 'Steady static capture'}</span>
          </div>
        </div>

        {/* Lighting specs */}
        <div className="p-2.5 bg-bg-surface rounded-lg flex gap-2 items-start border border-white/[0.03]">
          <Sun className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <span className="block font-mono text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Lighting Design</span>
            <span className="text-gray-300 text-[11px]">{scene.lighting || 'Ambient clean studio alignment'}</span>
          </div>
        </div>

        {/* Audio Design */}
        <div className="p-2.5 bg-black/30 rounded-lg flex gap-2 items-start border border-white/[0.03] sm:col-span-2">
          <Music className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
          <div>
            <span className="block font-mono text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Audio & Sound FX Plan</span>
            <span className="text-gray-300 text-[11px] leading-relaxed">{scene.soundFx || 'Acoustic background drone and foley elements'}</span>
          </div>
        </div>
      </div>

      {/* Director Notes Memo Area */}
      <div className="mb-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1.5 mb-1.5">
          <Clipboard className="w-3.5 h-3.5 text-brand-accent/90" />
          <span className="font-mono text-[10px] text-brand-accent/90 uppercase tracking-widest font-semibold">
            Director Notes
          </span>
        </div>
        <textarea
          value={scene.directorNotes || ''}
          onChange={(e) => onUpdateNotes?.(e.target.value)}
          placeholder="Attach director's memo, continuity notes, or production requirements for this shot..."
          className="w-full h-16 bg-[#0c0b14]/50 border border-white/5 rounded-lg px-3 py-2 text-xs text-ui-text placeholder-gray-600 focus:outline-none focus:border-brand-primary/40 focus:bg-[#0c0b14]/80 transition-all font-sans resize-none leading-relaxed"
        />
      </div>

      {/* Footer bar with Palettes and Copy Action buttons */}
      <div className="flex items-center justify-between border-t border-ui-border pt-3.5 mt-1 gap-4">
        {/* Color Palette visualization */}
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9px] text-ui-text/60 uppercase tracking-wider mr-1.5">Atmosphere</span>
          {scene.simulatedColorPalette.map((color, i) => (
            <div 
              key={i} 
              className="w-3.5 h-3.5 rounded-full border border-ui-border shadow-sm"
              style={{ backgroundColor: color }}
              title={`Color Grade Hex: ${color}`}
            />
          ))}
        </div>

        {/* Prompt copy button */}
        <button 
          id={`btn-copy-${scene.shotNumber}`}
          onClick={handleCopyPrompt}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono text-[10px] transition-all border ${
            copied 
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' 
              : 'bg-[var(--surface-color)] text-gray-400 border-ui-border hover:border-ui-border hover:text-ui-text hover:bg-[var(--surface-color)]'
          }`}
          title="Copy exact prompt text for text-to-video generators"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3" />
              <span>COPIED FOR VEO</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>COPY VIDEO PROMPT</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
