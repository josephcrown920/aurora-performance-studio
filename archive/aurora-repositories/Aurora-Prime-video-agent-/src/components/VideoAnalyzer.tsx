import React, { useState, useEffect, useRef } from 'react';
import { 
  UploadCloud, Youtube, Video, FileVideo, Search, Sparkles, Plus, Trash2, 
  Play, Pause, Tv, Activity, Tag, Columns, Bot, Send, CheckCircle2, 
  List, Eye, Loader2, HelpCircle, Clock, Sliders, Film, ArrowRight, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface AnalyzedVideoData {
  title: string;
  duration: string;
  summary: string;
  objects: Array<{
    id: string;
    timestamp: string;
    name: string;
    confidence: number;
    area: string;
    description: string;
  }>;
  scenes: Array<{
    id: string;
    timestamp: string;
    sceneNumber: number;
    title: string;
    description: string;
    visualStyle: string;
    keyColors: string[];
    cameraAngle: string;
  }>;
  actions: Array<{
    id: string;
    timestamp: string;
    name: string;
    category: 'movement' | 'camera' | 'sfx' | 'interaction';
    intensity: 'low' | 'medium' | 'high';
    description: string;
  }>;
  videoBrief: {
    resolution: string;
    framerates: string;
    codec: string;
    primaryAtmosphere: string;
  };
}

interface StoredVideo {
  id: string;
  name: string;
  source: 'upload' | 'youtube' | 'vimeo';
  url: string;
  embedUrl?: string;
  size?: string;
  videoId?: string;
  timestamp: string;
  analyzedData?: AnalyzedVideoData;
  userDescription?: string;
}

const DEFAULT_STORED_VIDEOS: StoredVideo[] = [
  {
    id: 'vid_sample_01',
    name: 'Symphony-of-the-Morning-Brew.mp4',
    source: 'upload',
    url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format',
    size: '12.4 MB',
    timestamp: '2026-06-19T06:00:00Z'
  },
  {
    id: 'vid_sample_02',
    name: 'Lo-Fi Chill Hop Beats (YouTube)',
    source: 'youtube',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    videoId: 'dQw4w9WgXcQ',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    timestamp: '2026-06-19T06:15:00Z'
  }
];

export default function VideoAnalyzer() {
  // Library of videos
  const [videos, setVideos] = useState<StoredVideo[]>(() => {
    const saved = localStorage.getItem('stored_video_library');
    return saved ? JSON.parse(saved) : DEFAULT_STORED_VIDEOS;
  });

  // Active playing / analyzed video
  const [activeVideo, setActiveVideo] = useState<StoredVideo | null>(() => {
    return videos[0] || null;
  });

  // URL inputs
  const [streamUrl, setStreamUrl] = useState('');
  const [streamError, setStreamError] = useState('');

  // Dropdown/tab states
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<'objects' | 'scenes' | 'actions' | 'overview'>('overview');
  const [isVideoAnalyzeLoading, setIsVideoAnalyzeLoading] = useState(false);

  // Drag and drop states
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSelectedFile, setUploadSelectedFile] = useState<File | null>(null);
  const [uploadContext, setUploadContext] = useState('');

  // Interactive AI co-pilot chat logs
  const [chatLog, setChatLog] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('stored_video_library', JSON.stringify(videos));
  }, [videos]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatLog]);

  // Parse streams (YouTube/Vimeo)
  const handleAddStreamLink = (e: React.FormEvent) => {
    e.preventDefault();
    setStreamError('');

    if (!streamUrl.trim()) return;

    let source: 'youtube' | 'vimeo' | null = null;
    let videoId = '';
    let embedUrl = '';

    // Youtube parsers
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const ytMatch = streamUrl.match(youtubeRegex);

    // Vimeo parsers
    const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/;
    const vimeoMatch = streamUrl.match(vimeoRegex);

    if (ytMatch && ytMatch[1]) {
      source = 'youtube';
      videoId = ytMatch[1];
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } else if (vimeoMatch && vimeoMatch[1]) {
      source = 'vimeo';
      videoId = vimeoMatch[1];
      embedUrl = `https://player.vimeo.com/video/${videoId}`;
    }

    if (!source) {
      setStreamError('Could not recognize valid YouTube or Vimeo URL. Examples:\n- https://www.youtube.com/watch?v=dQw4w9WgXcQ\n- https://vimeo.com/76979871');
      return;
    }

    const titleFromName = source === 'youtube' ? `YouTube Stream [${videoId}]` : `Vimeo Stream [${videoId}]`;

    const newVideo: StoredVideo = {
      id: 'vid_' + Math.random().toString(36).substr(2, 9),
      name: titleFromName,
      source: source,
      url: streamUrl,
      embedUrl: embedUrl,
      videoId: videoId,
      timestamp: new Date().toISOString()
    };

    const nextVideos = [newVideo, ...videos];
    setVideos(nextVideos);
    setStreamUrl('');
    setActiveVideo(newVideo);
    
    // Clear chat log because we have a new topic loaded
    setChatLog([]);
  };

  // Drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/')) {
        setUploadSelectedFile(file);
      } else {
        alert('Please drop an actual MP4, WebM or MOV video file layout!');
      }
    }
  };

  const handleSelectFileClick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadSelectedFile(e.target.files[0]);
    }
  };

  // Store uploaded video in Library
  const handleStoreUploadedVideo = (processInstantly = false) => {
    if (!uploadSelectedFile) return;

    const mockBlobUrl = URL.createObjectURL(uploadSelectedFile);
    const mockSizeStr = (uploadSelectedFile.size / (1024 * 1024)).toFixed(1) + ' MB';

    const newVideo: StoredVideo = {
      id: 'vid_' + Math.random().toString(36).substr(2, 9),
      name: uploadSelectedFile.name,
      source: 'upload',
      url: mockBlobUrl,
      size: mockSizeStr,
      timestamp: new Date().toISOString(),
      userDescription: uploadContext.trim()
    };

    const nextVideos = [newVideo, ...videos];
    setVideos(nextVideos);
    setUploadSelectedFile(null);
    setUploadContext('');
    setActiveVideo(newVideo);
    
    // Clear chat log
    setChatLog([]);

    if (processInstantly) {
      setTimeout(() => {
        handleTriggerAIAnalysis(newVideo);
      }, 300);
    }
  };

  // Launch AI Video Analyzer (Queries Flask/Express server)
  const handleTriggerAIAnalysis = async (specificVideo?: StoredVideo) => {
    const videoToAnalyze = specificVideo || activeVideo;
    if (!videoToAnalyze) return;

    setIsVideoAnalyzeLoading(true);

    try {
      let videoBase64 = null;
      let videoMimeType = null;
      if (videoToAnalyze.source === 'upload' && videoToAnalyze.url) {
        // Fetch blob and convert to base64
        const blob = await fetch(videoToAnalyze.url).then(r => r.blob());
        const reader = new FileReader();
        videoBase64 = await new Promise((resolve) => {
          reader.onloadend = () => {
            const result = reader.result as string;
            const match = result.match(/^data:([^;]+);base64,(.+)$/);
            if (match) {
              videoMimeType = match[1];
              resolve(match[2]);
            } else {
              resolve(null);
            }
          };
          reader.readAsDataURL(blob);
        });
      }

      const response = await fetch('/api/analyze-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoName: videoToAnalyze.name,
          videoSource: videoToAnalyze.source,
          youtubeId: videoToAnalyze.videoId,
          vimeoId: videoToAnalyze.videoId,
          userDescription: videoToAnalyze.userDescription || "",
          videoBase64: videoBase64,
          videoMimeType: videoMimeType
        })
      });

      if (!response.ok) {
        throw new Error('Analysis pipeline returned bad status');
      }

      const analyzedDetails: AnalyzedVideoData = await response.json();

      // Save to library
      const updatedList = videos.map(v => {
        if (v.id === videoToAnalyze.id) {
          return { ...v, analyzedData: analyzedDetails };
        }
        return v;
      });

      setVideos(updatedList);
      setActiveVideo({ ...videoToAnalyze, analyzedData: analyzedDetails });
      setActiveAnalysisTab('overview');

      // Append assistant introduce in grounded message log
      setChatLog([
        {
          role: 'assistant',
          content: `Hello! I have fully audited, tagged, and analyzed "${analyzedDetails.title}".\n\nI constructed a timeline identifying objects, classified actions, and mapped distinct scene transitions. Use the inspection tabs above, or chat with me here to query specific scene details, detected coordinates, and atmospheric plans!`
        }
      ]);

    } catch (e: any) {
      console.error(e);
      alert('Error occurred while attempting video analysis: ' + e.message);
    } finally {
      setIsVideoAnalyzeLoading(false);
    }
  };

  const handleDeleteVideo = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to dismiss this video from your workspace library?')) {
      const remaining = videos.filter(v => v.id !== id);
      setVideos(remaining);
      if (activeVideo?.id === id) {
        setActiveVideo(remaining[0] || null);
        setChatLog([]);
      }
    }
  };

  // Conversational grounded Q&A with AI model
  const handleSendChatQuery = async () => {
    if (!chatInput.trim() || isChatLoading || !activeVideo?.analyzedData) return;

    const userMessage = chatInput;
    setChatInput('');

    const newLog = [...chatLog, { role: 'user', content: userMessage } as const];
    setChatLog(newLog);
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/video-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newLog,
          analyzedData: activeVideo.analyzedData
        })
      });

      if (!response.ok) throw new Error('Model error');

      const data = await response.json();
      setChatLog([...newLog, { role: 'assistant', content: data.content }]);
    } catch (err: any) {
      console.error(err);
      setChatLog([...newLog, { role: 'assistant', content: "Intercom fault. I couldn't connect to my semantic audio processors. Please try typing your request again!" }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 py-6" id="video-analyzer-suite">
      
      {/* Left Column: Uploading interface and workspace video library (lg:col-span-4) */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Stream linking and Uploading container */}
        <div className="bg-[#100f1a]/40 backdrop-blur-md p-5 rounded-2xl border border-[var(--border-color)]">
          <div className="flex items-center gap-2 mb-3">
            <Video className="w-5 h-5 text-brand-primary" />
            <h3 className="font-display font-bold text-white text-base">Add Video Source</h3>
          </div>
          
          {/* Tabs for Upload vs Link */}
          <div className="flex flex-col gap-4">
            
            {/* Drag & Drop Upload Zone */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                isDragging 
                  ? 'border-brand-accent bg-brand-accent/5' 
                  : uploadSelectedFile 
                  ? 'border-brand-primary/60 bg-brand-primary/5' 
                  : 'border-white/10 hover:border-brand-primary/45 hover:bg-white/[0.02]'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleSelectFileClick} 
                className="hidden" 
                accept="video/*" 
              />
              
              <UploadCloud className="w-8 h-8 text-gray-500 mx-auto mb-2" />
              
              {!uploadSelectedFile ? (
                <div>
                  <p className="text-xs font-semibold text-gray-200">Drag & drop video file</p>
                  <p className="text-[10px] font-mono text-gray-500 uppercase mt-1">Supports MP4, WebM up to 100MB</p>
                </div>
              ) : (
                <div onClick={(e) => e.stopPropagation()}>
                  <p className="text-xs font-bold text-brand-primary truncate max-w-[200px] mx-auto">{uploadSelectedFile.name}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{(uploadSelectedFile.size / (1024 * 1024)).toFixed(1)} MB</p>
                  
                  {/* Optional user description to guide analysis */}
                  <div className="mt-3.5 max-w-[220px] mx-auto text-left">
                    <label className="text-[9px] font-mono text-gray-400 block mb-1 uppercase tracking-wider">
                      Cues / Content Descriptor
                    </label>
                    <input
                      type="text"
                      value={uploadContext}
                      onChange={(e) => setUploadContext(e.target.value)}
                      placeholder="e.g. brown dog in the park, custom recipes, beach, dev computer"
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-gray-600 outline-none focus:border-brand-accent/40 focus:bg-black/80 transition-colors font-sans"
                    />
                  </div>
                  
                  {/* Store / Process Options Row */}
                  <div className="flex gap-2 justify-center mt-3.5 select-none">
                    <button
                      onClick={() => handleStoreUploadedVideo(false)}
                      className="px-2.5 py-1.5 bg-bg-surface text-ui-text hover:border-brand-primary border border-ui-border text-[10px] font-mono font-bold rounded-lg transition-all"
                    >
                      Store in Library
                    </button>
                    <button
                      onClick={() => handleStoreUploadedVideo(true)}
                      className="px-2.5 py-1.5 bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] font-bold text-[10px] rounded-lg transition-all"
                    >
                      Process Directly
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Platform Streaming URLs Section */}
            <form onSubmit={handleAddStreamLink} className="flex flex-col gap-2 mt-2">
              <label className="text-[10px] font-mono text-ui-text/50 uppercase tracking-widest leading-none font-bold">
                Fetch from Streaming Platform
              </label>
              
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2.5 text-gray-500">
                    <Youtube className="w-4 h-4" />
                  </span>
                  <input
                    type="url"
                    value={streamUrl}
                    onChange={(e) => setStreamUrl(e.target.value)}
                    placeholder="YouTube or Vimeo URL link"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 text-ui-text placeholder-gray-600 outline-none rounded-xl text-xs border border-white/5 focus:border-brand-accent/40 focus:bg-black/60 transition-all font-sans"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 bg-bg-surface hover:opacity-100 border border-ui-border text-brand-accent hover:border-brand-accent font-semibold rounded-xl text-xs transition-colors shrink-0"
                  title="Import stream"
                >
                  Fetch
                </button>
              </div>

              {streamError && (
                <p className="text-[10px] text-red-400 font-mono italic leading-normal mt-1 whitespace-pre-line">
                  {streamError}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Video Library Catalog List */}
        <div className="bg-[#100f1a]/40 backdrop-blur-md p-5 rounded-2xl border border-[var(--border-color)] flex-1 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between mb-3 text-xs select-none">
            <span className="font-mono text-ui-text/50 font-bold uppercase tracking-widest">Workspace Catalog</span>
            <span className="bg-white/5 text-gray-400 font-mono px-2 py-0.5 rounded text-[10px]">{videos.length} videos</span>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5 max-h-[350px] lg:max-h-[500px]">
            {videos.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5 rounded-xl bg-black/10">
                <FileVideo className="w-8 h-8 text-white/10 mb-2 animate-pulse" />
                <p className="text-[11px] text-gray-500 font-mono">No video sources cataloged yet. Paste YouTube links or drag MP4 clips up!</p>
              </div>
            ) : (
              videos.map((vid) => (
                <div
                  key={vid.id}
                  onClick={() => {
                    setActiveVideo(vid);
                    // Clear chat logs or adapt
                    setChatLog(vid.analyzedData ? [
                      {
                        role: 'assistant',
                        content: `Loaded cached video analysis for "${vid.analyzedData.title}".\n\nAsk me any questions about the tracked object lists, scene blocks, or choreographies!`
                      }
                    ] : []);
                  }}
                  className={`group p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-all duration-300 cursor-pointer ${
                    activeVideo?.id === vid.id 
                      ? 'bg-[#151322] border-brand-primary' 
                      : 'bg-black/20 border-white/5 hover:bg-black/35 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* Icon indicator */}
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      vid.source === 'youtube' 
                        ? 'bg-red-950/40 text-red-400' 
                        : vid.source === 'vimeo' 
                        ? 'bg-sky-950/40 text-sky-400' 
                        : 'bg-indigo-950/40 text-indigo-400'
                    }`}>
                      {vid.source === 'youtube' ? (
                        <Youtube className="w-4 h-4" />
                      ) : (
                        <FileVideo className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-200 truncate group-hover:text-white transition-colors">
                        {vid.name}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-2 mt-1 font-mono text-[9px] text-gray-500">
                        <span className="capitalize">{vid.source}</span>
                        {vid.size && <span>• {vid.size}</span>}
                        {vid.analyzedData ? (
                          <span className="text-emerald-400 font-bold bg-emerald-950/40 px-1 py-0.2 rounded inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                            ANALYZED
                          </span>
                        ) : (
                          <span className="text-gray-400">UNPROCESSED</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleDeleteVideo(vid.id, e)}
                    className="text-gray-500 hover:text-red-400 p-1 rounded-md bg-white/0 hover:bg-white/5 transition-all shrink-0"
                    title="Remove from workspace"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Right Column: Embedded/Iframe Video Player, Inspectors and co-pilot Q&A chat (lg:col-span-8) */}
      <div className="lg:col-span-8 flex flex-col gap-6">
        
        {activeVideo ? (
          <div className="flex flex-col gap-6">
            
            {/* Interactive Player Screen and Header summary */}
            <div className="bg-[#100f1a]/40 backdrop-blur-md rounded-2xl border border-[var(--border-color)] overflow-hidden">
              <div className="p-4 bg-black/40 border-b border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[9px] font-mono tracking-widest text-brand-primary uppercase font-bold bg-brand-primary/10 px-2 py-0.5 rounded">
                    Active Inspection Target
                  </span>
                  <h2 className="text-base font-display font-bold text-white tracking-tight mt-1">
                    {activeVideo.name}
                  </h2>
                </div>

                <div className="flex gap-2">
                  <a
                    href={activeVideo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 text-gray-400 hover:text-white border border-white/5 rounded-lg text-[10px] font-mono transition-all"
                  >
                    <span>Full URL</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {!activeVideo.analyzedData && (
                    <button
                      onClick={() => handleTriggerAIAnalysis()}
                      disabled={isVideoAnalyzeLoading}
                      className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] font-bold rounded-lg text-[10px] transition-all whitespace-nowrap"
                    >
                      {isVideoAnalyzeLoading ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#000]" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Run AI Analysis</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Player Element Area */}
              <div className="bg-black/95 relative w-full aspect-video flex items-center justify-center border-b border-white/5 shadow-inner">
                {activeVideo.source === 'youtube' && activeVideo.embedUrl ? (
                  <iframe 
                    className="w-full h-full relative z-10" 
                    src={activeVideo.embedUrl} 
                    title={activeVideo.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                    allowFullScreen 
                  />
                ) : activeVideo.source === 'vimeo' && activeVideo.embedUrl ? (
                  <iframe 
                    className="w-full h-full relative z-10" 
                    src={activeVideo.embedUrl} 
                    title={activeVideo.name}
                    allow="autoplay; fullscreen; picture-in-picture" 
                    allowFullScreen 
                  />
                ) : activeVideo.source === 'upload' && activeVideo.url.startsWith('blob:') ? (
                  <video 
                    className="w-full h-full relative z-10" 
                    src={activeVideo.url} 
                    controls 
                  />
                ) : (
                  /* Elegant visual backdrop placeholder if local upload without fully loaded blob url */
                  <div className="text-center p-8 select-none">
                    <div className="w-16 h-16 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary mx-auto mb-4 animate-[ripple_3s_infinite]">
                      <FileVideo className="w-8 h-8" />
                    </div>
                    <span className="font-mono text-[10px] text-brand-accent tracking-widest uppercase font-bold block mb-1">
                      LOCAL MEMORY PREVIEW
                    </span>
                    <h4 className="font-display font-medium text-gray-300 max-w-sm text-sm">
                      Streaming from local storage library
                    </h4>
                    <p className="text-xs text-gray-500 font-sans mt-1">
                      Activate the video processor directly below to parse features.
                    </p>
                  </div>
                )}
              </div>

              {/* Status statistics row */}
              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#100f1a]/20 font-mono text-[10px] text-gray-400 border-t border-white/[0.02]">
                <div>
                  <span className="block text-gray-500 uppercase tracking-wider font-extrabold text-[9px]">SOURCE SPEC</span>
                  <span className="text-gray-300 font-semibold capitalize mt-0.5 block">{activeVideo.source} Platform</span>
                </div>
                <div>
                  <span className="block text-gray-500 uppercase tracking-wider font-extrabold text-[9px]">TIME STAMPED</span>
                  <span className="text-gray-300 font-semibold mt-0.5 block">{new Date(activeVideo.timestamp).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="block text-gray-500 uppercase tracking-wider font-extrabold text-[9px]">OBJECTS FOUND</span>
                  <span className="text-gray-300 font-semibold mt-0.5 block">
                    {activeVideo.analyzedData ? `${activeVideo.analyzedData.objects.length} Detections` : 'Awaiting Audit'}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-500 uppercase tracking-wider font-extrabold text-[9px]">PRIMARY RESOLUTION</span>
                  <span className="text-[var(--primary-color)] font-bold mt-0.5 block animate-pulse font-mono">
                    {activeVideo.analyzedData ? activeVideo.analyzedData.videoBrief.resolution : 'Ready to analyze'}
                  </span>
                </div>
              </div>
            </div>

            {/* AI Video Audit Timeline Inspectors */}
            {activeVideo.analyzedData ? (
              <div className="flex flex-col gap-3">
                
                {/* Switcher Navigation Buttons */}
                <div className="flex bg-[#100f1a]/50 p-1 rounded-xl gap-1 border border-white/5 select-none text-xs">
                  <button
                    onClick={() => setActiveAnalysisTab('overview')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-mono font-extrabold uppercase transition-all ${
                      activeAnalysisTab === 'overview'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] shadow-md'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>Brief Overview</span>
                  </button>
                  <button
                    onClick={() => setActiveAnalysisTab('objects')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-mono font-extrabold uppercase transition-all ${
                      activeAnalysisTab === 'objects'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] shadow-md'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Objects Catalog</span>
                  </button>
                  <button
                    onClick={() => setActiveAnalysisTab('scenes')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-mono font-extrabold uppercase transition-all ${
                      activeAnalysisTab === 'scenes'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] shadow-md'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Columns className="w-3.5 h-3.5" />
                    <span>Scene Breaks</span>
                  </button>
                  <button
                    onClick={() => setActiveAnalysisTab('actions')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-mono font-extrabold uppercase transition-all ${
                      activeAnalysisTab === 'actions'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] shadow-md'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Action Motion</span>
                  </button>
                </div>

                {/* Sub Tab contents (Cards Grid details) */}
                <div className="bg-[#100f1a]/30 backdrop-blur-md p-5 rounded-2xl border border-[var(--border-color)] text-left">
                  <AnimatePresence mode="wait">
                    
                    {/* Tab: Overview */}
                    {activeAnalysisTab === 'overview' && (
                      <motion.div
                        key="tab-overview"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="flex flex-col gap-4 text-xs font-sans"
                      >
                        <div>
                          <h4 className="font-display font-bold text-white text-base leading-tight mb-1">
                            {activeVideo.analyzedData.title}
                          </h4>
                          <span className="font-mono text-[9px] text-[#fff] bg-[#fff]/10 rounded px-1.5 py-0.5 inline-block">
                             DURATION: {activeVideo.analyzedData.duration} SEC SECONDS
                          </span>
                          <p className="text-gray-300 leading-relaxed text-xs mt-2 italic font-sans border-l-2 border-brand-accent/50 pl-3">
                            "{activeVideo.analyzedData.summary}"
                          </p>
                        </div>

                        <div className="border-t border-white/5 pt-3 mt-1">
                          <h5 className="font-mono font-extrabold text-gray-400 uppercase tracking-wider text-[10px] mb-2">Technical Briefing</h5>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[11px] font-mono">
                            <div className="p-2.5 bg-black/20 rounded-lg">
                              <span className="block text-gray-500 uppercase tracking-widest text-[9px]">Frame Rates</span>
                              <span className="text-gray-300 font-semibold">{activeVideo.analyzedData.videoBrief.framerates}</span>
                            </div>
                            <div className="p-2.5 bg-black/20 rounded-lg">
                              <span className="block text-gray-500 uppercase tracking-widest text-[9px]">Codec Format</span>
                              <span className="text-gray-300 font-semibold">{activeVideo.analyzedData.videoBrief.codec}</span>
                            </div>
                            <div className="p-2.5 bg-black/20 rounded-lg">
                              <span className="block text-gray-500 uppercase tracking-widest text-[9px]">Core Atmosphere</span>
                              <span className="text-gray-300 font-semibold">{activeVideo.analyzedData.videoBrief.primaryAtmosphere}</span>
                            </div>
                            <div className="p-2.5 bg-black/20 rounded-lg">
                              <span className="block text-gray-500 uppercase tracking-widest text-[9px]">Audit Pipeline</span>
                              <span className="text-emerald-400 font-semibold">Gemini 3.5 Active</span>
                            </div>
                          </div>
                        </div>

                        {/* Stored status fallback indicator if fully simulated */}
                        {(activeVideo.analyzedData as any).isSimulatedFallback && (
                          <div className="p-2 bg-purple-950/20 text-purple-400 border border-purple-500/10 rounded-lg text-[10px] font-mono leading-none text-center mt-2">
                             Note: Processed using localized offline pre-visualizer metrics context mapping
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* Tab: Objects */}
                    {activeAnalysisTab === 'objects' && (
                      <motion.div
                        key="tab-objects"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="grid grid-cols-1 md:grid-cols-2 gap-3"
                      >
                        {activeVideo.analyzedData.objects.map((obj) => (
                          <div 
                            key={obj.id}
                            className="p-4 rounded-xl bg-black/20 border border-white/5 hover:border-white/10 transition-colors flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="font-mono text-[9px] text-brand-primary bg-brand-primary/10 rounded px-1.5 py-0.5 uppercase leading-none font-bold">
                                   OBJECT ID: {obj.id}
                                </span>
                                <span className="font-mono text-[10px] font-bold text-emerald-400">
                                   ID Confidence: {obj.confidence}%
                                </span>
                              </div>
                              <h5 className="font-display font-bold text-white text-sm">{obj.name}</h5>
                              <p className="text-xs text-ui-text/80 leading-relaxed font-sans mt-1">{obj.description}</p>
                            </div>
                            
                            <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/[0.02] font-mono text-[10px]">
                              <span className="text-gray-500 uppercase font-extrabold tracking-widest text-[8px]">TIMESTAMP TRACK:</span>
                              <span className="text-gray-300 font-bold bg-white/5 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <Clock className="w-3 h-3 text-brand-accent" />
                                {obj.timestamp}
                              </span>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {/* Tab: Scenes */}
                    {activeAnalysisTab === 'scenes' && (
                      <motion.div
                        key="tab-scenes"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="flex flex-col gap-3.5"
                      >
                        {activeVideo.analyzedData.scenes.map((scene) => (
                          <div 
                            key={scene.id}
                            className="bg-black/25 border border-white/5 p-4 rounded-xl flex flex-col md:flex-row justify-between gap-4 hover:bg-black/35 hover:border-brand-primary/20 duration-200"
                          >
                            <div className="flex-1">
                              <span className="font-mono text-[9px] font-bold text-[#000] bg-brand-primary rounded px-2 py-0.5 uppercase leading-none inline-block mb-1.5">
                                 Segment Block 0{scene.sceneNumber}
                              </span>
                              <h5 className="font-display font-medium text-white text-base font-bold">{scene.title}</h5>
                              <p className="text-xs text-gray-300 leading-normal mt-1 mb-2 font-sans">{scene.description}</p>
                              
                              <div className="flex flex-wrap items-center gap-2.5 mt-2.5 text-[10px] font-mono font-semibold text-gray-400 border-t border-white/[0.02] pt-2.5">
                                <span>Camera Setup: <span className="text-brand-accent italic">{scene.cameraAngle || 'Dynamic Slider tracking'}</span></span>
                                <span>Style Preset: <span className="text-gray-300 font-bold">{scene.visualStyle}</span></span>
                              </div>
                            </div>

                            <div className="shrink-0 flex md:flex-col justify-between items-end gap-3 font-mono text-[11px]">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] text-gray-500 font-extrabold uppercase tracking-widest">Grading:</span>
                                {scene.keyColors.map((color, idx) => (
                                  <div 
                                    key={idx} 
                                    className="w-3.5 h-3.5 rounded-full border border-white/10" 
                                    style={{ backgroundColor: color }} 
                                    title={`Aura Segment Hex ${color}`}
                                  />
                                ))}
                              </div>
                              
                              <span className="bg-white/5 text-brand-primary px-2 py-1 rounded inline-flex items-center gap-1 leading-none text-[10px] font-bold">
                                 TIMELINE INDEX: {scene.timestamp}
                              </span>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {/* Tab: Actions */}
                    {activeAnalysisTab === 'actions' && (
                      <motion.div
                        key="tab-actions"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="flex flex-col gap-3 font-sans text-xs"
                      >
                        <div className="flex flex-col gap-3">
                          {activeVideo.analyzedData.actions.map((act) => (
                            <div 
                              key={act.id}
                              className="p-4 rounded-xl bg-black/15 border border-white/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 hover:bg-black/30 transition-colors"
                            >
                              <div className="flex items-start gap-3">
                                <span className="bg-brand-accent/10 border border-brand-accent/20 rounded-lg p-2.5 shrink-0 text-brand-accent flex items-center justify-center font-bold">
                                  {act.category.toUpperCase().slice(0, 3)}
                                </span>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h5 className="font-display font-semibold text-white text-sm">{act.name}</h5>
                                    <span className={`text-[8px] font-mono leading-none tracking-widest font-bold uppercase rounded px-1.5 py-0.5 ${
                                      act.intensity === 'high' 
                                        ? 'bg-red-950/40 text-red-400' 
                                        : act.intensity === 'medium' 
                                        ? 'bg-amber-950/40 text-amber-400' 
                                        : 'bg-emerald-950/40 text-emerald-400'
                                    }`}>
                                      {act.intensity} intensity
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-400 font-sans leading-relaxed mt-0.5 italic">"{act.description}"</p>
                                </div>
                              </div>

                              <div className="shrink-0 flex items-center justify-between sm:justify-end gap-3 font-mono text-[10px]">
                                <span className="text-gray-500 uppercase tracking-widest text-[8px] leading-none font-bold">EVENT MARKER:</span>
                                <span className="bg-white/5 font-bold text-gray-300 rounded px-1.5 py-0.5 flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-brand-primary" />
                                  {act.timestamp}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                  </AnimatePresence>
                </div>

              </div>
            ) : (
              /* Awaiting Audit Splash card layout matching exact screenshot mood */
              <div className="bg-[#100f1a]/40 backdrop-blur-md rounded-2xl p-8 border border-[var(--border-color)] text-center relative select-none">
                <div className="absolute inset-0 grid-bg-dots opacity-10 rounded-2xl pointer-events-none" />
                
                <div className="w-16 h-16 rounded-full bg-brand-accent/10 flex items-center justify-center text-brand-accent mx-auto mb-4 animate-[pulse_2.5s_infinite]">
                  <Activity className="w-8 h-8" />
                </div>

                <span className="px-3 py-1 bg-brand-primary/10 border border-brand-primary/25 rounded-full text-[11px] font-mono tracking-widest text-brand-primary uppercase inline-block mb-3 font-semibold">
                   AI-POWERED COMPUTER VISION
                </span>
                
                <h3 className="font-display font-medium text-white text-lg tracking-tight leading-snug">
                   Identify Objects, Scenes & Actions within this Video
                </h3>
                
                <p className="text-xs text-gray-400 font-sans max-w-sm mx-auto leading-relaxed mt-1.5 mb-4">
                   Run the semantic intelligence suite to segment timestamp cuts, list physical objects, map camera roll/pitch behaviors, and calibrate atmospheric lighting.
                </p>

                {/* Inline cue editor for the active video */}
                <div className="mb-6 max-w-sm mx-auto text-left bg-black/30 p-4 rounded-xl border border-white/5" onClick={(e) => e.stopPropagation()}>
                  <label className="text-[9px] font-mono text-gray-400 block mb-1 uppercase tracking-wider font-semibold">
                     Target Cues & Content Hints (Optional)
                  </label>
                  <input
                    type="text"
                    value={activeVideo.userDescription || ''}
                    onChange={(e) => {
                      const updatedDesc = e.target.value;
                      // Update activeVideo and videos list
                      setActiveVideo({ ...activeVideo, userDescription: updatedDesc });
                      setVideos(prev => prev.map(v => v.id === activeVideo.id ? { ...v, userDescription: updatedDesc } : v));
                    }}
                    placeholder="e.g. dog playing catch, cooking recipes, space stations, laptop workspace..."
                    className="w-full bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-gray-600 outline-none focus:border-brand-accent/40 focus:bg-black/80 transition-colors font-sans"
                  />
                  <p className="text-[9px] text-gray-500 mt-1.5 leading-relaxed">
                    Aura's semantic intelligence models will ground the object classifiers and breakdown based on these guidelines.
                  </p>
                </div>

                <button
                  onClick={() => handleTriggerAIAnalysis()}
                  disabled={isVideoAnalyzeLoading}
                  className="px-6 py-3 bg-brand-accent hover:bg-[#d5caaf] font-display font-bold text-xs text-black rounded-xl hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center gap-1.5 mx-auto shadow-lg shadow-brand-accent/20 border border-ui-border cursor-pointer select-element"
                >
                  {isVideoAnalyzeLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                      <span>INITIALIZING CV RECOGNIZERS...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>CHRONICLE & ANALYZE NOW</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* AI Grounded Chat Co-Pilot Workspace Overlay */}
            {activeVideo.analyzedData && (
              <div className="bg-[#100f1a]/40 backdrop-blur-md rounded-2xl border border-[var(--border-color)] overflow-hidden text-left flex flex-col h-[350px]">
                
                {/* Header status */}
                <div className="p-3.5 bg-black/40 border-b border-white/5 flex justify-between items-center select-none text-[10px] font-mono leading-none">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-brand-accent" />
                    <span className="font-bold text-gray-200">AURA VIDEO INTEL GROUNDED CO-PILOT</span>
                  </div>
                  <span className="text-emerald-400 font-extrabold uppercase">ONLINE CHAT MEMORY</span>
                </div>

                {/* Messages Panel list */}
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 font-sans text-xs">
                  {chatLog.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-500 italic">
                      <HelpCircle className="w-8 h-8 text-white/5 mb-1.5" />
                      <span>Ask things like "Which objects are visible in Scene 2?" or "Are there any camera pans?"</span>
                    </div>
                  ) : (
                    chatLog.map((log, index) => (
                      <div
                        key={index}
                        className={`flex gap-3 max-w-[85%] ${log.role === 'user' ? 'self-end flex-row-reverse' : 'self-start'}`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          log.role === 'user' ? 'bg-indigo-950/50 text-indigo-400' : 'bg-brand-accent/15 text-brand-accent'
                        }`}>
                          {log.role === 'user' ? 'DIR' : <Bot className="w-4 h-4" />}
                        </div>
                        <div className={`p-3 rounded-xl leading-normal text-xs leading-relaxed ${
                          log.role === 'user' 
                            ? 'bg-gradient-to-r from-brand-primary to-brand-accent text-[#000] font-medium' 
                            : 'bg-white/5 border border-white/5 text-gray-200'
                        }`}>
                          {log.content.split('\n').map((para, i) => (
                            <p key={i} className={i > 0 ? 'mt-2' : ''}>{para}</p>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                  {isChatLoading && (
                    <div className="self-start flex gap-3 max-w-[85%] text-xs font-mono text-gray-400 italic">
                      <div className="w-7 h-7 rounded-lg bg-brand-accent/15 text-brand-accent flex items-center justify-center shrink-0 animate-pulse">
                        <Bot className="w-4 h-4 animate-spin" />
                      </div>
                      <div className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center gap-2">
                        <span>Aura is drafting response...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Bottom text Input area */}
                <div className="p-3.5 bg-black/40 border-t border-white/5 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendChatQuery();
                    }}
                    placeholder="Ask co-pilot about detected objects, camera trajectories, foley overlays..."
                    className="flex-1 bg-black/40 text-ui-text placeholder-gray-600 px-3.5 py-2 rounded-xl text-xs outline-none border border-white/5 focus:border-brand-accent/40 focus:bg-black/60 transition-all font-sans"
                  />
                  <button
                    onClick={handleSendChatQuery}
                    disabled={isChatLoading || !chatInput.trim()}
                    className="p-2.5 bg-brand-accent text-[#000] hover:bg-[#d5caaf] font-extrabold rounded-xl text-xs transition-colors shrink-0 flex items-center justify-center select-none"
                    title="Ask Co-Pilot"
                  >
                    <Send className="w-3.5 h-3.5 text-black" />
                  </button>
                </div>

              </div>
            )}

          </div>
        ) : (
          /* Select Video Splash Card layout */
          <div className="bg-[#100f1a]/40 backdrop-blur-md rounded-2xl p-12 border border-[var(--border-color)] text-center select-none flex-1 flex flex-col justify-center min-h-[400px]">
            <Film className="w-12 h-12 text-[#fff]/10 mx-auto mb-4 animate-pulse" />
            <h3 className="font-display font-medium text-white text-lg tracking-tight">Select an Active Inspection Target</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed mt-2">
              Choose a video clip from your library on the left, or upload a new file/URL stream, to explore advanced video intelligence breakdowns.
            </p>
          </div>
        )}

      </div>

    </div>
  );
}
