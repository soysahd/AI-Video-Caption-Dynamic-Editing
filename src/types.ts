export type FontOption =
  | 'Montserrat ExtraBold'
  | 'Anton'
  | 'Bebas Neue'
  | 'Inter Black';

export type StepCardStyleMode = 'translucent' | 'solid';

export type SerifFontOption =
  | 'Playfair Display'
  | 'Georgia';

export interface StepCardItem {
  icon_keyword: string;
  label: string;
}

export type TransitionType =
  | 'pop'
  | 'slide'
  | 'typewriter'
  | 'bounce'
  | 'fade'
  | 'none';

export type AspectRatioMode = '9:16' | '16:9';

export type EditorMode = 'auto' | 'custom';

export type HomeWorkflow = 'manual' | 'viral';

export type SidebarTab =
  | 'presets'
  | 'typography'
  | 'colors'
  | 'animations'
  | 'transcript';

export interface BackendToolsStatus {
  ytDlp: boolean;
  ffmpeg: boolean;
  ffprobe: boolean;
}

export interface ViralClipMeta {
  clip_start: number;
  clip_end: number;
  viral_title: string;
  hook_reason: string;
}

export interface HighlightClip {
  clip_start: number;
  clip_end: number;
  label?: string;
  reason?: string;
}

export interface ExportOptionsConfig {
  includeCaptions: boolean;
  includeMotionGraphics: boolean;
  includeStepCards: boolean;
  includeZoomMotion: boolean;
}

export interface CaptionWord {
  word: string;
  start: number;
  end: number;
  highlight: boolean;
  color: string;
}

export interface CaptionSegment {
  id: number;
  start: number;
  end: number;
  transition_in: TransitionType;
  icon_keyword?: string;
  is_step_card?: boolean;
  step_card_title?: string;
  step_items?: StepCardItem[];
  words: CaptionWord[];
}

export interface ModelOption {
  id: string;
  label: string;
}

export interface CaptionData {
  video_mood: string;
  recommended_font: FontOption;
  default_highlight_color: string;
  viral_clip?: ViralClipMeta;
  highlight_clips?: HighlightClip[];
  montage_duration?: number;
  clip_url?: string;
  trimmed_by_ffmpeg?: boolean;
  model_used?: string;
  model_display_name?: string;
  requested_model?: string;
  model_fell_back?: boolean;
  segments: CaptionSegment[];
}

export interface CaptionStyleConfig {
  presetId: string | null;
  fontFamily: FontOption;
  fontSize: number; // px relative to preview scale
  letterSpacing: number; // em
  uppercase: boolean;
  strokeWidth: number; // px
  strokeColor: string;
  shadowStrength: number; // 0..100
  textColor: string;
  highlightColor: string;
  usePerWordColor: boolean;
  highlightBoxEnabled: boolean;
  highlightBoxColor: string;
  highlightBoxOpacity: number; // 0..1
  highlightBoxRadius: number; // px
  transition: TransitionType;
  useSegmentTransition: boolean;
  animationSpeed: number; // 0.4..2.0 multiplier
  activeWordScale: number; // 1.0..1.35
  verticalPosition: number; // % from top (15..88)
  showSafeZones: boolean;
  glowEnabled: boolean;
  // Viral Motion Points & Step-Card Cutaways
  viralMotionPointsEnabled: boolean;
  motionAccentColor: string;
  stepCardBgColor: string;
  stepCardStyle: StepCardStyleMode;
  stepCardSerifFont: SerifFontOption;
  showMiniIcons: boolean;
  showStepCardCutaways: boolean;
}

export interface StylePreset {
  id: string;
  name: string;
  description: string;
  badge: string;
  previewBg: string;
  styles: Partial<CaptionStyleConfig>;
}
