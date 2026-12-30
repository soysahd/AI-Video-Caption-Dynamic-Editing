import React from 'react';
import {
  LayoutTemplate,
  Type,
  Palette,
  Sparkles,
  FileText,
  Wand2,
  Star,
  Plus,
  Minus,
  Scissors,
  Merge,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CaptionData,
  CaptionStyleConfig,
  FontOption,
  SerifFontOption,
  SidebarTab,
  StylePreset,
  TransitionType,
} from '../types';
import { COLOR_SWATCHES, FONT_OPTIONS, SERIF_FONT_OPTIONS, STYLE_PRESETS } from '../presets';
import { ICON_KEYWORDS } from './KeywordIcon';
import { formatTimeDisplay } from '../utils/export';

interface CustomizationSidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  styleConfig: CaptionStyleConfig;
  onStyleChange: (patch: Partial<CaptionStyleConfig>) => void;
  onApplyPreset: (preset: StylePreset) => void;
  onResetAutoStyle: () => void;
  onTriggerAnimationPreview: () => void;
  captionData: CaptionData | null;
  activeSegmentId: number | null;
  onSeek: (time: number) => void;
  onUpdateWordText: (segId: number, wordIdx: number, newText: string) => void;
  onToggleWordHighlight: (segId: number, wordIdx: number) => void;
  onUpdateWordColor: (segId: number, wordIdx: number, color: string) => void;
  onNudgeSegmentTime: (segId: number, delta: number) => void;
  onSplitSegment: (segId: number, wordIdx: number) => void;
  onMergeWithNext: (segId: number) => void;
  onUpdateSegmentTransition: (segId: number, transition: TransitionType) => void;
  onToggleStepCard: (segId: number) => void;
  onUpdateSegmentIcon: (segId: number, iconKeyword: string) => void;
}

const TABS: { id: SidebarTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'presets', label: 'Presets', icon: LayoutTemplate },
  { id: 'typography', label: 'Type', icon: Type },
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'animations', label: 'Motion', icon: Sparkles },
  { id: 'transcript', label: 'Script', icon: FileText },
];

const TRANSITIONS: { value: TransitionType; label: string }[] = [
  { value: 'pop', label: 'Pop (Spring)' },
  { value: 'bounce', label: 'Bounce' },
  { value: 'slide', label: 'Slide Up' },
  { value: 'typewriter', label: 'Typewriter' },
  { value: 'fade', label: 'Fade' },
  { value: 'none', label: 'None' },
];

