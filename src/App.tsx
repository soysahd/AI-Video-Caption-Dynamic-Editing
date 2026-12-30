import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Scissors, Download } from 'lucide-react';
import {
  AspectRatioMode,
  BackendToolsStatus,
  CaptionData,
  CaptionStyleConfig,
  EditorMode,
  ExportOptionsConfig,
  HomeWorkflow,
  ModelOption,
  SidebarTab,
  StylePreset,
  TransitionType,
} from './types';

const DEFAULT_MODEL_OPTIONS: ModelOption[] = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
];

function formatModelLabel(modelId: string, options: ModelOption[]): string {
  const match = options.find((opt) => opt.id === modelId);
  if (match) return match.label;
  return modelId
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}
import { buildAutoStyleFromCaption, DEFAULT_STYLE_CONFIG } from './presets';
import { SAMPLE_CAPTION_DATA, SAMPLE_DURATION, SAMPLE_VIRAL_CLIP_DATA } from './utils/sampleData';
import { formatTimeDisplay } from './utils/export';
import { exportBurnedVideo } from './utils/exportBurnedVideo';
import { ExportModal } from './components/ExportModal';
import { Header } from './components/Header';
import { UploadScreen } from './components/UploadScreen';
import { VideoPreview } from './components/VideoPreview';
import { CustomizationSidebar } from './components/CustomizationSidebar';

