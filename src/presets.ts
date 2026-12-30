import { CaptionData, CaptionStyleConfig, FontOption, SerifFontOption, StylePreset } from './types';

export const FONT_OPTIONS: { value: FontOption; label: string; cssFamily: string; cssWeight: number }[] = [
  { value: 'Montserrat ExtraBold', label: 'Montserrat ExtraBold', cssFamily: "'Montserrat', sans-serif", cssWeight: 800 },
  { value: 'Anton', label: 'Anton', cssFamily: "'Anton', sans-serif", cssWeight: 400 },
  { value: 'Bebas Neue', label: 'Bebas Neue', cssFamily: "'Bebas Neue', sans-serif", cssWeight: 400 },
  { value: 'Inter Black', label: 'Inter Black', cssFamily: "'Inter', sans-serif", cssWeight: 900 },
];

export const SERIF_FONT_OPTIONS: { value: SerifFontOption; label: string; cssFamily: string }[] = [
  { value: 'Playfair Display', label: 'Playfair Display (Editorial Serif)', cssFamily: "'Playfair Display', Georgia, serif" },
  { value: 'Georgia', label: 'Georgia (Classic Serif)', cssFamily: "Georgia, 'Times New Roman', serif" },
];

export const SERIF_FONT_MAP: Record<SerifFontOption, string> = {
  'Playfair Display': "'Playfair Display', Georgia, serif",
  Georgia: "Georgia, 'Times New Roman', serif",
};

export const FONT_MAP: Record<FontOption, { cssFamily: string; cssWeight: number }> = {
  'Montserrat ExtraBold': { cssFamily: "'Montserrat', sans-serif", cssWeight: 800 },
  Anton: { cssFamily: "'Anton', sans-serif", cssWeight: 400 },
  'Bebas Neue': { cssFamily: "'Bebas Neue', sans-serif", cssWeight: 400 },
  'Inter Black': { cssFamily: "'Inter', sans-serif", cssWeight: 900 },
};

export const COLOR_SWATCHES = [
  '#FFE600', // Viral Yellow
  '#00FF85', // Neon Green
  '#FF3B30', // Alert Red
  '#38BDF8', // Electric Cyan
  '#F472B6', // Hot Pink
  '#A855F7', // Vivid Purple
  '#FFFFFF', // Crisp White
  '#FB923C', // Sunset Orange
];

