import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UploadCloud,
  Sparkles,
  Zap,
  Palette,
  Play,
  AlertCircle,
  CheckCircle2,
  Film,
  Link2,
  Scissors,
  ArrowRight,
  Terminal,
} from 'lucide-react';
import { BackendToolsStatus, HomeWorkflow } from '../types';

interface UploadScreenProps {
  onFileSelected: (file: File) => void;
  onViralUrlSubmit: (url: string) => void;
  onViralFileSelected: (file: File) => void;
  onTryDemo: (workflow: HomeWorkflow) => void;
  apiKeyConfigured: boolean | null;
  backendReachable: boolean;
  toolsStatus: BackendToolsStatus;
  activeModelLabel: string;
  error: string | null;
}

const ACCEPTED_EXTENSIONS = ['.mp4', '.mov', '.webm'];

export const UploadScreen: React.FC<UploadScreenProps> = ({
  onFileSelected,
  onViralUrlSubmit,
  onViralFileSelected,
  onTryDemo,
  apiKeyConfigured,
  backendReachable,
  toolsStatus,
  activeModelLabel,
  error,
}) => {
  const manualInputRef = useRef<HTMLInputElement>(null);
  const viralInputRef = useRef<HTMLInputElement>(null);
  const [workflow, setWorkflow] = useState<HomeWorkflow>('manual');
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState('');

  const validateFile = (file: File): boolean => {
    setLocalError(null);
    const lowerName = file.name.toLowerCase();
    const validExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const validMime = ['video/mp4', 'video/quicktime', 'video/webm'].includes(file.type);
    if (!validExt && !validMime) {
      setLocalError('Unsupported format. Please upload an .mp4, .mov, or .webm video.');
      return false;
    }
    return true;
  };

  const handleManualDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && validateFile(file)) onFileSelected(file);
  };

  const handleViralDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && validateFile(file)) onViralFileSelected(file);
  };

  const handleUrlFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmed = videoUrl.trim();
    if (!trimmed) {
      setLocalError('Please paste a YouTube or supported video URL.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      setLocalError('Please enter a valid http:// or https:// video URL.');
      return;
    }
    onViralUrlSubmit(trimmed);
  };

  const displayError = localError || error;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-10 relative overflow-y-auto">
      {/* Subtle radial glow backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className={`absolute -top-32 left-1/2 -translate-x-1/2 w-[760px] h-[440px] rounded-full blur-[125px] transition-colors duration-500 ${
            workflow === 'viral' ? 'bg-[#00FF85]/8' : 'bg-[#FFE600]/8'
          }`}
        />
        <div className="absolute bottom-0 right-1/4 w-[420px] h-[320px] rounded-full bg-violet-500/6 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-2xl relative z-10"
      >
        {/* Hero heading */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/6 border border-white/10 text-xs font-medium text-zinc-300 mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#FFE600]" />
            v2.0 Dual-Mode &bull; {activeModelLabel}
          </div>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08] mb-3">
            {workflow === 'manual' ? (
              <>
                Viral Captions in{' '}
                <span className="text-[#FFE600] drop-shadow-[0_0_24px_rgba(255,230,0,0.3)]">
                  One Click.
                </span>
              </>
            ) : (
              <>
                Any Video to{' '}
                <span className="text-[#00FF85] drop-shadow-[0_0_24px_rgba(0,255,133,0.3)]">
                  60s Viral Reel.
                </span>
              </>
            )}
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 max-w-lg mx-auto">
            {workflow === 'manual'
              ? 'Upload your video directly. AI transcribes every word with exact timestamps, highlights key phrases, and styles animated captions automatically.'
              : 'Paste a YouTube link or upload a long-form video. Gemini finds the highest-impact 60-second hook, crops it to 9:16 vertical, and adds karaoke captions.'}
          </p>
        </div>

        {/* Dual Workflow Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#12121c] border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => {
              setWorkflow('manual');
              setLocalError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              workflow === 'manual'
                ? 'bg-[#FFE600] text-zinc-950 shadow-md shadow-yellow-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>Manual Captioning</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkflow('viral');
              setLocalError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              workflow === 'viral'
                ? 'bg-[#00FF85] text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>URL / Long &rarr; 60s Reel</span>
          </button>
        </div>

        {/* Workflow Card */}
        <AnimatePresence mode="wait">
          {workflow === 'manual' ? (
            <motion.div
              key="manual-card"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleManualDrop}
                onClick={() => manualInputRef.current?.click()}
                className={`group relative rounded-2xl border-2 border-dashed p-10 sm:p-11 text-center cursor-pointer transition-all duration-200 bg-[#12121c]/80 backdrop-blur-sm ${
                  isDragging
                    ? 'border-[#FFE600] bg-[#FFE600]/8 scale-[1.01]'
                    : 'border-white/15 hover:border-[#FFE600]/60 hover:bg-[#161624]/90'
                }`}
              >
                <input
                  ref={manualInputRef}
                  type="file"
                  accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && validateFile(file)) onFileSelected(file);
                  }}
                />

                <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFE600]/20 to-amber-500/10 border border-[#FFE600]/30 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-7 h-7 text-[#FFE600]" />
                </div>

                <p className="text-base font-semibold text-white mb-1">
                  Drop your video here, or{' '}
                  <span className="text-[#FFE600] underline underline-offset-4">browse</span>
                </p>
                <p className="text-xs text-zinc-400 mb-5">
                  Supports MP4, MOV, and WEBM &bull; Optimized for 9:16 Reels, Shorts &amp; TikTok
                </p>

                <div className="inline-flex items-center gap-2 text-[11px] font-medium text-zinc-500">
                  <Film className="w-3.5 h-3.5" />
                  Large files (&gt;20 MB) uploaded securely via Gemini File API
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="viral-card"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-white/12 bg-[#12121c]/85 backdrop-blur-sm p-6 space-y-5"
            >
              {/* YouTube / Video URL Form */}
              <form onSubmit={handleUrlFormSubmit} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#00FF85]" />
                    Paste YouTube or Video URL
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        toolsStatus.ytDlp
                          ? 'bg-[#00FF85]/12 text-[#00FF85] border-[#00FF85]/30'
                          : 'bg-amber-500/12 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      yt-dlp {toolsStatus.ytDlp ? 'ready' : 'missing'}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        toolsStatus.ffmpeg
                          ? 'bg-[#00FF85]/12 text-[#00FF85] border-[#00FF85]/30'
                          : 'bg-amber-500/12 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      ffmpeg {toolsStatus.ffmpeg ? 'ready' : 'missing'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="flex-1 rounded-xl bg-[#0a0a10] border border-white/15 focus:border-[#00FF85] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00FF85] hover:bg-[#00e678] text-zinc-950 text-xs font-bold transition-colors shrink-0 shadow-md shadow-emerald-500/20"
                  >
                    Extract 60s Reel
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {backendReachable && (!toolsStatus.ytDlp || !toolsStatus.ffmpeg) && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-500/8 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-200/90">
                    <Terminal className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      For URL downloads &amp; server-side 9:16 cropping, install tools:{' '}
                      <code className="px-1 py-0.5 rounded bg-black/40 text-amber-100">
                        winget install yt-dlp.yt-dlp Gyan.FFmpeg
                      </code>
                    </span>
                  </div>
                )}
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3 text-[11px] text-zinc-500 uppercase tracking-wider">
                <div className="h-px flex-1 bg-white/10" />
                <span>or upload a long-form video</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* Long-form video dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleViralDrop}
                onClick={() => viralInputRef.current?.click()}
                className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#00FF85] bg-[#00FF85]/8'
                    : 'border-white/12 hover:border-[#00FF85]/60 hover:bg-white/[0.03]'
                }`}
              >
                <input
                  ref={viralInputRef}
                  type="file"
                  accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && validateFile(file)) onViralFileSelected(file);
                  }}
                />
                <div className="flex items-center justify-center gap-2 text-sm font-semibold text-white mb-1">
                  <Scissors className="w-4 h-4 text-[#00FF85]" />
                  Upload Long Video (MP4 / MOV / WEBM)
                </div>
                <p className="text-[11px] text-zinc-400">
                  Gemini picks the best 60s viral hook and reframes it to 9:16 vertical automatically
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Banner */}
        {displayError && (
          <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p>{displayError}</p>
          </div>
        )}

        {/* Demo & Backend Status */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            {backendReachable ? (
              apiKeyConfigured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#00FF85]" />
                  <span>Gemini backend connected &amp; ready</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>
                    Set <code className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">GEMINI_API_KEY</code> in{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">.env</code>
                  </span>
                </>
              )
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-zinc-500" />
                <span>
                  Backend offline — run <code className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">npm run dev</code>
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTryDemo(workflow);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-white border border-white/12 transition-colors"
          >
            <Play
              className={`w-3.5 h-3.5 ${
                workflow === 'viral' ? 'text-[#00FF85] fill-[#00FF85]' : 'text-[#FFE600] fill-[#FFE600]'
              }`}
            />
            {workflow === 'viral' ? 'Try Viral Reel Demo' : 'Try Interactive Demo'}
          </button>
        </div>

        {/* Feature highlights */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              icon: Zap,
              title: 'Auto-Mode Default',
              desc: 'Mood-matched fonts, karaoke highlights & transitions applied instantly.',
            },
            {
              icon: Scissors,
              title: '60s Hook Extractor',
              desc: 'Finds the peak viral moment, crops 16:9 to 9:16 & syncs captions.',
            },
            {
              icon: Palette,
              title: 'Live Custom Editor',
              desc: 'Tweak presets, colors, strokes, animations & word text in real time.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-xl p-4 bg-white/[0.03] border border-white/8"
            >
              <Icon className="w-4 h-4 text-[#FFE600] mb-2" />
              <h3 className="text-xs font-semibold text-white mb-1">{title}</h3>
              <p className="text-[11px] text-zinc-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};