export function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const demoRafRef = useRef<number | null>(null);
  const demoLastTickRef = useRef<number>(0);

  // Backend health & dynamic model state
  const [backendReachable, setBackendReachable] = useState(false);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);
  const [availableModels, setAvailableModels] = useState<ModelOption[]>(DEFAULT_MODEL_OPTIONS);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash-lite');
  const [activeModelLabel, setActiveModelLabel] = useState<string>('Gemini 3.5 Flash-Lite');
  const [toolsStatus, setToolsStatus] = useState<BackendToolsStatus>({
    ytDlp: false,
    ffmpeg: false,
    ffprobe: false,
  });

  // Media session state
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isObjectUrl, setIsObjectUrl] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingMessage, setAnalyzingMessage] = useState<string | undefined>(undefined);
  const [isExporting, setIsExporting] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportProgressPct, setExportProgressPct] = useState(0);
  const [exportProgressLabel, setExportProgressLabel] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [clipOffset, setClipOffset] = useState(0); // non-zero only if client-side previewing untrimmed long video

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Editor state
  const [aspectRatio, setAspectRatio] = useState<AspectRatioMode>('9:16');
  const [editorMode, setEditorMode] = useState<EditorMode>('auto');
  const [activeTab, setActiveTab] = useState<SidebarTab>('presets');
  const [captionData, setCaptionData] = useState<CaptionData | null>(null);
  const [styleConfig, setStyleConfig] = useState<CaptionStyleConfig>(DEFAULT_STYLE_CONFIG);
  const [previewTriggerKey, setPreviewTriggerKey] = useState(0);

  const hasSession = Boolean(videoUrl) || isDemoMode || isAnalyzing;

  // Check backend health on mount
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setBackendReachable(true);
        setApiKeyConfigured(Boolean(data.apiKeyConfigured));
        const options: ModelOption[] =
          Array.isArray(data.availableModels) && data.availableModels.length > 0
            ? data.availableModels
            : DEFAULT_MODEL_OPTIONS;
        setAvailableModels(options);
        if (typeof data.model === 'string' && data.model.trim()) {
          setSelectedModel(data.model);
          setActiveModelLabel(
            typeof data.modelDisplayName === 'string' && data.modelDisplayName.trim()
              ? data.modelDisplayName
              : formatModelLabel(data.model, options)
          );
        }
        if (data.tools) {
          setToolsStatus({
            ytDlp: Boolean(data.tools.ytDlp),
            ffmpeg: Boolean(data.tools.ffmpeg),
            ffprobe: Boolean(data.tools.ffprobe),
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setBackendReachable(false);
        setApiKeyConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Revoke object URL on cleanup
  useEffect(() => {
    return () => {
      if (videoUrl && isObjectUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl, isObjectUrl]);

  // High-frequency time sync for real <video> element
  useEffect(() => {
    if (isDemoMode || !videoRef.current) return;
    let rafId = 0;

    const tick = () => {
      if (videoRef.current) {
        const relativeTime = Math.max(0, videoRef.current.currentTime - clipOffset);
        setCurrentTime(relativeTime);
        if (clipOffset > 0 && duration > 0 && relativeTime >= duration) {
          videoRef.current.pause();
          setIsPlaying(false);
          return;
        }
        if (!videoRef.current.paused && !videoRef.current.ended) {
          rafId = requestAnimationFrame(tick);
        }
      }
    };

    const video = videoRef.current;
    const onPlay = () => {
      setIsPlaying(true);
      rafId = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setIsPlaying(false);
      cancelAnimationFrame(rafId);
    };
    const onEnded = () => {
      setIsPlaying(false);
      cancelAnimationFrame(rafId);
    };
    const onTimeUpdate = () => {
      if (video.paused) setCurrentTime(Math.max(0, video.currentTime - clipOffset));
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('timeupdate', onTimeUpdate);

    return () => {
      cancelAnimationFrame(rafId);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [isDemoMode, videoUrl, clipOffset, duration]);

  // Demo mode playback loop
  useEffect(() => {
    if (!isDemoMode || !isPlaying) {
      if (demoRafRef.current) cancelAnimationFrame(demoRafRef.current);
      return;
    }

    demoLastTickRef.current = performance.now();

    const loop = (now: number) => {
      const dt = ((now - demoLastTickRef.current) / 1000) * playbackRate;
      demoLastTickRef.current = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= duration) {
          return 0; // loop smoothly in demo mode
        }
        return next;
      });
      demoRafRef.current = requestAnimationFrame(loop);
    };

    demoRafRef.current = requestAnimationFrame(loop);
    return () => {
      if (demoRafRef.current) cancelAnimationFrame(demoRafRef.current);
    };
  }, [isDemoMode, isPlaying, playbackRate, duration]);

  // Keyboard shortcut: Space to play/pause when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hasSession || isAnalyzing) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Active segment lookup
  const activeSegment = useMemo(() => {
    if (!captionData) return null;
    return (
      captionData.segments.find(
        (seg) => currentTime >= seg.start && currentTime <= seg.end
      ) ?? null
    );
  }, [captionData, currentTime]);

  const handleTogglePlay = useCallback(() => {
    if (isDemoMode) {
      setIsPlaying((prev) => !prev);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isDemoMode]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  }, []);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(duration || time, time));
      setCurrentTime(clamped);
      if (!isDemoMode && videoRef.current) {
        videoRef.current.currentTime = clamped + clipOffset;
      }
    },
    [duration, isDemoMode, clipOffset]
  );

  const handlePlaybackRateChange = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, []);

  const handleModelChange = useCallback(
    (modelId: string) => {
      setSelectedModel(modelId);
      setActiveModelLabel(formatModelLabel(modelId, availableModels));
    },
    [availableModels]
  );

  const syncModelFromResponse = useCallback(
    (data: Partial<CaptionData>) => {
      if (data.model_used) {
        setActiveModelLabel(
          data.model_display_name || formatModelLabel(data.model_used, availableModels)
        );
      }
    },
    [availableModels]
  );

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    if (videoUrl && isObjectUrl) URL.revokeObjectURL(videoUrl);

    const objectUrl = URL.createObjectURL(file);
    setVideoUrl(objectUrl);
    setIsObjectUrl(true);
    setClipOffset(0);
    setFileName(file.name);
    setIsDemoMode(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setCaptionData(null);
    setIsAnalyzing(true);
    setAnalyzingMessage(undefined);
    setEditorMode('auto');

    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('model', selectedModel);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze video.');
      }

      syncModelFromResponse(data);
      setCaptionData(data);
      setStyleConfig(buildAutoStyleFromCaption(data));
      setActiveTab('presets');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error analyzing video.';
      setUploadError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleViralUrlSubmit = async (url: string) => {
    setUploadError(null);
    if (videoUrl && isObjectUrl) URL.revokeObjectURL(videoUrl);

    setVideoUrl(null);
    setIsObjectUrl(false);
    setClipOffset(0);
    setFileName(url);
    setIsDemoMode(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAspectRatio('9:16');
    setCaptionData(null);
    setIsAnalyzing(true);
    setAnalyzingMessage(
      'Downloading via yt-dlp, finding the best 60s viral hook with Gemini, and cropping to 9:16...'
    );
    setEditorMode('auto');

    try {
      const response = await fetch('/api/viral-clip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, model: selectedModel }),
      });

      const data = await response.json();
      if (data.tools) {
        setToolsStatus({
          ytDlp: Boolean(data.tools.ytDlp),
          ffmpeg: Boolean(data.tools.ffmpeg),
          ffprobe: Boolean(data.tools.ffprobe),
        });
      }
      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract viral clip from URL.');
      }

      syncModelFromResponse(data);
      setCaptionData(data);
      setStyleConfig(buildAutoStyleFromCaption(data));
      setActiveTab('presets');
      setAspectRatio('9:16');

      if (data.clip_url) {
        setVideoUrl(data.clip_url);
        setIsObjectUrl(false);
        setFileName(`${data.viral_clip?.viral_title || 'viral-reel'}.mp4`);
      } else {
        setIsDemoMode(true);
        const clipLen = data.viral_clip
          ? Math.max(1, data.viral_clip.clip_end - data.viral_clip.clip_start)
          : SAMPLE_DURATION;
        setDuration(clipLen);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error extracting viral reel.';
      setVideoUrl(null);
      setIsDemoMode(false);
      setUploadError(message);
    } finally {
      setIsAnalyzing(false);
      setAnalyzingMessage(undefined);
    }
  };

  const handleViralFileSelected = async (file: File) => {
    setUploadError(null);
    if (videoUrl && isObjectUrl) URL.revokeObjectURL(videoUrl);

    const objectUrl = URL.createObjectURL(file);
    setVideoUrl(objectUrl);
    setIsObjectUrl(true);
    setClipOffset(0);
    setFileName(file.name);
    setIsDemoMode(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setAspectRatio('9:16');
    setCaptionData(null);
    setIsAnalyzing(true);
    setAnalyzingMessage(
      'Analyzing full video to find the highest-impact 60s viral hook & cropping to 9:16...'
    );
    setEditorMode('auto');

    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('model', selectedModel);

      const response = await fetch('/api/viral-clip', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (data.tools) {
        setToolsStatus({
          ytDlp: Boolean(data.tools.ytDlp),
          ffmpeg: Boolean(data.tools.ffmpeg),
          ffprobe: Boolean(data.tools.ffprobe),
        });
      }
      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract viral clip.');
      }

      syncModelFromResponse(data);
      setCaptionData(data);
      setStyleConfig(buildAutoStyleFromCaption(data));
      setActiveTab('presets');
      setAspectRatio('9:16');

      if (data.clip_url) {
        URL.revokeObjectURL(objectUrl);
        setVideoUrl(data.clip_url);
        setIsObjectUrl(false);
        setClipOffset(0);
        setFileName(`${data.viral_clip?.viral_title || file.name}`);
      } else if (data.viral_clip) {
        // Fallback when FFmpeg isn't installed: preview the exact clip window client-side
        const start = Math.max(0, data.viral_clip.clip_start);
        const end = Math.max(start + 1, data.viral_clip.clip_end);
        setClipOffset(start);
        setDuration(end - start);
        if (videoRef.current) {
          videoRef.current.currentTime = start;
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error extracting viral reel.';
      setUploadError(message);
    } finally {
      setIsAnalyzing(false);
      setAnalyzingMessage(undefined);
    }
  };

  const handleTryDemo = (workflow: HomeWorkflow = 'manual') => {
    setUploadError(null);
    if (videoUrl && isObjectUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoUrl(null);
    setIsObjectUrl(false);
    setClipOffset(0);

    const source = workflow === 'viral' ? SAMPLE_VIRAL_CLIP_DATA : SAMPLE_CAPTION_DATA;
    const clone: CaptionData = JSON.parse(JSON.stringify(source));
    setIsDemoMode(true);
    setFileName(workflow === 'viral' ? 'viral-reel-60s-demo.mp4' : 'demo-reel-9x16.mp4');
    setDuration(SAMPLE_DURATION);
    setCurrentTime(0.45);
    setAspectRatio('9:16');
    setCaptionData(clone);
    setStyleConfig(buildAutoStyleFromCaption(clone));
    setEditorMode('auto');
    setIsPlaying(true);
  };

  const handleNewVideo = () => {
    if (videoUrl && isObjectUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setIsObjectUrl(false);
    setClipOffset(0);
    setFileName(null);
    setIsDemoMode(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCaptionData(null);
    setIsAnalyzing(false);
    setAnalyzingMessage(undefined);
    setUploadError(null);
  };

  const handleStyleChange = (patch: Partial<CaptionStyleConfig>) => {
    setEditorMode('custom');
    setStyleConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (preset: StylePreset) => {
    setEditorMode('custom');
    setStyleConfig((prev) => ({
      ...prev,
      ...preset.styles,
      presetId: preset.id,
    }));
    setPreviewTriggerKey((k) => k + 1);
  };

  const handleResetAutoStyle = () => {
    if (!captionData) return;
    setStyleConfig(buildAutoStyleFromCaption(captionData));
    setPreviewTriggerKey((k) => k + 1);
  };

  // Transcript editor mutations
  const handleUpdateWordText = (segId: number, wordIdx: number, newText: string) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id !== segId
            ? seg
            : {
                ...seg,
                words: seg.words.map((w, i) => (i === wordIdx ? { ...w, word: newText } : w)),
              }
        ),
      };
    });
  };

  const handleToggleWordHighlight = (segId: number, wordIdx: number) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id !== segId
            ? seg
            : {
                ...seg,
                words: seg.words.map((w, i) =>
                  i === wordIdx
                    ? {
                        ...w,
                        highlight: !w.highlight,
                        color: !w.highlight ? styleConfig.highlightColor : '#FFFFFF',
                      }
                    : w
                ),
              }
        ),
      };
    });
  };

  const handleUpdateWordColor = (segId: number, wordIdx: number, color: string) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id !== segId
            ? seg
            : {
                ...seg,
                words: seg.words.map((w, i) =>
                  i === wordIdx ? { ...w, color, highlight: color.toUpperCase() !== '#FFFFFF' } : w
                ),
              }
        ),
      };
    });
  };

  const handleNudgeSegmentTime = (segId: number, delta: number) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) => {
          if (seg.id !== segId) return seg;
          const shift = Math.max(-seg.start, delta);
          return {
            ...seg,
            start: Number((seg.start + shift).toFixed(2)),
            end: Number((seg.end + shift).toFixed(2)),
            words: seg.words.map((w) => ({
              ...w,
              start: Number((w.start + shift).toFixed(2)),
              end: Number((w.end + shift).toFixed(2)),
            })),
          };
        }),
      };
    });
  };

  const handleSplitSegment = (segId: number, wordIdx: number) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      const idx = prev.segments.findIndex((s) => s.id === segId);
      if (idx === -1) return prev;
      const target = prev.segments[idx];
      if (wordIdx <= 0 || wordIdx >= target.words.length) return prev;

      const firstWords = target.words.slice(0, wordIdx);
      const secondWords = target.words.slice(wordIdx);
      const maxId = prev.segments.reduce((m, s) => Math.max(m, s.id), 0);

      const firstSeg = {
        ...target,
        end: firstWords[firstWords.length - 1].end,
        words: firstWords,
      };
      const secondSeg = {
        ...target,
        id: maxId + 1,
        start: secondWords[0].start,
        end: secondWords[secondWords.length - 1].end,
        words: secondWords,
      };

      const updated = [...prev.segments];
      updated.splice(idx, 1, firstSeg, secondSeg);
      return { ...prev, segments: updated };
    });
  };

  const handleMergeWithNext = (segId: number) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      const idx = prev.segments.findIndex((s) => s.id === segId);
      if (idx === -1 || idx >= prev.segments.length - 1) return prev;

      const first = prev.segments[idx];
      const second = prev.segments[idx + 1];
      const merged = {
        ...first,
        end: second.end,
        words: [...first.words, ...second.words],
      };

      const updated = [...prev.segments];
      updated.splice(idx, 2, merged);
      return { ...prev, segments: updated };
    });
  };

  const handleUpdateSegmentTransition = (segId: number, transition: TransitionType) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id === segId ? { ...seg, transition_in: transition } : seg
        ),
      };
    });
    setPreviewTriggerKey((k) => k + 1);
  };

  const handleToggleStepCard = (segId: number) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id === segId ? { ...seg, is_step_card: !seg.is_step_card } : seg
        ),
      };
    });
    setPreviewTriggerKey((k) => k + 1);
  };

  const handleUpdateSegmentIcon = (segId: number, iconKeyword: string) => {
    setCaptionData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id === segId
            ? { ...seg, icon_keyword: iconKeyword || undefined }
            : seg
        ),
      };
    });
    setPreviewTriggerKey((k) => k + 1);
  };

  const handleOpenExportModal = useCallback(() => {
    if (!captionData || isExporting) return;
    setExportModalOpen(true);
  }, [captionData, isExporting]);

  const handleConfirmExport = useCallback(
    async (options: ExportOptionsConfig) => {
      if (!captionData || isExporting) return;
      setIsExporting(true);
      setExportProgressPct(0);
      setExportProgressLabel('Rendering frames 0%...');
      setUploadError(null);
      try {
        await exportBurnedVideo({
          videoEl: videoRef.current,
          isDemoMode,
          duration: duration || 10,
          clipOffset,
          aspectRatio,
          captionData,
          styleConfig,
          exportOptions: options,
          fileName: fileName || 'captionflow-reel',
          onProgress: (pct, label) => {
            setExportProgressPct(pct);
            setExportProgressLabel(label);
          },
        });
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'Failed to export burned-in video.'
        );
      } finally {
        setTimeout(() => {
          setIsExporting(false);
          setExportProgressLabel(null);
          setExportProgressPct(0);
          setExportModalOpen(false);
        }, 900);
      }
    },
    [captionData, isExporting, isDemoMode, duration, clipOffset, aspectRatio, styleConfig, fileName]
  );

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#0a0a0f] text-zinc-100 overflow-hidden">
      <Header
        hasSession={hasSession}
        fileName={fileName}
        captionData={captionData}
        editorMode={editorMode}
        onEditorModeChange={setEditorMode}
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
        onNewVideo={handleNewVideo}
        onResetAutoStyle={handleResetAutoStyle}
        selectedModel={selectedModel}
        availableModels={availableModels}
        onModelChange={handleModelChange}
        activeModelLabel={activeModelLabel}
        onExportBurnedMp4={handleOpenExportModal}
        isExporting={isExporting}
        exportProgressLabel={exportProgressLabel}
      />

      {!hasSession ? (
        <UploadScreen
          onFileSelected={handleFileSelected}
          onViralUrlSubmit={handleViralUrlSubmit}
          onViralFileSelected={handleViralFileSelected}
          onTryDemo={handleTryDemo}
          apiKeyConfigured={apiKeyConfigured}
          backendReachable={backendReachable}
          toolsStatus={toolsStatus}
          activeModelLabel={activeModelLabel}
          error={uploadError}
        />
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
            {captionData?.viral_clip && (
              <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-[#00FF85]/[0.07] border border-[#00FF85]/30 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#00FF85]/15 border border-[#00FF85]/35 flex items-center justify-center shrink-0 mt-0.5">
                    <Scissors className="w-3.5 h-3.5 text-[#00FF85]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {captionData.viral_clip.viral_title}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-[#00FF85] border border-[#00FF85]/25">
                        {formatTimeDisplay(captionData.viral_clip.clip_start)} –{' '}
                        {formatTimeDisplay(captionData.viral_clip.clip_end)}
                      </span>
                      {captionData.trimmed_by_ffmpeg === false && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Client-side preview (install FFmpeg to export MP4)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-300 truncate">
                      Hook: {captionData.viral_clip.hook_reason}
                    </p>
                  </div>
                </div>
                {captionData.clip_url && (
                  <button
                    type="button"
                    onClick={handleOpenExportModal}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00FF85] hover:bg-[#00e678] disabled:opacity-60 text-zinc-950 text-[11px] font-bold transition-colors shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isExporting && exportProgressLabel ? exportProgressLabel : 'Export Rendered MP4'}
                  </button>
                )}
              </div>
            )}

            {uploadError && (
              <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-center justify-between gap-2">
                <span>{uploadError}</span>
                <button
                  onClick={() => setUploadError(null)}
                  className="text-red-300 hover:text-white font-semibold shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            <VideoPreview
              videoUrl={videoUrl}
              videoRef={videoRef}
              isDemoMode={isDemoMode}
              isPlaying={isPlaying}
              isMuted={isMuted}
              currentTime={currentTime}
              duration={duration}
              playbackRate={playbackRate}
              isAnalyzing={isAnalyzing}
              analyzingMessage={analyzingMessage}
              captionData={captionData}
              activeSegment={activeSegment}
              styleConfig={styleConfig}
              aspectRatio={aspectRatio}
              previewTriggerKey={previewTriggerKey}
              onTogglePlay={handleTogglePlay}
              onToggleMute={handleToggleMute}
              onSeek={handleSeek}
              onPlaybackRateChange={handlePlaybackRateChange}
              onToggleSafeZones={() =>
                setStyleConfig((prev) => ({ ...prev, showSafeZones: !prev.showSafeZones }))
              }
              onLoadedMetadata={(dur, width, height) => {
                if (clipOffset === 0) {
                  setDuration(dur);
                } else if (videoRef.current) {
                  videoRef.current.currentTime = clipOffset;
                }
                if (width && height && !captionData?.viral_clip) {
                  setAspectRatio(width > height ? '16:9' : '9:16');
                }
              }}
            />
          </div>

          <CustomizationSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            styleConfig={styleConfig}
            onStyleChange={handleStyleChange}
            onApplyPreset={handleApplyPreset}
            onResetAutoStyle={handleResetAutoStyle}
            onTriggerAnimationPreview={() => setPreviewTriggerKey((k) => k + 1)}
            captionData={captionData}
            activeSegmentId={activeSegment?.id ?? null}
            onSeek={handleSeek}
            onUpdateWordText={handleUpdateWordText}
            onToggleWordHighlight={handleToggleWordHighlight}
            onUpdateWordColor={handleUpdateWordColor}
            onNudgeSegmentTime={handleNudgeSegmentTime}
            onSplitSegment={handleSplitSegment}
            onMergeWithNext={handleMergeWithNext}
            onUpdateSegmentTransition={handleUpdateSegmentTransition}
            onToggleStepCard={handleToggleStepCard}
            onUpdateSegmentIcon={handleUpdateSegmentIcon}
          />
        </main>
      )}

      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        onConfirmExport={handleConfirmExport}
        isExporting={isExporting}
        exportProgressPct={exportProgressPct}
        exportProgressLabel={exportProgressLabel}
      />
    </div>
  );
}

export default App;
