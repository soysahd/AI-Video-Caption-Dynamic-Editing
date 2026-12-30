import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Film,
  Subtitles,
  Sparkles,
  Download,
  Layers,
  Loader2,
  Check,
} from 'lucide-react';
import { ExportOptionsConfig } from '../types';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExport: (options: ExportOptionsConfig) => void;
  isExporting: boolean;
  exportProgressPct: number;
  exportProgressLabel: string | null;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  onConfirmExport,
  isExporting,
  exportProgressPct,
  exportProgressLabel,
}) => {
  const [options, setOptions] = useState<ExportOptionsConfig>({
    includeCaptions: true,
    includeMotionGraphics: true,
    includeStepCards: true,
    includeZoomMotion: true,
  });

  const applyPreset = (preset: 'clean' | 'captions' | 'full') => {
    if (preset === 'clean') {
      setOptions({
        includeCaptions: false,
        includeMotionGraphics: false,
        includeStepCards: false,
        includeZoomMotion: false,
      });
    } else if (preset === 'captions') {
      setOptions({
        includeCaptions: true,
        includeMotionGraphics: false,
        includeStepCards: false,
        includeZoomMotion: false,
      });
    } else {
      setOptions({
        includeCaptions: true,
        includeMotionGraphics: true,
        includeStepCards: true,
        includeZoomMotion: true,
      });
    }
  };

  const toggle = (key: keyof ExportOptionsConfig) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isExporting && onClose()}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md rounded-2xl bg-[#12121c] border border-white/12 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#22C55E]" />
                  Choose What to Export
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Configure burned-in overlays for your final MP4
                </p>
              </div>
              <button
                onClick={onClose}
                disabled={isExporting}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5">
              {/* Quick Presets */}
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Quick Export Presets
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => applyPreset('clean')}
                    className="rounded-xl p-2.5 text-center border border-white/10 bg-white/[0.03] hover:border-white/25 transition-colors disabled:opacity-50"
                  >
                    <Film className="w-4 h-4 mx-auto text-zinc-300 mb-1" />
                    <div className="text-[11px] font-bold text-white leading-tight">Clean Montage</div>
                    <div className="text-[9px] text-zinc-500 mt-0.5">Video Only</div>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => applyPreset('captions')}
                    className="rounded-xl p-2.5 text-center border border-white/10 bg-white/[0.03] hover:border-[#FFE600]/50 transition-colors disabled:opacity-50"
                  >
                    <Subtitles className="w-4 h-4 mx-auto text-[#FFE600] mb-1" />
                    <div className="text-[11px] font-bold text-white leading-tight">Captions Only</div>
                    <div className="text-[9px] text-zinc-500 mt-0.5">Synced Text</div>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => applyPreset('full')}
                    className="rounded-xl p-2.5 text-center border border-[#22C55E]/40 bg-[#22C55E]/10 hover:bg-[#22C55E]/15 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 mx-auto text-[#22C55E] mb-1" />
                    <div className="text-[11px] font-bold text-[#4ADE80] leading-tight">Full Pro Viral</div>
                    <div className="text-[9px] text-emerald-200/70 mt-0.5">All Effects</div>
                  </button>
                </div>
              </div>

              {/* Layer Checkboxes */}
              <div className="space-y-2.5">
                <CheckboxRow
                  label="Include Burned-in Captions"
                  description="Sync word-level subtitles directly onto video"
                  checked={options.includeCaptions}
                  disabled={isExporting}
                  onToggle={() => toggle('includeCaptions')}
                />
                <CheckboxRow
                  label="Include Motion Graphics"
                  description="Mixed-weight bold keywords & floating mini-icons"
                  checked={options.includeMotionGraphics}
                  disabled={isExporting}
                  onToggle={() => toggle('includeMotionGraphics')}
                />
                <CheckboxRow
                  label="Include Animated Step-Card Cutaways"
                  description="Full-screen cream & green editorial step cards"
                  checked={options.includeStepCards}
                  disabled={isExporting}
                  onToggle={() => toggle('includeStepCards')}
                />
                <CheckboxRow
                  label="Include Subtle Zoom / Motion Effects"
                  description="Light dynamic zoom pulses on emphasis moments"
                  checked={options.includeZoomMotion}
                  disabled={isExporting}
                  onToggle={() => toggle('includeZoomMotion')}
                />
              </div>

              {/* Progress Bar */}
              {isExporting && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 text-[#22C55E] animate-spin" />
                      {exportProgressLabel || 'Rendering frames...'}
                    </span>
                    <span className="font-mono text-[#4ADE80]">{exportProgressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#22C55E] to-[#4ADE80] rounded-full transition-all duration-150"
                      style={{ width: `${Math.max(2, exportProgressPct)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-white/10 flex items-center justify-end gap-2.5 bg-[#0e0e16]">
              <button
                type="button"
                onClick={onClose}
                disabled={isExporting}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-white/5 hover:bg-white/10 disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onConfirmExport(options)}
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 bg-[#22C55E] hover:bg-[#16A34A] disabled:opacity-60 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting ? 'Rendering...' : 'Render & Download MP4'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface CheckboxRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}

const CheckboxRow: React.FC<CheckboxRowProps> = ({
  label,
  description,
  checked,
  disabled,
  onToggle,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onToggle}
    className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-colors disabled:opacity-50 ${
      checked
        ? 'border-[#22C55E]/40 bg-[#22C55E]/[0.07]'
        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
    }`}
  >
    <div
      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
        checked ? 'bg-[#22C55E] border-[#22C55E] text-zinc-950' : 'border-white/25 bg-transparent'
      }`}
    >
      {checked && <Check className="w-3 h-3 stroke-[3]" />}
    </div>
    <div>
      <div className="text-xs font-semibold text-white">{label}</div>
      <div className="text-[11px] text-zinc-400">{description}</div>
    </div>
  </button>
);
