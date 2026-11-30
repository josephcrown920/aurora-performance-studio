import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Paperclip, Terminal, Film, Music, Megaphone, HelpCircle, Loader2, Cpu, Settings, Layers, Wrench, Check, Mic, MicOff, Volume2, VolumeX, Globe, MapPin, Brain, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message, Project } from '../types';

const CLAUDE_CINEMATIC_PROMPTS = [
  {
    id: 'prompt_lighting',
    title: 'Volumetric Dramatic Lighting',
    description: 'Enhance the scene with high-contrast volumetric lights, dramatic backlighting, and subtle cinematic atmospheric fog.',
    prompt: 'Add high-contrast volumetric dramatic lighting, heavy backlight halos, and moody atmospheric mist to create high cinematic depth.',
    category: 'Lighting',
    icon: Sparkles
  },
  {
    id: 'prompt_color',
    title: 'Cold Cyberpunk Grade',
    description: 'Apply a cold cyberpunk grade with deep teal shadows and electric pink neon reflections across all scenes.',
    prompt: 'Apply a cohesive futuristic cyberpunk color grade featuring deep teal shadows, intense electric pink highlights, and reflective glossy wet surfaces.',
    category: 'Color Treatment',
    icon: Film
  },
  {
    id: 'prompt_anamorphic',
    title: 'Anamorphic Widescreen Flow',
    description: 'Refine all storyboard camera setups to feature ultra-wide anamorphic widescreen ratios, subtle horizontal lens flares, and tracking shots.',
    prompt: 'Refine all shot settings to 2.39:1 anamorphic widescreen aspect. Add premium cinematic horizontal blue lens flares and slow tracking motion.',
    category: 'Camera & Aspect',
    icon: Film
  },
  {
    id: 'prompt_action',
    title: 'Intense Kinetic Sequence',
    description: 'Convert the screenplay layout into a fast-paced action montage with intense camera tilts, sudden focus shifts, and rhythmic foleys.',
    prompt: 'Convert the current scene flow into an intense, high-energy action sequence. Introduce Dutch angles, kinetic snap-zooms, rapid pan-whip transitions, and heavy low-frequency foleys.',
    category: 'Sequence & Sound',
    icon: Music
  },
  {
    id: 'prompt_macro',
    title: 'Immersive Macro Detailing',
    description: 'Reframe the story with immersive close-up details, high macro textures, and detailed shadow gradients for a premium film-set look.',
    prompt: 'Rewrite the scene visual guides to focus on immersive macro close-ups, highlighting extreme tactile textures (like skin sweat, falling raindrops, metallic grit) and soft cinematic shallow depth-of-field.',
    category: 'Details & Textures',
    icon: Layers
  }
];

interface AgentChatProps {
  messages: Message[];
  onSendMessage: (
    text: string, 
    options?: { 
      thinkingMode?: boolean; 
      latencyMode?: 'normal' | 'low'; 
      groundingMode?: 'none' | 'search' | 'maps';
      voiceIntercom?: boolean;
    }
  ) => void;
  isLoading: boolean;
  currentProject: Project | null;
}