export const DEFAULT_STYLE_CONFIG: CaptionStyleConfig = {
  presetId: 'viral-yellow',
  fontFamily: 'Montserrat ExtraBold',
  fontSize: 36,
  letterSpacing: 0.02,
  uppercase: true,
  strokeWidth: 4,
  strokeColor: '#000000',
  shadowStrength: 80,
  textColor: '#FFFFFF',
  highlightColor: '#FFE600',
  usePerWordColor: true,
  highlightBoxEnabled: false,
  highlightBoxColor: '#FFE600',
  highlightBoxOpacity: 0.95,
  highlightBoxRadius: 10,
  transition: 'pop',
  useSegmentTransition: true,
  animationSpeed: 1.0,
  activeWordScale: 1.12,
  verticalPosition: 72,
  showSafeZones: true,
  glowEnabled: false,
  viralMotionPointsEnabled: false,
  motionAccentColor: '#22C55E',
  stepCardBgColor: '#FFFBF2',
  stepCardStyle: 'translucent',
  stepCardSerifFont: 'Playfair Display',
  showMiniIcons: true,
  showStepCardCutaways: true,
};

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'viral-yellow',
    name: 'Viral Yellow',
    description: 'High-retention Reels/TikTok punchy pop style',
    badge: 'POPULAR',
    previewBg: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
    styles: {
      fontFamily: 'Montserrat ExtraBold',
      fontSize: 36,
      letterSpacing: 0.02,
      uppercase: true,
      strokeWidth: 4,
      strokeColor: '#000000',
      shadowStrength: 85,
      textColor: '#FFFFFF',
      highlightColor: '#FFE600',
      usePerWordColor: false,
      highlightBoxEnabled: false,
      transition: 'pop',
      activeWordScale: 1.14,
      glowEnabled: false,
    },
  },
  {
    id: 'neon-glow',
    name: 'Neon Glow',
    description: 'Cyber neon green aura with bold impact type',
    badge: 'ENERGETIC',
    previewBg: 'linear-gradient(135deg, #052e16 0%, #09090b 100%)',
    styles: {
      fontFamily: 'Anton',
      fontSize: 40,
      letterSpacing: 0.03,
      uppercase: true,
      strokeWidth: 2,
      strokeColor: '#000000',
      shadowStrength: 95,
      textColor: '#FFFFFF',
      highlightColor: '#00FF85',
      usePerWordColor: false,
      highlightBoxEnabled: false,
      transition: 'bounce',
      activeWordScale: 1.16,
      glowEnabled: true,
    },
  },
  {
    id: 'clean-minimal',
    name: 'Clean Minimal',
    description: 'Crisp editorial sans-serif with subtle fade',
    badge: 'MODERN',
    previewBg: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
    styles: {
      fontFamily: 'Inter Black',
      fontSize: 30,
      letterSpacing: -0.01,
      uppercase: false,
      strokeWidth: 0,
      strokeColor: '#000000',
      shadowStrength: 60,
      textColor: '#F4F4F5',
      highlightColor: '#38BDF8',
      usePerWordColor: false,
      highlightBoxEnabled: false,
      transition: 'fade',
      activeWordScale: 1.06,
      glowEnabled: false,
    },
  },
  {
    id: 'box-highlight',
    name: 'Box Highlight',
    description: 'Vibrant rounded pill behind each active word',
    badge: 'BOLD',
    previewBg: 'linear-gradient(135deg, #3b0764 0%, #18181b 100%)',
    styles: {
      fontFamily: 'Bebas Neue',
      fontSize: 44,
      letterSpacing: 0.04,
      uppercase: true,
      strokeWidth: 2,
      strokeColor: '#000000',
      shadowStrength: 70,
      textColor: '#FFFFFF',
      highlightColor: '#000000',
      usePerWordColor: false,
      highlightBoxEnabled: true,
      highlightBoxColor: '#FFE600',
      highlightBoxOpacity: 1,
      highlightBoxRadius: 10,
      transition: 'slide',
      activeWordScale: 1.1,
      glowEnabled: false,
      viralMotionPointsEnabled: false,
    },
  },
  {
    id: 'viral-motion-points',
    name: 'Viral Motion Points',
    description: 'Mixed-weight stacked captions, keyword icons & cream step cards',
    badge: 'EDITORIAL',
    previewBg: 'linear-gradient(135deg, #FFFBF2 0%, #DCFCE7 100%)',
    styles: {
      fontFamily: 'Montserrat ExtraBold',
      fontSize: 34,
      letterSpacing: -0.01,
      uppercase: false,
      strokeWidth: 0,
      strokeColor: '#000000',
      shadowStrength: 85,
      textColor: '#FFFFFF',
      highlightColor: '#22C55E',
      usePerWordColor: false,
      highlightBoxEnabled: false,
      transition: 'pop',
      activeWordScale: 1.08,
      glowEnabled: false,
      viralMotionPointsEnabled: true,
      motionAccentColor: '#22C55E',
      stepCardBgColor: '#FFFBF2',
      stepCardStyle: 'translucent',
      stepCardSerifFont: 'Playfair Display',
      showMiniIcons: true,
      showStepCardCutaways: true,
    },
  },
];

export function buildAutoStyleFromCaption(data: CaptionData): CaptionStyleConfig {
  const mood = (data.video_mood || '').toLowerCase();
  const isCalm = mood.includes('calm') || mood.includes('minimal') || mood.includes('soft');
  const isDramatic = mood.includes('dramatic') || mood.includes('intense') || mood.includes('urgent');

  return {
    ...DEFAULT_STYLE_CONFIG,
    presetId: null,
    fontFamily: FONT_MAP[data.recommended_font] ? data.recommended_font : 'Montserrat ExtraBold',
    highlightColor: data.default_highlight_color || '#FFE600',
    highlightBoxColor: data.default_highlight_color || '#FFE600',
    usePerWordColor: true,
    useSegmentTransition: true,
    transition: isCalm ? 'fade' : isDramatic ? 'bounce' : 'pop',
    activeWordScale: isCalm ? 1.06 : 1.12,
    glowEnabled: mood.includes('neon') || mood.includes('tech') || mood.includes('cyber'),
    uppercase: !isCalm,
  };
}
