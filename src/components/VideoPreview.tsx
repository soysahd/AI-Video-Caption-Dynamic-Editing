import React from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Loader2,
  Sparkles,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  ShieldCheck,
} from 'lucide-react';
import { AspectRatioMode, CaptionData, CaptionSegment, CaptionStyleConfig } from '../types';
import { CaptionOverlay } from './CaptionOverlay';
import { formatTimeDisplay } from '../utils/export';

interface VideoPreviewProps {
  videoUrl: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isDemoMode: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isAnalyzing: boolean;
  analyzingMessage?: string;
  captionData: CaptionData | null;
  activeSegment: CaptionSegment | null;
  styleConfig: CaptionStyleConfig;
  aspectRatio: AspectRatioMode;
  previewTriggerKey: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (time: number) => void;
  onPlaybackRateChange: (rate: number) => void;
  onToggleSafeZones: () => void;
  onLoadedMetadata: (duration: number, width: number, height: number) => void;
}

const RATES = [0.5, 1, 1.25, 1.5];

export const VideoPreview: React.FC<VideoPreviewProps> = ({
  videoUrl,
  videoRef,
  isDemoMode,
  isPlaying,
  isMuted,
  currentTime,
  duration,
  playbackRate,
  isAnalyzing,
  analyzingMessage,
  captionData,
  activeSegment,
  styleConfig,
  aspectRatio,
  previewTriggerKey,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onPlaybackRateChange,
  onToggleSafeZones,
  onLoadedMetadata,
}) => {
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 min-w-0 min-h-0 overflow-hidden bg-[#09090e]">
      {/* Video Frame Container */}
      <div className="flex-1 flex items-center justify-center w-full min-h-0">
        <div
          className={`relative rounded-2xl overflow-hidden bg-black shadow-[0_24px_80px_rgba(0,0,0,0.75)] ring-1 ring-white/12 transition-all duration-300 ${
            aspectRatio === '9:16'
              ? 'h-full max-h-[68vh] aspect-[9/16]'
              : 'w-full max-w-3xl aspect-[16/9]'
          }`}
        >
          {/* Media Layer */}
          {videoUrl && !isDemoMode ? (
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              muted={isMuted}
              onClick={onTogglePlay}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                onLoadedMetadata(v.duration || 0, v.videoWidth, v.videoHeight);
              }}
              className="w-full h-full object-cover cursor-pointer"
            />
          ) : (
            /* Animated Studio Backdrop for Demo Mode */
            <div
              onClick={onTogglePlay}
              className="w-full h-full relative cursor-pointer overflow-hidden"
              style={{
                background:
                  'radial-gradient(circle at 30% 20%, #2b1f4e 0%, #11111c 50%, #09090f 100%)',
              }}
            >
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              {/* Pulsing ambient orb */}
              <div
                className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full blur-[70px] transition-all duration-500"
                style={{
                  backgroundColor: captionData?.default_highlight_color || '#FFE600',
                  opacity: isPlaying ? 0.28 : 0.14,
                  transform: `translate(-50%, -50%) scale(${isPlaying ? 1.15 : 0.95})`,
                }}
              />
              {/* Subtle demo waveform */}
              <div className="absolute top-[22%] inset-x-0 flex flex-col items-center gap-3 px-6 text-center">
                <span className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-[10px] font-semibold uppercase tracking-widest text-zinc-200">
                  Interactive Demo Canvas
                </span>
                <div className="flex items-end justify-center gap-1 h-10 mt-1">
                  {Array.from({ length: 18 }).map((_, i) => {
                    const height = isPlaying
                      ? 20 + Math.abs(Math.sin(currentTime * 6 + i * 0.7)) * 80
                      : 20 + Math.abs(Math.sin(i * 0.7)) * 35;
                    return (
                      <div
                        key={i}
                        className="w-1.5 rounded-full transition-all duration-100"
                        style={{
                          height: `${height}%`,
                          backgroundColor:
                            i % 3 === 0 ? styleConfig.highlightColor : 'rgba(255,255,255,0.35)',
                        }}
                      />
                    );
                  })}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Press Play to preview live animated captions
                </p>
              </div>
            </div>
          )}

          {/* Subtle bottom vignette for caption legibility */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

          {/* Optional 9:16 Mobile Safe Zone Guide */}
          {styleConfig.showSafeZones && aspectRatio === '9:16' && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {/* Dashed safe area box */}
              <div className="absolute inset-x-[10%] top-[10%] bottom-[20%] border border-dashed border-cyan-400/40 rounded-lg">
                <span className="absolute -top-5 left-0 text-[9px] font-semibold uppercase tracking-wider text-cyan-300/80 bg-black/50 px-1.5 py-0.5 rounded">
                  9:16 Safe Zone
                </span>
              </div>
              {/* Simulated Reels/TikTok right rail */}
              <div className="absolute right-2.5 bottom-24 flex flex-col items-center gap-3.5 opacity-30">
                <Heart className="w-5 h-5 text-white" />
                <MessageCircle className="w-5 h-5 text-white" />
                <Bookmark className="w-5 h-5 text-white" />
                <Share2 className="w-5 h-5 text-white" />
              </div>
            </div>
          )}

          {/* Caption Overlay Layer */}
          <CaptionOverlay
            segment={activeSegment}
            currentTime={currentTime}
            styleConfig={styleConfig}
            aspectRatio={aspectRatio}
            previewTriggerKey={previewTriggerKey}
          />

          {/* Analyzing Overlay */}
          {isAnalyzing && (
            <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="relative mb-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FFE600]/15 border border-[#FFE600]/40 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-[#FFE600] animate-spin" />
                </div>
                <Sparkles className="w-4 h-4 text-[#00FF85] absolute -top-1.5 -right-1.5 animate-pulse" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">
                {analyzingMessage ? 'Extracting 60s Viral Reel' : 'Analyzing Video with Gemini AI'}
              </h3>
              <p className="text-xs text-zinc-400 max-w-[240px]">
                {analyzingMessage ||
                  'Uploading via File API, transcribing word-level timestamps & styling highlights...'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Player Controls Bar */}
      <div className="w-full max-w-2xl mt-4 rounded-2xl bg-[#12121c] border border-white/10 p-3 shadow-xl">
        {/* Scrubber with segment markers */}
        <div
          className="relative h-5 flex items-center cursor-pointer group mb-2"
          onClick={(e) => {
            if (duration <= 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            onSeek(pct * duration);
          }}
        >
          {/* Track */}
          <div className="w-full h-1.5 rounded-full bg-white/12 overflow-hidden relative">
            {/* Segment indicators */}
            {captionData?.segments.map((seg) => {
              const left = duration > 0 ? (seg.start / duration) * 100 : 0;
              const width = duration > 0 ? ((seg.end - seg.start) / duration) * 100 : 0;
              return (
                <div
                  key={seg.id}
                  className="absolute top-0 bottom-0 bg-white/25"
                  style={{ left: `${left}%`, width: `${Math.max(0.8, width)}%` }}
                />
              );
            })}
            {/* Progress fill */}
            <div
              className="absolute inset-y-0 left-0 bg-[#FFE600] rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {/* Playhead thumb */}
          <div
            className="absolute w-3.5 h-3.5 rounded-full bg-[#FFE600] border-2 border-[#0a0a0f] shadow-md -translate-x-1/2 group-hover:scale-115 transition-transform"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Transport buttons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePlay}
              disabled={isAnalyzing}
              className="w-8 h-8 rounded-lg bg-[#FFE600] hover:bg-[#f5dc00] text-zinc-950 flex items-center justify-center disabled:opacity-40 transition-colors"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-zinc-950" />
              ) : (
                <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
              )}
            </button>

            <button
              onClick={() => onSeek(0)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center transition-colors"
              title="Restart"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {!isDemoMode && (
              <button
                onClick={onToggleMute}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center transition-colors"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            <div className="ml-1 text-xs font-mono text-zinc-300 tabular-nums">
              {formatTimeDisplay(currentTime)}
              <span className="text-zinc-500"> / {formatTimeDisplay(duration)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {aspectRatio === '9:16' && (
              <button
                onClick={onToggleSafeZones}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                  styleConfig.showSafeZones
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                }`}
                title="Toggle 9:16 Safe Zone Guides"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Safe Zone
              </button>
            )}

            <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-0.5">
              {RATES.map((rate) => (
                <button
                  key={rate}
                  onClick={() => onPlaybackRateChange(rate)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                    playbackRate === rate
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