export const CustomizationSidebar: React.FC<CustomizationSidebarProps> = ({
  activeTab,
  onTabChange,
  styleConfig,
  onStyleChange,
  onApplyPreset,
  onResetAutoStyle,
  onTriggerAnimationPreview,
  captionData,
  activeSegmentId,
  onSeek,
  onUpdateWordText,
  onToggleWordHighlight,
  onUpdateWordColor,
  onNudgeSegmentTime,
  onSplitSegment,
  onMergeWithNext,
  onUpdateSegmentTransition,
  onToggleStepCard,
  onUpdateSegmentIcon,
}) => {
  return (
    <aside className="w-full lg:w-[370px] xl:w-[400px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0e0e16] flex flex-col min-h-0 max-h-[50vh] lg:max-h-none">
      {/* Tab Header */}
      <div className="grid grid-cols-5 border-b border-white/10 bg-[#12121c]/60 shrink-0">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 text-[10px] font-semibold transition-all relative ${
                active ? 'text-[#FFE600]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
              {active && (
                <div className="absolute bottom-0 inset-x-2 h-0.5 rounded-full bg-[#FFE600]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 1. STYLE PRESETS */}
        {activeTab === 'presets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Style Presets
                </h3>
                <p className="text-[11px] text-zinc-400">One-click viral caption templates</p>
              </div>
              {captionData && (
                <button
                  onClick={onResetAutoStyle}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#FFE600]/12 hover:bg-[#FFE600]/20 text-[#FFE600] border border-[#FFE600]/30 transition-colors"
                >
                  <Wand2 className="w-3 h-3" />
                  Auto-AI
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3">
              {STYLE_PRESETS.map((preset) => {
                const isSelected = styleConfig.presetId === preset.id;
                const accent = preset.styles.highlightBoxEnabled
                  ? preset.styles.highlightBoxColor
                  : preset.styles.highlightColor;
                return (
                  <button
                    key={preset.id}
                    onClick={() => onApplyPreset(preset)}
                    className={`w-full text-left rounded-xl p-3.5 border transition-all group ${
                      isSelected
                        ? 'border-[#FFE600] ring-1 ring-[#FFE600]/40 bg-white/[0.06]'
                        : 'border-white/10 hover:border-white/25 bg-white/[0.02]'
                    }`}
                  >
                    <div
                      className="h-14 rounded-lg mb-2.5 flex items-center justify-center gap-1.5 px-3 overflow-hidden border border-white/8"
                      style={{ background: preset.previewBg }}
                    >
                      {preset.id === 'viral-motion-points' ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-[#166534]">make it</span>
                          <span
                            className="text-lg font-extrabold tracking-tight"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#22C55E' }}
                          >
                            viral
                          </span>
                          <span className="w-6 h-6 rounded-full bg-[#22C55E] text-white flex items-center justify-center text-[10px] font-bold shadow-md">
                            ✓
                          </span>
                        </div>
                      ) : (
                        <>
                          <span
                            className="text-base font-black tracking-tight"
                            style={{
                              color: preset.styles.textColor || '#FFFFFF',
                              textShadow: '0 2px 6px rgba(0,0,0,0.8)',
                            }}
                          >
                            {preset.styles.uppercase ? 'MAKE IT' : 'Make it'}
                          </span>
                          <span
                            className="text-base font-black tracking-tight px-1.5 py-0.5 rounded-md"
                            style={{
                              color: preset.styles.highlightBoxEnabled ? '#0a0a0f' : accent,
                              backgroundColor: preset.styles.highlightBoxEnabled
                                ? preset.styles.highlightBoxColor
                                : 'transparent',
                              textShadow: preset.styles.glowEnabled
                                ? `0 0 12px ${accent}`
                                : preset.styles.highlightBoxEnabled
                                ? 'none'
                                : '0 2px 6px rgba(0,0,0,0.8)',
                            }}
                          >
                            {preset.styles.uppercase ? 'VIRAL' : 'viral'}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          {preset.name}
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            {preset.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{preset.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. TYPOGRAPHY */}
        {activeTab === 'typography' && (
          <div className="space-y-5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Font Family
              </label>
              <div className="grid grid-cols-1 gap-2">
                {FONT_OPTIONS.map((font) => {
                  const selected = styleConfig.fontFamily === font.value;
                  return (
                    <button
                      key={font.value}
                      onClick={() => onStyleChange({ fontFamily: font.value as FontOption, presetId: null })}
                      className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                        selected
                          ? 'border-[#FFE600] bg-[#FFE600]/10 text-white'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/20'
                      }`}
                    >
                      <span
                        className="text-base"
                        style={{ fontFamily: font.cssFamily, fontWeight: font.cssWeight }}
                      >
                        {font.label}
                      </span>
                      <span className="text-[10px] text-zinc-500">Aa</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderField
              label="Font Size"
              value={styleConfig.fontSize}
              min={18}
              max={60}
              step={1}
              unit="px"
              onChange={(v) => onStyleChange({ fontSize: v, presetId: null })}
            />

            <SliderField
              label="Letter Spacing"
              value={styleConfig.letterSpacing}
              min={-0.05}
              max={0.18}
              step={0.01}
              unit="em"
              onChange={(v) => onStyleChange({ letterSpacing: v, presetId: null })}
            />

            <ToggleRow
              label="Uppercase Text"
              description="Best for high-energy short-form captions"
              checked={styleConfig.uppercase}
              onChange={(checked) => onStyleChange({ uppercase: checked, presetId: null })}
            />

            <div className="pt-2 border-t border-white/8 space-y-4">
              <SliderField
                label="Outline / Stroke Thickness"
                value={styleConfig.strokeWidth}
                min={0}
                max={10}
                step={0.5}
                unit="px"
                onChange={(v) => onStyleChange({ strokeWidth: v, presetId: null })}
              />

              <SliderField
                label="Drop Shadow Intensity"
                value={styleConfig.shadowStrength}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(v) => onStyleChange({ shadowStrength: v, presetId: null })}
              />

              <SliderField
                label="Vertical Position"
                value={styleConfig.verticalPosition}
                min={18}
                max={86}
                step={1}
                unit="%"
                onChange={(v) => onStyleChange({ verticalPosition: v })}
              />

              <div className="pt-2 border-t border-white/8">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Step-Card Serif Font Pairing
                </label>
                <select
                  value={styleConfig.stepCardSerifFont}
                  onChange={(e) =>
                    onStyleChange({
                      stepCardSerifFont: e.target.value as SerifFontOption,
                      presetId: null,
                    })
                  }
                  className="w-full rounded-xl bg-[#161622] border border-white/12 px-3 py-2.5 text-xs font-medium text-white outline-none focus:border-[#22C55E]"
                >
                  {SERIF_FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* 3. COLORS & HIGHLIGHTS */}
        {activeTab === 'colors' && (
          <div className="space-y-5">
            <ColorPickerField
              label="Primary Text Color"
              value={styleConfig.textColor}
              onChange={(color) => onStyleChange({ textColor: color, presetId: null })}
            />

            <ColorPickerField
              label="Active Word Highlight"
              value={styleConfig.highlightColor}
              onChange={(color) => onStyleChange({ highlightColor: color, presetId: null })}
            />

            <ColorPickerField
              label="Outline / Stroke Color"
              value={styleConfig.strokeColor}
              onChange={(color) => onStyleChange({ strokeColor: color, presetId: null })}
            />

            <div className="pt-2 border-t border-white/8 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                Viral Motion Points
              </div>
              <ToggleRow
                label="Mixed-Weight Stacked Mode"
                description="Small regular filler words + huge bold keywords"
                checked={styleConfig.viralMotionPointsEnabled}
                onChange={(checked) =>
                  onStyleChange({ viralMotionPointsEnabled: checked, presetId: null })
                }
              />
              <ColorPickerField
                label="Motion Accent Color"
                value={styleConfig.motionAccentColor}
                onChange={(color) =>
                  onStyleChange({ motionAccentColor: color, presetId: null })
                }
              />
              <ColorPickerField
                label="Step-Card Background"
                value={styleConfig.stepCardBgColor}
                onChange={(color) =>
                  onStyleChange({ stepCardBgColor: color, presetId: null })
                }
              />
              <ToggleRow
                label="Floating Keyword Mini-Icons"
                description="Animated Lucide badge beneath key captions"
                checked={styleConfig.showMiniIcons}
                onChange={(checked) =>
                  onStyleChange({ showMiniIcons: checked })
                }
              />
              <ToggleRow
                label="Step-Card Cutaways"
                description="Full-screen step cards on flagged segments"
                checked={styleConfig.showStepCardCutaways}
                onChange={(checked) =>
                  onStyleChange({ showStepCardCutaways: checked })
                }
              />
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Graphic Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onStyleChange({ stepCardStyle: 'translucent' })}
                    className={`px-2.5 py-2 rounded-lg text-[10px] font-bold border transition-colors ${
                      (styleConfig.stepCardStyle || 'translucent') === 'translucent'
                        ? 'bg-[#22C55E]/20 border-[#22C55E]/60 text-[#4ADE80]'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Translucent Overlay
                  </button>
                  <button
                    type="button"
                    onClick={() => onStyleChange({ stepCardStyle: 'solid' })}
                    className={`px-2.5 py-2 rounded-lg text-[10px] font-bold border transition-colors ${
                      styleConfig.stepCardStyle === 'solid'
                        ? 'bg-[#22C55E]/20 border-[#22C55E]/60 text-[#4ADE80]'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Solid Full-Screen
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/8 space-y-3">
              <ToggleRow
                label="Use AI Per-Word Colors"
                description="Honor Gemini's keyword colors from the transcript"
                checked={styleConfig.usePerWordColor}
                onChange={(checked) => onStyleChange({ usePerWordColor: checked, presetId: null })}
              />

              <ToggleRow
                label="Neon Glow Aura"
                description="Add luminous halo around highlighted words"
                checked={styleConfig.glowEnabled}
                onChange={(checked) => onStyleChange({ glowEnabled: checked, presetId: null })}
              />

              <ToggleRow
                label="Highlight Box / Pill"
                description="Rounded background badge behind active word"
                checked={styleConfig.highlightBoxEnabled}
                onChange={(checked) =>
                  onStyleChange({ highlightBoxEnabled: checked, presetId: null })
                }
              />

              {styleConfig.highlightBoxEnabled && (
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8 space-y-4">
                  <ColorPickerField
                    label="Box Background Color"
                    value={styleConfig.highlightBoxColor}
                    onChange={(color) =>
                      onStyleChange({ highlightBoxColor: color, presetId: null })
                    }
                  />
                  <SliderField
                    label="Box Opacity"
                    value={Math.round(styleConfig.highlightBoxOpacity * 100)}
                    min={20}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(v) =>
                      onStyleChange({ highlightBoxOpacity: v / 100, presetId: null })
                    }
                  />
                  <SliderField
                    label="Corner Radius"
                    value={styleConfig.highlightBoxRadius}
                    min={0}
                    max={24}
                    step={1}
                    unit="px"
                    onChange={(v) =>
                      onStyleChange({ highlightBoxRadius: v, presetId: null })
                    }
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. ANIMATIONS */}
        {activeTab === 'animations' && (
          <div className="space-y-5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Entry Transition
              </label>
              <select
                value={styleConfig.transition}
                onChange={(e) =>
                  onStyleChange({
                    transition: e.target.value as TransitionType,
                    useSegmentTransition: false,
                    presetId: null,
                  })
                }
                className="w-full rounded-xl bg-[#161622] border border-white/12 px-3 py-2.5 text-xs font-medium text-white outline-none focus:border-[#FFE600]"
              >
                {TRANSITIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <ToggleRow
              label="Use AI Segment Transitions"
              description="Allow each phrase's Gemini transition_in cue"
              checked={styleConfig.useSegmentTransition}
              onChange={(checked) => onStyleChange({ useSegmentTransition: checked })}
            />

            <SliderField
              label="Animation Speed"
              value={styleConfig.animationSpeed}
              min={0.4}
              max={2.0}
              step={0.1}
              unit="x"
              onChange={(v) => onStyleChange({ animationSpeed: v })}
            />

            <SliderField
              label="Active Word Scale Pop"
              value={styleConfig.activeWordScale}
              min={1.0}
              max={1.35}
              step={0.01}
              unit="x"
              onChange={(v) => onStyleChange({ activeWordScale: v })}
            />

            <button
              onClick={onTriggerAnimationPreview}
              className="w-full py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FFE600]" />
              Replay Active Segment Animation
            </button>
          </div>
        )}

        {/* 5. TRANSCRIPT EDITOR */}
        {activeTab === 'transcript' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Transcript Editor
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Edit text, toggle highlights &amp; nudge timings
                </p>
              </div>
              <span className="text-[11px] font-mono text-zinc-500">
                {captionData?.segments.length ?? 0} segs
              </span>
            </div>

            {!captionData || captionData.segments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/12 p-6 text-center text-xs text-zinc-500">
                No caption segments yet. Upload a video or launch the demo to edit transcripts.
              </div>
            ) : (
              captionData.segments.map((seg, segIdx) => {
                const isActiveSeg = seg.id === activeSegmentId;
                return (
                  <div
                    key={seg.id}
                    className={`rounded-xl border p-3 transition-all ${
                      isActiveSeg
                        ? 'border-[#FFE600]/60 bg-[#FFE600]/[0.05]'
                        : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    {/* Segment Header */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <button
                        onClick={() => onSeek(seg.start)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 hover:text-[#FFE600] transition-colors"
                        title="Jump to segment"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        {formatTimeDisplay(seg.start)} – {formatTimeDisplay(seg.end)}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onNudgeSegmentTime(seg.id, -0.1)}
                          title="Nudge timing -0.1s"
                          className="p-1 rounded bg-white/6 hover:bg-white/14 text-zinc-300 transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-[9px] font-mono text-zinc-500 px-0.5">0.1s</span>
                        <button
                          onClick={() => onNudgeSegmentTime(seg.id, 0.1)}
                          title="Nudge timing +0.1s"
                          className="p-1 rounded bg-white/6 hover:bg-white/14 text-zinc-300 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>

                        {segIdx < captionData.segments.length - 1 && (
                          <button
                            onClick={() => onMergeWithNext(seg.id)}
                            title="Merge with next segment"
                            className="ml-1 p-1 rounded bg-white/6 hover:bg-white/14 text-zinc-300 transition-colors"
                          >
                            <Merge className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Word chips */}
                    <div className="space-y-1.5">
                      {seg.words.map((wordObj, wordIdx) => (
                        <div
                          key={`${seg.id}-w-${wordIdx}`}
                          className="flex items-center gap-1.5"
                        >
                          <button
                            onClick={() => onToggleWordHighlight(seg.id, wordIdx)}
                            title={
                              wordObj.highlight ? 'Remove keyword highlight' : 'Highlight keyword'
                            }
                            className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
                              wordObj.highlight
                                ? 'bg-[#FFE600]/20 border-[#FFE600]/50 text-[#FFE600]'
                                : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            <Star
                              className={`w-3 h-3 ${wordObj.highlight ? 'fill-[#FFE600]' : ''}`}
                            />
                          </button>

                          <input
                            type="text"
                            value={wordObj.word}
                            onChange={(e) => onUpdateWordText(seg.id, wordIdx, e.target.value)}
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#161622] border border-white/10 focus:border-[#FFE600] text-xs font-medium text-white outline-none"
                          />

                          <input
                            type="color"
                            value={wordObj.color || '#FFFFFF'}
                            onChange={(e) => onUpdateWordColor(seg.id, wordIdx, e.target.value)}
                            title="Word color"
                            className="w-6 h-6 rounded border border-white/15 bg-transparent cursor-pointer shrink-0 p-0"
                          />

                          {seg.words.length > 1 && wordIdx > 0 && (
                            <button
                              onClick={() => onSplitSegment(seg.id, wordIdx)}
                              title="Split segment here"
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/12 text-zinc-400 hover:text-white transition-colors shrink-0"
                            >
                              <Scissors className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Per-segment transition + icon + step card cutaway controls */}
                    <div className="mt-2.5 pt-2 border-t border-white/6 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                          Transition
                        </span>
                        <select
                          value={seg.transition_in}
                          onChange={(e) =>
                            onUpdateSegmentTransition(seg.id, e.target.value as TransitionType)
                          }
                          className="bg-[#161622] border border-white/10 rounded-md px-2 py-0.5 text-[10px] text-zinc-200 outline-none focus:border-[#FFE600]"
                        >
                          {TRANSITIONS.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                          Mini-Icon
                        </span>
                        <select
                          value={seg.icon_keyword || ''}
                          onChange={(e) => onUpdateSegmentIcon(seg.id, e.target.value)}
                          className="bg-[#161622] border border-white/10 rounded-md px-2 py-0.5 text-[10px] text-zinc-200 outline-none focus:border-[#22C55E]"
                        >
                          <option value="">Auto-detect</option>
                          {ICON_KEYWORDS.map((kw) => (
                            <option key={kw} value={kw}>
                              {kw}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleStepCard(seg.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                          seg.is_step_card
                            ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#4ADE80]'
                            : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <span>Convert to Step Card</span>
                        <span>{seg.is_step_card ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {label}
      </span>
      <span className="text-[11px] font-mono text-zinc-200">
        {Number.isInteger(step) ? value : value.toFixed(step < 0.1 ? 2 : 1)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full"
    />
  </div>
);

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 py-1.5 text-left"
  >
    <div>
      <div className="text-xs font-semibold text-zinc-200">{label}</div>
      <div className="text-[11px] text-zinc-500">{description}</div>
    </div>
    <div
      className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
        checked ? 'bg-[#FFE600]' : 'bg-white/15'
      }`}
    >
      <div
        className={`w-4 h-4 rounded-full bg-zinc-950 transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </div>
  </button>
);

interface ColorPickerFieldProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
}

const ColorPickerField: React.FC<ColorPickerFieldProps> = ({ label, value, onChange }) => (
  <div>
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {label}
      </span>
      <span className="text-[11px] font-mono text-zinc-300 uppercase">{value}</span>
    </div>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 h-8 rounded-lg border border-white/15 bg-transparent cursor-pointer shrink-0 p-0.5"
      />
      <div className="flex flex-wrap gap-1.5">
        {COLOR_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            onClick={() => onChange(swatch)}
            className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 ${
              value.toLowerCase() === swatch.toLowerCase()
                ? 'border-white ring-2 ring-[#FFE600]/60 scale-105'
                : 'border-white/20'
            }`}
            style={{ backgroundColor: swatch }}
            title={swatch}
          />
        ))}
      </div>
    </div>
  </div>
);
