import { CaptionData } from '../types';

export const SAMPLE_CAPTION_DATA: CaptionData = {
  video_mood: 'energetic',
  recommended_font: 'Montserrat ExtraBold',
  default_highlight_color: '#FFE600',
  segments: [
    {
      id: 1,
      start: 0.0,
      end: 1.8,
      transition_in: 'pop',
      words: [
        { word: 'THIS', start: 0.0, end: 0.35, highlight: false, color: '#FFFFFF' },
        { word: 'ENGINE', start: 0.35, end: 0.9, highlight: true, color: '#FFE600' },
        { word: 'WORKS', start: 0.9, end: 1.4, highlight: false, color: '#FFFFFF' },
        { word: 'FAST', start: 1.4, end: 1.8, highlight: true, color: '#00FF85' },
      ],
    },
    {
      id: 2,
      start: 1.9,
      end: 3.9,
      transition_in: 'bounce',
      words: [
        { word: 'EVERY', start: 1.9, end: 2.35, highlight: false, color: '#FFFFFF' },
        { word: 'SINGLE', start: 2.35, end: 2.85, highlight: true, color: '#FFE600' },
        { word: 'WORD', start: 2.85, end: 3.3, highlight: false, color: '#FFFFFF' },
        { word: 'POPS', start: 3.3, end: 3.9, highlight: true, color: '#FF3B30' },
      ],
    },
    {
      id: 3,
      start: 4.0,
      end: 6.2,
      transition_in: 'slide',
      words: [
        { word: 'BUILT', start: 4.0, end: 4.45, highlight: false, color: '#FFFFFF' },
        { word: 'WITH', start: 4.45, end: 4.8, highlight: false, color: '#FFFFFF' },
        { word: 'GEMINI', start: 4.8, end: 5.45, highlight: true, color: '#38BDF8' },
        { word: '2.5', start: 5.45, end: 5.8, highlight: true, color: '#FFE600' },
        { word: 'FLASH', start: 5.8, end: 6.2, highlight: true, color: '#00FF85' },
      ],
    },
    {
      id: 4,
      start: 6.3,
      end: 8.6,
      transition_in: 'pop',
      words: [
        { word: 'CUSTOMIZE', start: 6.3, end: 7.0, highlight: true, color: '#FFE600' },
        { word: 'FONTS', start: 7.0, end: 7.5, highlight: false, color: '#FFFFFF' },
        { word: 'AND', start: 7.5, end: 7.8, highlight: false, color: '#FFFFFF' },
        { word: 'COLORS', start: 7.8, end: 8.25, highlight: true, color: '#F472B6' },
        { word: 'LIVE', start: 8.25, end: 8.6, highlight: true, color: '#00FF85' },
      ],
    },
    {
      id: 5,
      start: 8.7,
      end: 10.6,
      transition_in: 'fade',
      words: [
        { word: 'EXPORT', start: 8.7, end: 9.25, highlight: true, color: '#FFE600' },
        { word: 'READY', start: 9.25, end: 9.7, highlight: false, color: '#FFFFFF' },
        { word: 'FOR', start: 9.7, end: 9.95, highlight: false, color: '#FFFFFF' },
        { word: 'REELS', start: 9.95, end: 10.6, highlight: true, color: '#38BDF8' },
      ],
    },
  ],
};

export const SAMPLE_DURATION = 11.0;

export const SAMPLE_VIRAL_CLIP_DATA: CaptionData = {
  ...SAMPLE_CAPTION_DATA,
  viral_clip: {
    clip_start: 124.5,
    clip_end: 184.0,
    viral_title: 'The Secret Behind Fast AI Editing',
    hook_reason: 'Strong opening question and high-energy delivery',
  },
};

