import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, Maximize2, Sparkles, MoveRight } from 'lucide-react';
import { Scene } from '../types';
import { DEFAULT_CINEMATIC_SETTINGS } from './MotionStudio';

interface SimulatedPlayerProps {
  scene: Scene;
  ratio: string; // "16:9" | "9:16" | "1:1" | "2.39:1" | "4:3"
}

export default function SimulatedPlayer({ scene, ratio }: SimulatedPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(80);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timeProgressRef = useRef<number>(0);

  const settings = scene.settings || DEFAULT_CINEMATIC_SETTINGS;

  // Parse aspect ratio fraction
  const getAspectRatioClass = () => {
    switch (ratio) {
      case '9:16': return 'aspect-[9/16] max-h-[460px]';
      case '1:1': return 'aspect-square';
      case '2.39:1': return 'aspect-[2.39/1]';
      case '4:3': return 'aspect-[4/3]';
      case '16:9':
      default:
        return 'aspect-video';
    }
  };

  // Playback timer tick
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= scene.estimatedDuration) {
            return 0; // Loop around
          }
          return Number((prev + 0.1).toFixed(1));
        });
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, scene.estimatedDuration]);

  // Handle scene change - reset play status
  useEffect(() => {
    setCurrentTime(0);
    // Auto-play the first 1-2 seconds of a new shot to show responsiveness!
    setIsPlaying(true);
  }, [scene]);

  // Dynamic canvas generator for simulated AI footage rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = 640);
    let height = (canvas.height = 360);
    if (ratio === '9:16') {
      width = canvas.width = 360;
      height = canvas.height = 640;
    }

    const palette = scene.simulatedColorPalette && scene.simulatedColorPalette.length >= 3
      ? scene.simulatedColorPalette 
      : ['#1e1b4b', '#4f46e5', '#818cf8'];

    // Preload scene visual background image dynamically
    const bgImage = new Image();
    let bgImageLoaded = false;
    if (scene.generatedImageUrl) {
      bgImage.crossOrigin = "anonymous";
      bgImage.src = scene.generatedImageUrl;
      bgImage.onload = () => {
        bgImageLoaded = true;
      };
    }

    // Generate random seed particles
    const particles: Array<{ x: number; y: number; size: number; speedX: number; speedY: number; color: string }> = [];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * (4 + (settings.volumetricFogDensity / 25)) + 1,
        speedX: (Math.random() - 0.5) * 1.5 * settings.motionSpeedMultiplier,
        speedY: (Math.random() - 0.5) * 1.5 * settings.motionSpeedMultiplier,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    let frame = 0;
    const render = () => {
      frame++;
      
      ctx.save();

      // Implement Camera Shake / Tremor Jitter in realtime
      if (isPlaying && settings.cameraShakingFreq > 0) {
        const shakeAmplitude = settings.cameraShakingFreq * 1.5;
        const sX = Math.sin(frame * settings.cameraShakingFreq * 0.1) * shakeAmplitude;
        const sY = Math.cos(frame * settings.cameraShakingFreq * 0.12) * shakeAmplitude;
        ctx.translate(sX, sY);
      }

      // Implement Camera Roll Cant (Dutch angle skewing)
      if (settings.cameraRollCant !== 0) {
        ctx.translate(width / 2, height / 2);
        ctx.rotate((settings.cameraRollCant * Math.PI) / 180);
        ctx.translate(-width / 2, -height / 2);
      }

      // Draw background image if loaded, with dynamic pan or zoom camera motions mapping settings!
      if (bgImageLoaded) {
        ctx.save();
        
        // Calculate camera offsets based on animationType and settings.motionSpeedMultiplier
        let scale = 1.15; // default slight zoom to allow panning
        let translateX = (settings.horizontalPanAngle || 0) * 0.2;
        let translateY = (settings.verticalTiltPitch || 0) * 0.2;
        
        const speed = (settings.motionSpeedMultiplier || 1.0) * 0.005;
        const pathType = (settings.cameraPathType || scene.animationType || '').toLowerCase();
        
        if (isPlaying) {
          if (pathType.includes('pan') || pathType.includes('dolly') || scene.animationType === 'pan-left' || scene.animationType === 'pan-right') {
            translateX += -30 + (Math.sin(frame * speed) * 20);
          } else if (pathType.includes('zoom') || pathType.includes('crane') || scene.animationType === 'zoom-in' || scene.animationType === 'zoom-out') {
            scale = 1.1 + ((frame * speed * 2) % 35) * 0.01;
          } else if (pathType.includes('orbit') || pathType.includes('drone') || scene.animationType === 'orbit') {
            translateX += Math.sin(frame * speed) * 35;
            translateY += Math.cos(frame * speed) * 12;
          } else if (pathType.includes('shake') || pathType.includes('jitter') || pathType.includes('shoulder') || scene.animationType === 'shake') {
            translateX += (Math.random() - 0.5) * 6;
            translateY += (Math.random() - 0.5) * 6;
          } else {
            // Apply gentle baseline camera drift
            translateX += Math.sin(frame * speed) * 12;
            translateY += Math.cos(frame * speed) * 4;
          }
        }
        
        // Translate and draw scaled background
        ctx.translate(width / 2, height / 2);
        ctx.scale(scale, scale);
        ctx.translate(-width / 2, -height / 2);
        ctx.drawImage(bgImage, translateX, translateY, width, height);
        
        ctx.restore();
        
        // Draw standard color grade filters as overlays
        ctx.save();
        ctx.globalCompositeOperation = "color";
        
        if (settings.colorGradingStyle === 'Monochrome Noir') {
          ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
          ctx.fillRect(0, 0, width, height);
        } else if (settings.colorGradingStyle === 'Cyber-neon Pink/Cyan') {
          const lutGradMsg = ctx.createLinearGradient(0, 0, width, height);
          lutGradMsg.addColorStop(0, 'rgba(236,72,153,0.35)');
          lutGradMsg.addColorStop(1, 'rgba(6,182,212,0.35)');
          ctx.fillStyle = lutGradMsg;
          ctx.fillRect(0, 0, width, height);
        } else if (settings.colorGradingStyle === 'Teal & Orange') {
          const lutGradMsg = ctx.createLinearGradient(0, 0, width, height);
          lutGradMsg.addColorStop(0, 'rgba(249,115,22,0.22)');
          lutGradMsg.addColorStop(1, 'rgba(20,184,166,0.22)');
          ctx.fillStyle = lutGradMsg;
          ctx.fillRect(0, 0, width, height);
        } else if (settings.colorGradingStyle === 'Bleach Bypass') {
          ctx.fillStyle = "rgba(128, 128, 128, 0.3)";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        
        // Apply ambient backlighting/atmospheric darkness adjustments
        ctx.fillStyle = "rgba(2, 2, 5, 0.4)";
        ctx.fillRect(0, 0, width, height);
        
      } else {
        // Fallback: Clear with Kelvin-aligned color gradient
        const gradient = ctx.createRadialGradient(width / 2, height / 2, 20, width / 2, height / 2, Math.max(width, height));
        
        let color1 = palette[0];
        let color2 = palette[1];
        let color3 = '#020205';

        if (settings.colorGradingStyle === 'Monochrome Noir') {
          color1 = '#1a1a1a';
          color2 = '#444444';
          color3 = '#000000';
        } else if (settings.colorGradingStyle === 'Cyber-neon Pink/Cyan') {
          color1 = '#2e0854';
          color2 = '#0d5d75';
        } else if (settings.colorGradingStyle === 'Bleach Bypass') {
          color1 = '#2c2d2f';
          color2 = '#1b1b1c';
        } else {
          // Adjust temperature warm vs cool
          if (settings.lightTemperatureKelvin < 4000) {
            color1 = '#422006'; // Warm orange embers
          } else if (settings.lightTemperatureKelvin > 7500) {
            color1 = '#041d3d'; // Clinical ice blue
          }
        }

        gradient.addColorStop(0, color1 + 'dd');
        gradient.addColorStop(0.5, color2 + '55');
        gradient.addColorStop(1, color3);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      }

      // Render cosmic horizon rays (altered by orbital rotation angle & pan)
      ctx.strokeStyle = palette[2] + '1a';
      ctx.lineWidth = 1;
      const angleRad = (settings.orbitalRotation * Math.PI) / 180;
      for (let i = 0; i < 15; i++) {
        const xOffset = Math.sin(frame * 0.005 * settings.motionSpeedMultiplier + i) * 80 + (settings.horizontalPanAngle * 0.5);
        ctx.beginPath();
        ctx.moveTo(width / 2 + xOffset + Math.cos(angleRad) * 40, -50 + Math.sin(angleRad) * 20);
        ctx.lineTo(width / 2 - xOffset - Math.cos(angleRad) * 40, height + 50 - Math.sin(angleRad) * 20);
        ctx.stroke();
      }

      // Render animated particles mimicking cinematic sparks, fog or stardust
      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;

        // Loop bounds
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.fillStyle = settings.colorGradingStyle === 'Monochrome Noir' ? '#ffffff' : p.color;
        
        // Lens coatingBlue Flares blue circles
        if (settings.lensCoating === 'Anamorphic Blue Flare' && Math.random() > 0.98) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Glowing halos for highlight particles adjusted by Depth of field
        if (p.size > 3 && settings.apertureDepthOfField < 4) {
          ctx.shadowColor = settings.colorGradingStyle === 'Monochrome Noir' ? '#999999' : p.color;
          ctx.shadowBlur = 15;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.8 + (3 - settings.apertureDepthOfField)), 0, Math.PI * 2);
          ctx.fillStyle = p.color + '15';
          ctx.fill();
          ctx.shadowBlur = 0; // reset
        }
      });

      // Render custom camera guide alignment grids Representing 30x UI
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }

      // Camera focal ring
      ctx.beginPath();
      // Radius changed by focal zoom focal length slider!
      const radius = 60 + (settings.zoomFocalLength * 0.1);
      ctx.arc(width / 2, height / 2 + Math.sin(frame * 0.02) * 8, radius, 0, Math.PI * 2);
      ctx.strokeStyle = palette[2] + '88';
      ctx.lineWidth = 1.5;
      
      // Anamorphic BLUE flares!
      if (settings.lensCoating === 'Anamorphic Blue Flare') {
        const flareY = height / 2 + Math.sin(frame * 0.02) * 8;
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
        ctx.beginPath();
        ctx.moveTo(width / 2 - radius - 140, flareY);
        ctx.lineTo(width / 2 + radius + 140, flareY);
        ctx.stroke();
      }
      ctx.stroke();

      // Render active Lip sync Waveform indicator if speech dialogue is provided!
      if (settings.lipSyncDialogue && settings.lipSyncDialogue.trim().length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const waveY = height / 2 + Math.sin(frame * 0.02) * 8;
        for (let i = -50; i <= 50; i += 2) {
          const x = width / 2 + i;
          const amplitude = Math.sin(frame * 0.15 + i * 0.1) * (15 + Math.sin(frame * 0.04) * 8);
          if (i === -50) ctx.moveTo(x, waveY + amplitude);
          else ctx.lineTo(x, waveY + amplitude);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#f3e8ff';
        ctx.font = 'bold italic 11px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Lip-Sync dialogue: "${settings.lipSyncDialogue}"`, width / 2, height / 2 - radius - 15);
      }

      // Render custom atmospheric fog layered above
      if (settings.volumetricFogDensity > 0) {
        const fogGradient = ctx.createLinearGradient(0, height, 0, 0);
        fogGradient.addColorStop(0, `rgba(255, 255, 255, ${settings.volumetricFogDensity / 400})`);
        fogGradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fogGradient;
        ctx.fillRect(0, 0, width, height);
      }

      // Render Visual grain noise filter
      if (settings.visualGrainIntensity !== 'None') {
        let opacity = 0.012;
        if (settings.visualGrainIntensity === 'Heavy 16mm Grain') opacity = 0.035;
        if (settings.visualGrainIntensity === 'Retro VHS Static') opacity = 0.06;

        ctx.fillStyle = `rgba(${Math.random() * 255},${Math.random() * 255},${Math.random() * 255}, ${opacity})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Inner abstract triangle or core
      ctx.beginPath();
      ctx.arc(width / 2, height / 2 + Math.sin(frame * 0.02) * 8, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff25';
      ctx.fill();

      // Primary visual subject subtitle overlay
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'normal 12px "JetBrains Mono", monospace';
      ctx.fillText(`< ${scene.visualSubject ? scene.visualSubject.toUpperCase() : 'SEQUENCE CORE'} >`, width / 2, height / 2 + radius + 35);

      // Render scanning timeline bar
      const scanY = (frame * 1.5) % height;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath(); ctx.moveTo(0, scanY); ctx.lineTo(width, scanY); ctx.stroke();

      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [scene, ratio, isPlaying, settings]);

  // Compute transform classes matching visual anim presets
  const getCameraAnimationClass = () => {
    if (!isPlaying) return '';
    const path = (settings.cameraPathType || scene.animationType || 'Orbit').toLowerCase();
    
    if (path.includes('pan') || path === 'dolly') {
      return 'animate-[pan-left_12s_ease-in-out_infinite] scale-110';
    }
    if (path.includes('zoom') || path === 'crane') {
      return 'transition-all duration-[8000ms] ease-out scale-125';
    }
    if (path.includes('orbit') || path.includes('drone')) {
      return 'animate-[orbit_12s_ease-in-out_infinite] scale-110';
    }
    if (path.includes('shake') || path.includes('jitter') || path.includes('shoulder')) {
      return 'animate-[shake_0.5s_infinite] scale-105';
    }
    if (path.includes('roll') || path.includes('tilt')) {
      return 'rotate-3 transition-transform duration-1000 scale-105';
    }
    switch (scene.animationType) {
      case 'pan-left':
        return 'animate-[pan-left_12s_ease-in-out_infinite] scale-110';
      case 'pan-right':
        return 'animate-[pan-right_12s_ease-in-out_infinite] scale-110';
      case 'zoom-in':
        return 'transition-all duration-[8000ms] ease-out scale-125';
      case 'zoom-out':
        return 'transition-all duration-[8000ms] ease-out scale-100';
      case 'shake':
        return 'animate-[bounce_0.2s_infinite]';
      case 'orbit':
        return 'animate-[pulse_4s_infinite] scale-105 saturate-125';
      default:
        return 'transition-transform duration-1000 scale-105';
    }
  };

  const handlePlayToggle = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setCurrentTime(0);
  };

  const progressPercent = Math.min(100, (currentTime / scene.estimatedDuration) * 100);

  return (
    <div id="simulated-player-root" className="w-full glass-panel rounded-2xl overflow-hidden shadow-2xl relative group">
      {/* Aspect Ratio Sized Canvas Frame */}
      <div className={`w-full overflow-hidden relative bg-black flex items-center justify-center ${getAspectRatioClass()}`}>
        
        {/* Dynamic Canvas with Animated CSS transforms to simulate real camera motion */}
        <div className={`w-full h-full duration-1000 origin-center transition-transform ${getCameraAnimationClass()}`}>
          {scene.generatedVideoUrl ? (
            <video 
              src={scene.generatedVideoUrl} 
              className="w-full h-full object-cover block"
              autoPlay={isPlaying}
              loop
              playsInline
              crossOrigin="anonymous"
              ref={(v) => {
                if (v && isPlaying && v.paused) v.play().catch(()=>{});
                else if (v && !isPlaying && !v.paused) v.pause();
              }}
            />
          ) : (
            <canvas 
              ref={canvasRef} 
              className="w-full h-full object-cover block"
            />
          )}
        </div>

        {/* Cinematic Black Bars overlay for letterbox feel */}
        <div className="absolute top-0 left-0 w-full h-[8%] bg-black/75 pointer-events-none flex items-center px-4 justify-between text-[10px] font-mono tracking-wider text-[var(--text-color)]/50 z-20">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-accent animate-pulse" />
            <span>SHOT 0{scene.shotNumber} // TELESCOPIC REC</span>
          </span>
          <span className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[9px] bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).renderEngineMode.toUpperCase()}
          </span>
        </div>
        <div className="absolute bottom-0 left-0 w-full h-[15%] bg-black/75 pointer-events-none flex flex-col justify-center px-4 text-[9px] font-mono text-ui-text/40 z-20 border-t border-[var(--border-color)]">
          <div className="flex justify-between items-center mb-1">
            <span>CAM_PATH: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).cameraPathType.toUpperCase()}</span>
            <span>SHUTTER: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).dynamicShutterAngle}°</span>
            <span>FOCAL: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).zoomFocalLength}mm</span>
            <span>APERTURE: f/{(scene.settings || DEFAULT_CINEMATIC_SETTINGS).apertureDepthOfField}</span>
          </div>
          <div className="flex justify-between items-center text-ui-text/60">
            <span>RO_CANT: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).cameraRollCant}°</span>
            <span>COATING: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).lensCoating.toUpperCase()}</span>
            <span>GRADING: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).colorGradingStyle.toUpperCase()}</span>
            <span>FOLEY: {(scene.settings || DEFAULT_CINEMATIC_SETTINGS).backingFoley.toUpperCase()}</span>
          </div>
        </div>

        {/* Corner watermark indicators */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-[var(--surface-color)] backdrop-blur-md rounded-full p-4">
          {isPlaying ? (
            <Pause className="w-8 h-8 text-ui-text/90" />
          ) : (
            <Play className="w-8 h-8 text-ui-text/90 ml-1" />
          )}
        </div>

        {/* Hover Prompt Preview Overlay */}
        <div className="absolute bottom-10 left-3 right-3 p-3 bg-bg-base/80 backdrop-blur-sm rounded-lg border border-ui-border opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
          <p className="text-[11px] text-ui-text/40 font-mono flex items-center gap-1 mt-0.5 mb-1.5 font-bold uppercase tracking-wide">
            <Sparkles className="w-3 h-3 text-brand-accent" /> Generated Veo AI Video Prompt
          </p>
          <p className="text-[11px] leading-relaxed text-ui-text line-clamp-2 italic">
            "{scene.visualStylePrompt}"
          </p>
        </div>
      </div>

      {/* Modern Player Controller Deck */}
      <div id="player-controls" className="p-4 bg-black/45 backdrop-blur-md border-t border-ui-border text-white select-none">
        {/* Timeline track progress bar */}
        <div className="flex items-center gap-3 mb-3 cursor-pointer group/timeline">
          <span className="text-[11px] font-mono text-ui-text/80 w-8">
            0:{currentTime.toFixed(1).replace('.', ':')}
          </span>
          <div 
            className="flex-1 h-1.5 bg-bg-surface opacity-80 hover:opacity-100 rounded-full overflow-hidden relative"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const ratioPercent = clickX / rect.width;
              setCurrentTime(Number((ratioPercent * scene.estimatedDuration).toFixed(1)));
            }}
          >
            <div 
              className="h-full bg-gradient-to-r from-brand-primary to-brand-accent rounded-full transition-all duration-100 shadow-[0_0_15px_rgba(var(--primary-color),0.4)] relative"
              style={{ width: `${progressPercent}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white scale-0 group-hover/timeline:scale-110 transition-transform"></div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-ui-text/80 w-8 text-right">
            0:{scene.estimatedDuration.toFixed(1).replace('.', ':')}
          </span>
        </div>

        {/* Deck Action Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              id="btn-play-pause"
              onClick={handlePlayToggle}
              className="hover:scale-110 transition-all text-white bg-bg-surface hover:bg-white/20 p-2.5 rounded-full"
              title={isPlaying ? 'Pause Previs' : 'Play Previs Video'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-white" />
              ) : (
                <Play className="w-4 h-4 fill-white translate-x-[1px]" />
              )}
            </button>
            <button 
              id="btn-reset"
              onClick={handleReset}
              className="hover:text-amber-300 transition-colors text-ui-text/60 p-1"
              title="Reset Timeline"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Audio Indicator */}
            <div className="flex items-center gap-2 text-gray-400 group/vol ml-2">
              <Volume2 className="w-4 h-4 group-hover/vol:text-white" />
              <input 
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-16 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-brand-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status Quality Indicator */}
            <div className="bg-white/10 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider font-semibold text-ui-text/90">
              SIMULATED {ratio}
            </div>
            <button className="text-gray-400 hover:text-ui-text p-1">
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
