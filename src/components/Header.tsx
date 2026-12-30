import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  SlidersHorizontal,
  Download,
  FileText,
  FileJson,
  Upload,
  Smartphone,
  Monitor,
  Wand2,
  Film,
  Cpu,
} from 'lucide-react';
import { AspectRatioMode, CaptionData, EditorMode, ModelOption } from '../types';
import { downloadTextFile, generateSrt } from '../utils/export';

interface HeaderProps {
  hasSession: boolean;
  fileName: string | null;
  captionData: CaptionData | null;
  editorMode: EditorMode;
  onEditorModeChange: (mode: EditorMode) => void;
  aspectRatio: AspectRatioMode;
  onAspectRatioChange: (ratio: AspectRatioMode) => void;
  onNewVideo: () => void;
  onResetAutoStyle: () => void;
  selectedModel: string;
  availableModels: ModelOption[];
  onModelChange: (modelId: string) => void;
  activeModelLabel: string;
  onExportBurnedMp4: () => void;
  isExporting: boolean;
  exportProgressLabel: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  hasSession,
  fileName,
  captionData,
  editorMode,
  onEditorModeChange,
  aspectRatio,
  onAspectRatioChange,
  onNewVideo,
  onResetAutoStyle,
  selectedModel,
  availableModels,
  onModelChange,
  activeModelLabel,
  onExportBurnedMp4,
  isExporting,
  exportProgressLabel,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const baseName = fileName ? fileName.replace(/\.[^/.]+$/, '') : 'captions';

  const handleExportSrt = () => {
    if (!captionData) return;
    downloadTextFile(`${baseName}.srt`, generateSrt(captionData), 'text/plain;charset=utf-8');
    setExportOpen(false);
  };

  const handleExportJson = () => {
    if (!captionData) return;
    downloadTextFile(
      `${baseName}.captions.json`,
      JSON.stringify(captionData, null, 2),
      'application/json'
    );
    setExportOpen(false);
  };

  return (
    <header className="h-14 shrink-0 border-b border-white/10 bg-[#0e0e16]/90 backdrop-blur-md px-4 flex items-center justify-between gap-3 z-30">
      {/* Brand */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FFE600] to-amber-500 flex items-center justify-center shadow-lg shadow-yellow-500/20 shrink-0">
          <Sparkles className="w-4 h-4 text-zinc-950" strokeWidth={2.5} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
              CaptionFlow <span className="text-[#FFE600]">AI</span>
            </h1>
            {captionData?.video_mood && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/8 text-zinc-300 border border-white/10">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: captionData.default_highlight_color || '#FFE600' }}
                />
                {captionData.video_mood}
              </span>
            )}
          </div>
          {fileName && (
            <p className="text-[11px] text-zinc-400 truncate max-w-[180px] sm:max-w-[260px]">
              {fileName}
            </p>
          )}
        </div>
      </div>

      {/* Center controls when session active */}
      {hasSession && (
        <div className="hidden md:flex items-center gap-2">
          {/* Auto / Custom Mode Toggle */}
          <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10">
            <button
              onClick={() => {
                onEditorModeChange('auto');
                onResetAutoStyle();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                editorMode === 'auto'
                  ? 'bg-[#FFE600] text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              Auto-Mode
            </button>
            <button
              onClick={() => onEditorModeChange('custom')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                editorMode === 'custom'
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Custom-Mode
            </button>
          </div>

          {/* Aspect Ratio Switcher */}
          <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10">
            <button
              onClick={() => onAspectRatioChange('9:16')}
              title="Vertical 9:16 (Reels / Shorts / TikTok)"
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                aspectRatio === '9:16'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              9:16
            </button>
            <button
              onClick={() => onAspectRatioChange('16:9')}
              title="Landscape 16:9 (YouTube)"
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                aspectRatio === '16:9'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              16:9
            </button>
          </div>
        </div>
      )}

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Gemini Model Selector */}
        <label
          title={
            captionData?.model_fell_back && captionData.requested_model
              ? `Requested ${captionData.requested_model}, automatically fell back to ${activeModelLabel}`
              : `Active Gemini model: ${activeModelLabel}`
          }
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/8 border transition-colors ${
            captionData?.model_fell_back ? 'border-amber-400/40' : 'border-white/10'
          }`}
        >
          <Cpu
            className={`w-3.5 h-3.5 shrink-0 ${
              captionData?.model_fell_back ? 'text-amber-300' : 'text-[#FFE600]'
            }`}
          />
          <select
            aria-label="Select Gemini model"
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            className="bg-transparent text-[11px] font-medium text-zinc-200 outline-none cursor-pointer max-w-[140px] sm:max-w-[170px]"
          >
            {availableModels.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-[#161622] text-zinc-100">
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {hasSession && (
          <>
            <button
              onClick={onNewVideo}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Video</span>
            </button>

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setExportOpen((prev) => !prev)}
                disabled={isExporting || !captionData || captionData.segments.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FFE600] hover:bg-[#f5dc00] text-zinc-950 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm shadow-yellow-500/20"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting && exportProgressLabel ? exportProgressLabel : 'Export'}
              </button>

              {exportOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#161622] border border-white/12 shadow-2xl overflow-hidden z-50">
                  <button
                    onClick={() => {
                      setExportOpen(false);
                      onExportBurnedMp4();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-100 hover:bg-[#22C55E]/15 flex items-center gap-2.5 border-b border-white/8 transition-colors"
                  >
                    <Film className="w-4 h-4 text-[#22C55E]" />
                    <div>
                      <div className="font-bold text-[#4ADE80]">Export Rendered MP4</div>
                      <div className="text-[10px] text-zinc-400">
                        Burns captions, icons &amp; step cards + audio
                      </div>
                    </div>
                  </button>
                  {captionData?.clip_url && (
                    <a
                      href={captionData.clip_url}
                      download={`${baseName}-viral-9x16.mp4`}
                      onClick={() => setExportOpen(false)}
                      className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/8 flex items-center gap-2.5 border-b border-white/8 transition-colors"
                    >
                      <Film className="w-4 h-4 text-[#38BDF8]" />
                      <div>
                        <div className="font-semibold">Raw 9:16 Clip (No Text)</div>
                        <div className="text-[10px] text-zinc-400">Original ffmpeg-cropped MP4</div>
                      </div>
                    </a>
                  )}
                  <button
                    onClick={handleExportSrt}
                    className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/8 flex items-center gap-2.5 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-[#FFE600]" />
                    <div>
                      <div className="font-semibold">Export SRT</div>
                      <div className="text-[10px] text-zinc-400">Standard subtitles file</div>
                    </div>
                  </button>
                  <button
                    onClick={handleExportJson}
                    className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/8 flex items-center gap-2.5 border-t border-white/8 transition-colors"
                  >
                    <FileJson className="w-4 h-4 text-[#00FF85]" />
                    <div>
                      <div className="font-semibold">Export JSON</div>
                      <div className="text-[10px] text-zinc-400">Word-level timestamps</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};