export default function AgentChat({ messages, onSendMessage, isLoading, currentProject }: AgentChatProps) {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'prompts'>('chat');

  const [showSkillsPanel, setShowSkillsPanel] = useState(false);
  const [skills, setSkills] = useState(() => {
    const saved = localStorage.getItem('aurora_agent_skills');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing agent skills:', e);
      }
    }
    return {
      claudeMcp: false,
      seedanceImported: false,
      spin50Posts: false,
    };
  });

  // State for Gemini Intelligence Modes
  const [thinkingMode, setThinkingMode] = useState(false);
  const [latencyMode, setLatencyMode] = useState<'normal' | 'low'>('normal');
  const [groundingMode, setGroundingMode] = useState<'none' | 'search' | 'maps'>('none');
  const [voiceIntercom, setVoiceIntercom] = useState(false);

  // Microphone Audio Recording / Transcription States
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setIsTranscribing(true);
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64String = reader.result?.toString().split(',')[1];
          if (base64String) {
            try {
              const res = await fetch('/api/transcribe-audio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audioBase64: base64String, mimeType: 'audio/webm' })
              });
              if (res.ok) {
                const data = await res.json();
                if (data.transcription) {
                  setInputText(prev => prev ? prev + ' ' + data.transcription : data.transcription);
                }
              }
            } catch (err) {
              console.error('Failed to transcribe recorded audio:', err);
            } finally {
              setIsTranscribing(false);
            }
          } else {
            setIsTranscribing(false);
          }
        };
        // Release hardware mic track
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone access denied or unsupported:', err);
      alert('Could not access microphone. Ensure microphone permissions are active in your browser.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('aurora_agent_skills', JSON.stringify(skills));
  }, [skills]);

  const toggleSkill = (key: 'claudeMcp' | 'seedanceImported' | 'spin50Posts') => {
    setSkills(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    onSendMessage(inputText, { thinkingMode, latencyMode, groundingMode, voiceIntercom });
    setInputText('');
  };

  const quickStarters = [
    { label: 'Red-lit studio performance, hanging silver mic', action: 'Create a storyboard for a red-lit studio performance, hanging silver mic, 5s video', icon: Music },
    { label: 'Rooftop golden-hour cover, anamorphic flare', action: 'Create a storyboard for a rooftop golden-hour cover, anamorphic flare, vertical video', icon: Film },
    { label: 'Replace background with neon blue cyclorama', action: 'Create a storyboard where you remove background, replace with neon blue cyclorama', icon: Sparkles },
    { label: 'Plan an artistic music video', action: 'Write me an artistic electropop music video script with heavy rain neon aesthetics', icon: Megaphone },
  ];

  return (
    <div id="agent-chat-panel" className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden relative">
      <div className="absolute inset-0 grid-bg-dots opacity-25 pointer-events-none" />

      {/* Header bar */}
      <div className="p-4 border-b border-[var(--border-color)] bg-[var(--surface-color)] flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 shrink-0 select-none">
            <span className="w-3 h-3 rounded-full bg-[#ff5f56]" />
            <span className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <span className="w-3 h-3 rounded-full bg-[#27c93f]" />
          </div>
          <div className="h-4 w-[1px] bg-white/10" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-[var(--text-color)] text-sm tracking-wider uppercase">AURORA · prime</h3>
              {/* Micro active skill indicators */}
              <div className="flex items-center gap-1">
                {skills.claudeMcp && (
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" title="Claude MCP Skill Active" />
                )}
                {skills.seedanceImported && (
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" title="Seedance Utility Imported" />
                )}
                {skills.spin50Posts && (
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" title="Spin 50 Posts Active" />
                )}
              </div>
            </div>
            <p className="text-[9px] font-mono text-ui-text/60 tracking-widest uppercase">SUPERCOMPUTER ENGINE v5.0</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Skills toggle button */}
          <button
            type="button"
            id="btn-toggle-skills"
            onClick={() => setShowSkillsPanel(!showSkillsPanel)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border transition-all ${
              showSkillsPanel
                ? 'bg-brand-accent/20 text-brand-accent border-brand-accent/40 shadow-sm'
                : 'bg-white/5 text-ui-text/60 border-white/10 hover:text-white hover:bg-white/10'
            }`}
            title="Toggle Agent Skills Configuration"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Skills</span>
          </button>

          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-brand-accent/10 rounded-full text-[10px] font-mono text-brand-accent border border-brand-accent/20">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
            <span>ACTIVE // PORT 3000</span>
          </div>
        </div>
      </div>

      {/* Expandable Agent Skills Configuration Panel */}
      <AnimatePresence>
        {showSkillsPanel && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            id="agent-skills-config-panel"
            className="border-b border-[var(--border-color)] bg-black/40 overflow-hidden z-20 relative"
          >
            <div className="p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-brand-accent" />
                  <span className="text-xs font-mono font-bold tracking-wider uppercase text-white">Agent Skills Configuration</span>
                </div>
                <span className="text-[9px] font-mono text-ui-text/40 tracking-wider">v1.2 // LOCALSTORAGE SYNCED</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Claude MCP Skill Card */}
                <div 
                  id="skill-card-claude-mcp"
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    skills.claudeMcp 
                      ? 'bg-brand-primary/10 border-brand-primary/30' 
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded-md ${skills.claudeMcp ? 'bg-brand-primary/20 text-brand-primary' : 'bg-white/5 text-gray-400'}`}>
                        <Settings className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-display font-semibold text-white">Claude MCP</span>
                    </div>
                    
                    {/* Switch Toggle */}
                    <button
                      type="button"
                      id="toggle-claude-mcp"
                      onClick={() => toggleSkill('claudeMcp')}
                      className={`w-8 h-4 rounded-full p-0.5 transition-colors focus:outline-none relative flex items-center ${
                        skills.claudeMcp ? 'bg-brand-primary' : 'bg-white/10'
                      }`}
                    >
                      <div className={`w-3 h-3 rounded-full bg-black transition-transform duration-200 ${
                        skills.claudeMcp ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                      }`} />
                    </button>
                  </div>
                  <p className="text-[10px] text-ui-text/60 leading-relaxed font-sans">
                    Enable Model Context Protocol context synchronization with development containers.
                  </p>
                </div>

                {/* Seedance Utility Card */}
                <div 
                  id="skill-card-seedance"
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    skills.seedanceImported 
                      ? 'bg-brand-accent/10 border-brand-accent/30' 
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded-md ${skills.seedanceImported ? 'bg-brand-accent/20 text-brand-accent' : 'bg-white/5 text-gray-400'}`}>
                        <Layers className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-display font-semibold text-white">Seedance Utility</span>
                    </div>
                    
                    {/* Import / Mounted Button */}
                    <button
                      type="button"
                      id="toggle-seedance"
                      onClick={() => toggleSkill('seedanceImported')}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase transition-all ${
                        skills.seedanceImported
                          ? 'bg-brand-accent text-black hover:bg-brand-accent/80'
                          : 'bg-white/5 text-gray-400 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      {skills.seedanceImported ? (
                        <>
                          <Check className="w-2.5 h-2.5" />
                          <span>Imported</span>
                        </>
                      ) : (
                        <span>Import</span>
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] text-ui-text/60 leading-relaxed font-sans">
                    Mount the Seedance utility helper library for cinematic meta indexing.
                  </p>
                </div>

                {/* Spin 50 Posts Card */}
                <div 
                  id="skill-card-spin-50-posts"
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    skills.spin50Posts 
                      ? 'bg-purple-500/10 border-purple-500/30' 
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded-md ${skills.spin50Posts ? 'bg-purple-500/20 text-purple-300' : 'bg-white/5 text-gray-400'}`}>
                        <Wrench className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-display font-semibold text-white">Spin 50 Posts</span>
                    </div>
                    
                    {/* Switch Toggle */}
                    <button
                      type="button"
                      id="toggle-spin-50-posts"
                      onClick={() => toggleSkill('spin50Posts')}
                      className={`w-8 h-4 rounded-full p-0.5 transition-colors focus:outline-none relative flex items-center ${
                        skills.spin50Posts ? 'bg-purple-500' : 'bg-white/10'
                      }`}
                    >
                      <div className={`w-3 h-3 rounded-full bg-black transition-transform duration-200 ${
                        skills.spin50Posts ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                      }`} />
                    </button>
                  </div>
                  <p className="text-[10px] text-ui-text/60 leading-relaxed font-sans">
                    Synthesize, queue, and index 50 rapid-fire promotional clips automatically.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab bar selector */}
      <div className="flex border-b border-[var(--border-color)] bg-black/20 px-4 z-10">
        <button
          type="button"
          onClick={() => setActiveSubTab('chat')}
          className={`py-2 px-4 text-[11px] font-mono font-medium tracking-wider uppercase border-b-2 transition-all ${
            activeSubTab === 'chat'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-ui-text/50 hover:text-white'
          }`}
        >
          Director Chat
        </button>
        <button
          type="button"
          id="btn-tab-claude-prompts"
          onClick={() => setActiveSubTab('prompts')}
          className={`py-2 px-4 text-[11px] font-mono font-medium tracking-wider uppercase border-b-2 transition-all ${
            activeSubTab === 'prompts'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-ui-text/50 hover:text-white'
          }`}
        >
          Claude Cinematic Prompts
        </button>
      </div>

      {/* Conditional Subtab Screen Content */}
      {activeSubTab === 'chat' ? (
        /* Messages Scroll Area */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[300px] z-10 scrollbar-thin scrollbar-thumb-white/10">
          <AnimatePresence initial={false}>
            {messages.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12 px-6 flex flex-col items-center justify-center h-full"
              >
                <div className="w-12 h-12 rounded-full bg-brand-accent/10 border border-brand-accent/20 flex items-center justify-center text-brand-accent mb-4 animate-[pulse_3s_infinite]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-display font-bold text-ui-text tracking-tight mb-3">
                  One prompt. Video, image, edit.
                </h2>
                <p className="text-xs text-ui-text/75 max-w-md leading-relaxed mb-8">
                  Type what you want — a music-video shot, a portrait, or an edit on an existing frame. 
                  <strong className="text-brand-accent"> Aurora prime</strong> picks the right model and ships it in seconds. No nodes, no presets, no learning curve.
                </p>

                {/* Suggestions Grid */}
                <div className="grid grid-cols-1 gap-2.5 w-full max-w-md">
                  {quickStarters.map((starter) => {
                    const Icon = starter.icon;
                    return (
                      <button
                        key={starter.label}
                        id={`starter-${starter.label.toLowerCase().replace(/\s+/g, '-')}`}
                        onClick={() => onSendMessage(starter.action)}
                        className="flex items-center gap-3 p-3 bg-white/[0.02] hover:bg-white/[0.06] border border-ui-border hover:border-[var(--border-color)] rounded-xl transition-all text-left text-xs text-ui-text/80 hover:text-ui-text"
                      >
                        <div className="p-1.5 rounded-lg bg-bg-surface opacity-80 text-brand-accent shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 font-medium font-display">{starter.label}</div>
                        <div className="text-[10px] text-ui-text/60 font-mono tracking-wide uppercase">Try Prompt</div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              messages.map((msg, index) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {/* User/Agent label */}
                  <span className="text-[9px] font-mono uppercase tracking-widest text-ui-text/60 mb-1 px-1">
                    {msg.role === 'user' ? 'YOU (DIRECTOR)' : 'AURORA prime'}
                  </span>

                  {/* Bubble */}
                  <div className={`p-4 rounded-2xl max-w-[85%] text-sm leading-relaxed shadow-lg ${
                    msg.role === 'user' 
                      ? 'bg-gradient-to-br from-brand-primary/95 to-indigo-900/95 text-ui-text rounded-tr-none border border-brand-primary/20' 
                      : 'bg-white/5 text-ui-text rounded-tl-none border border-ui-border'
                  }`}>
                    <p className="whitespace-pre-line font-sans">{msg.content}</p>

                    {/* Dyn Suggested prompt triggers returned inside message */}
                    {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-white/5">
                        {msg.suggestedActions.map((action, i) => (
                          <button
                            key={i}
                            onClick={() => onSendMessage(action.action)}
                            className="flex items-center gap-1 px-2.5 py-1 bg-brand-accent/15 border border-brand-accent/25 hover:bg-brand-accent/25 hover:border-brand-accent/40 rounded-full text-[11px] text-brand-accent font-mono transition-all"
                          >
                            <Sparkles className="w-3 h-3 text-purple-300" />
                            <span>{action.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <span className="text-[9px] font-mono text-ui-text/50 mt-1 px-1">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </motion.div>
              ))
            )}
          </AnimatePresence>

          {/* Typing Loader Indicator */}
          {isLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-start"
            >
              <span className="text-[9px] font-mono uppercase tracking-widest text-gray-500 mb-1 px-1">
                AURORA prime
              </span>
              <div className="bg-white/5 border border-ui-border rounded-2xl rounded-tl-none p-4 flex items-center gap-2 max-w-[85%]">
                <Loader2 className="w-4 h-4 text-brand-accent animate-spin shrink-0" />
                <span className="text-xs font-mono text-ui-text/60">Aurora prime is directing shot modifications...</span>
              </div>
            </motion.div>
          )}
          <div ref={chatEndRef} />
        </div>
      ) : (
        /* Claude Cinematic Prompts Preset Library Screen */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[300px] z-10 scrollbar-thin scrollbar-thumb-white/10 bg-black/10">
          <div className="text-[11px] text-ui-text/60 leading-relaxed font-sans border-b border-white/5 pb-3">
            Select a pre-defined <strong className="text-brand-accent">Claude Cinematic Prompt</strong> preset below. This will help refine the visual scenes, style guides, ratios, and lighting parameters of your current storyboard project.
          </div>
          <div className="grid grid-cols-1 gap-3">
            {CLAUDE_CINEMATIC_PROMPTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  id={item.id}
                  className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[9px] font-mono px-2 py-0.5 bg-brand-primary/10 text-brand-primary border border-brand-primary/20 rounded-full font-bold uppercase tracking-wider">
                        {item.category}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          id={`btn-apply-${item.id}`}
                          onClick={() => {
                            setInputText(item.prompt);
                            setActiveSubTab('chat');
                            setTimeout(() => {
                              document.getElementById('chat-textarea')?.focus();
                            }, 50);
                          }}
                          className="px-2.5 py-1 bg-white/5 hover:bg-white/15 text-white rounded text-[9px] font-mono font-bold uppercase transition-all"
                        >
                          Load Prompt
                        </button>
                        <button
                          type="button"
                          id={`btn-direct-${item.id}`}
                          onClick={() => {
                            onSendMessage(item.prompt);
                            setActiveSubTab('chat');
                          }}
                          className="px-2.5 py-1 bg-brand-accent/20 hover:bg-brand-accent text-brand-accent hover:text-black rounded text-[9px] font-mono font-bold uppercase transition-all"
                        >
                          Send Instantly
                        </button>
                      </div>
                    </div>
                    <h4 className="text-xs font-display font-bold text-white mt-2">{item.title}</h4>
                    <p className="text-[11px] text-ui-text/70 leading-relaxed mt-1 font-sans">{item.description}</p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-white/5">
                    <p className="text-[10px] font-mono text-brand-primary italic leading-relaxed">
                      "{item.prompt}"
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dynamic suggerated action buttons above input box */}
      {messages.length > 0 && !isLoading && (
        <div className="px-4 pb-2 pt-1 flex gap-2 overflow-x-auto select-none no-scrollbar z-10 border-t border-white/5 bg-black/10">
          <button 
            onClick={() => onSendMessage("Add more dramatic high-contrast cinematic lighting to the storyboard")}
            className="shrink-0 scale-95 py-1 px-2.5 bg-white/5 hover:bg-bg-surface opacity-80 hover:opacity-100 border border-white/5 rounded-full text-[10px] font-mono text-gray-300 transition-all hover:text-ui-text"
          >
            💡 +Dramatic Lighting
          </button>
          <button 
            onClick={() => onSendMessage("Adjust all camera moments to rapid tracking moves")}
            className="shrink-0 scale-95 py-1 px-2.5 bg-white/5 hover:opacity-100 border border-white/5 rounded-full text-[10px] font-mono text-gray-300 transition-all hover:text-ui-text"
          >
            🎥 Rapid Camera Moves
          </button>
          <button 
            onClick={() => onSendMessage("Incorporate sweeping synthesizer and dark bass to the audio track")}
            className="shrink-0 scale-95 py-1 px-2.5 bg-white/5 hover:bg-bg-surface border border-white/5 rounded-full text-[10px] font-mono text-gray-300 transition-all hover:text-white"
          >
            🎵 Heavy Synth Foleys
          </button>
        </div>
      )}

      {/* Input Form Deck */}
      <div className="p-4 bg-[var(--surface-color)] border-t border-white/5 z-10">
        <form onSubmit={handleSend} className="relative bg-[#171622] rounded-xl border border-white/10 focus-within:border-brand-accent/40 shadow-inner group transition-all duration-300 flex flex-col">
          <div className="flex items-start">
            <div className="pl-4 pt-4 text-brand-accent select-none text-lg">
              🪄
            </div>
            <div className="flex-1">
              <textarea
                id="chat-textarea"
                rows={2}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder={currentProject ? "Request specific scene changes, lighting presets or audio edits..." : "make me a red-lit studio performance, hanging silver mic..."}
                className="w-full bg-transparent pl-2 pr-4 pt-3 pb-3 outline-none text-white text-sm placeholder-gray-500 resize-none font-sans scrollbar-none"
              />
            </div>
          </div>

          {/* Gemini Advanced Intelligence Mode Toggles & Transcribe deck */}
          <div className="px-4 py-2 border-t border-white/5 bg-black/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Thinking mode */}
              <button
                type="button"
                id="toggle-thinking-mode"
                onClick={() => {
                  setThinkingMode(!thinkingMode);
                  if (!thinkingMode) setLatencyMode('normal'); // Mutually exclusive
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
                  thinkingMode
                    ? 'bg-brand-primary/20 text-brand-primary border-brand-primary/40 shadow-[0_0_8px_rgba(100,116,255,0.2)]'
                    : 'bg-white/[0.02] text-gray-400 border-white/5 hover:text-white hover:bg-white/5'
                }`}
                title="Enable High Thinking Level (gemini-3.1-pro-preview)"
              >
                <Brain className={`w-3.5 h-3.5 ${thinkingMode ? 'animate-pulse' : ''}`} />
                <span>Thinking</span>
              </button>

              {/* Low latency mode */}
              <button
                type="button"
                id="toggle-low-latency"
                onClick={() => {
                  const nextVal = latencyMode === 'low' ? 'normal' : 'low';
                  setLatencyMode(nextVal);
                  if (nextVal === 'low') setThinkingMode(false); // Mutually exclusive
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
                  latencyMode === 'low'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                    : 'bg-white/[0.02] text-gray-400 border-white/5 hover:text-white hover:bg-white/5'
                }`}
                title="Enable Low-Latency Responses (gemini-3.1-flash-lite)"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Lite</span>
              </button>

              {/* Search Grounding */}
              <button
                type="button"
                id="toggle-search-grounding"
                onClick={() => {
                  setGroundingMode(groundingMode === 'search' ? 'none' : 'search');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
                  groundingMode === 'search'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-white/[0.02] text-gray-400 border-white/5 hover:text-white hover:bg-white/5'
                }`}
                title="Enable Google Search Grounding tool (gemini-3.5-flash)"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>

              {/* Maps Grounding */}
              <button
                type="button"
                id="toggle-maps-grounding"
                onClick={() => {
                  setGroundingMode(groundingMode === 'maps' ? 'none' : 'maps');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
                  groundingMode === 'maps'
                    ? 'bg-teal-500/20 text-teal-400 border-teal-500/40'
                    : 'bg-white/[0.02] text-gray-400 border-white/5 hover:text-white hover:bg-white/5'
                }`}
                title="Enable Google Maps Grounding tool (gemini-3.5-flash)"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Maps</span>
              </button>

              {/* Voice Intercom */}
              <button
                type="button"
                id="toggle-voice-intercom"
                onClick={() => setVoiceIntercom(!voiceIntercom)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
                  voiceIntercom
                    ? 'bg-purple-500/20 text-purple-400 border-purple-500/40 shadow-[0_0_8px_rgba(168,85,247,0.2)]'
                    : 'bg-white/[0.02] text-gray-400 border-white/5 hover:text-white hover:bg-white/5'
                }`}
                title="Live Voice Conversation (gemini-3.1-flash-live-preview)"
              >
                {voiceIntercom ? <Volume2 className="w-3.5 h-3.5 animate-bounce" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Voice</span>
              </button>
            </div>

            {/* Mic Transcription Button */}
            <div className="flex items-center gap-1.5">
              {isTranscribing && (
                <span className="text-[10px] text-brand-accent flex items-center gap-1 animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Transcribing...
                </span>
              )}
              <button
                type="button"
                id="btn-voice-record"
                onClick={isRecording ? stopRecording : startRecording}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all ${
                  isRecording
                    ? 'bg-red-500 text-white animate-pulse hover:bg-red-600'
                    : 'bg-brand-accent/20 text-brand-accent hover:bg-brand-accent hover:text-black'
                }`}
                title={isRecording ? 'Stop Voice Recording' : 'Speak / Transcribe Voice'}
              >
                {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{isRecording ? 'Recording' : 'Speak'}</span>
              </button>
            </div>
          </div>

          {/* Action icon controllers & Send deck */}
          <div className="px-4 py-3 bg-[#0f0e16] rounded-b-xl flex items-center justify-between border-t border-white/5">
            <div className="flex items-center gap-3 text-gray-500">
              {/* Fake attachment file picker */}
              <button 
                type="button" 
                onClick={() => alert("Reference assets uploads are enabled in production workspace! Select a scene description file, starting shot, or logo image to guide Aurora prime.")}
                className="hover:text-white transition-colors" 
                title="Mock reference imagery/story"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button 
                type="button" 
                onClick={() => setInputText('/help')}
                className="hover:text-white transition-colors" 
                title="Aurora prime terminal commands"
              >
                <Terminal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[10px] font-mono text-gray-500">Press Enter ↵</span>
              <button
                type="submit"
                id="btn-send-message"
                disabled={!inputText.trim() || isLoading}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  inputText.trim() && !isLoading
                    ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-white hover:scale-105 active:scale-95 shadow-[0_0_15px_rgba(var(--primary-color),0.4)] shadow-brand-accent/20'
                    : 'bg-white/5 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
