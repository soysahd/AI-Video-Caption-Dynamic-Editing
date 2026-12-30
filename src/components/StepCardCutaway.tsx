import React from 'react';
import { motion } from 'framer-motion';
import { CaptionSegment, CaptionStyleConfig, StepCardItem } from '../types';
import { SERIF_FONT_MAP } from '../presets';
import { KeywordIcon, inferKeywordFromText } from './KeywordIcon';

interface StepCardCutawayProps {
  segment: CaptionSegment;
  currentTime: number;
  styleConfig: CaptionStyleConfig;
  aspectRatio: '9:16' | '16:9';
}

const DEFAULT_STEPS: StepCardItem[] = [
  { icon_keyword: 'idea', label: 'idea' },
  { icon_keyword: 'work', label: 'work' },
  { icon_keyword: 'filming', label: 'filming' },
  { icon_keyword: 'editing', label: 'editing' },
];

export const StepCardCutaway: React.FC<StepCardCutawayProps> = ({
  segment,
  currentTime,
  styleConfig,
  aspectRatio,
}) => {
  const accent = styleConfig.motionAccentColor || '#22C55E';
  const isTranslucent = (styleConfig.stepCardStyle || 'translucent') === 'translucent';
  const bg = isTranslucent ? 'rgba(10, 15, 12, 0.45)' : (styleConfig.stepCardBgColor || '#FFFBF2');
  const titleColor = isTranslucent ? '#FFFFFF' : accent;
  const labelColor = isTranslucent ? '#86EFAC' : accent;
  const serifFamily = SERIF_FONT_MAP[styleConfig.stepCardSerifFont] || SERIF_FONT_MAP['Playfair Display'];

  const duration = Math.max(0.4, segment.end - segment.start);
  const progress = Math.max(0, Math.min(1, (currentTime - segment.start) / duration));

  // Build steps from segment.step_items, or derive smart defaults from highlighted words
  const items: StepCardItem[] =
    segment.step_items && segment.step_items.length > 0
      ? segment.step_items
      : (() => {
          const highlights = segment.words
            .filter((w) => w.highlight)
            .slice(0, 4)
            .map((w) => {
              const clean = w.word.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'step';
              return {
                icon_keyword: inferKeywordFromText(clean) || segment.icon_keyword || 'check',
                label: clean,
              };
            });
          return highlights.length >= 2 ? highlights : DEFAULT_STEPS;
        })();

  // Determine which step badge is currently focused
  const activeStepIdx = Math.min(items.length - 1, Math.floor(progress * items.length));

  return (
    <motion.div
      key={`step-card-${segment.id}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="pointer-events-none absolute inset-0 z-25 flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      style={{
        backgroundColor: bg,
        backdropFilter: isTranslucent ? 'blur(4px)' : undefined,
        WebkitBackdropFilter: isTranslucent ? 'blur(4px)' : undefined,
      }}
    >
      {/* Quick white flash transition on enter */}
      <motion.div
        initial={{ opacity: 0.9 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 bg-white z-30"
      />

      {/* Crisp geometric corner accents */}
      <div
        className="pointer-events-none absolute top-4 left-4 w-9 h-9 border-t-[3px] border-l-[3px] rounded-tl-md"
        style={{ borderColor: accent }}
      />
      <div
        className="pointer-events-none absolute top-4 right-4 w-9 h-9 border-t-[3px] border-r-[3px] rounded-tr-md"
        style={{ borderColor: accent }}
      />
      <div
        className="pointer-events-none absolute bottom-4 left-4 w-9 h-9 border-b-[3px] border-l-[3px] rounded-bl-md"
        style={{ borderColor: accent }}
      />
      <div
        className="pointer-events-none absolute bottom-4 right-4 w-9 h-9 border-b-[3px] border-r-[3px] rounded-br-md"
        style={{ borderColor: accent }}
      />

      {/* Top Serif Phrase with word-by-word opacity reveal (25% -> 100%) */}
      <div className="relative z-10 mt-4 text-center max-w-[92%]">
        <div
          className={`flex flex-wrap items-center justify-center gap-x-[0.26em] gap-y-1 font-bold leading-[1.18] ${
            aspectRatio === '9:16' ? 'text-[22px]' : 'text-[28px]'
          }`}
          style={{
            fontFamily: serifFamily,
            color: titleColor,
            textShadow: isTranslucent ? '0 4px 18px rgba(0,0,0,0.75)' : undefined,
          }}
        >
          {segment.words.map((wordObj, idx) => {
            const revealed = currentTime >= wordObj.start;
            return (
              <motion.span
                key={`${segment.id}-sc-w-${idx}`}
                animate={{
                  opacity: revealed ? 1 : 0.25,
                  y: revealed ? 0 : 2,
                }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="inline-block"
              >
                {wordObj.word}
              </motion.span>
            );
          })}
        </div>
      </div>

      {/* Center Horizontally Sliding Carousel of Circular Green Badges */}
      <div className="relative z-10 w-full flex-1 flex items-center justify-center my-4">
        <motion.div
          animate={{
            x:
              items.length > 2
                ? `${(Math.floor(items.length / 2) - activeStepIdx) * 14}%`
                : '0%',
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="flex items-center justify-center gap-4 sm:gap-5 px-2"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeStepIdx;
            const isPassed = idx < activeStepIdx;
            return (
              <motion.div
                key={`${item.label}-${idx}`}
                animate={{
                  scale: isActive ? 1.14 : isPassed ? 0.94 : 0.88,
                  opacity: isActive ? 1 : isPassed ? 0.72 : 0.45,
                  y: isActive ? -6 : 0,
                }}
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                className="flex flex-col items-center gap-2 shrink-0"
              >
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-white"
                  style={{
                    backgroundColor: accent,
                    boxShadow: isActive
                      ? `0 12px 26px ${accent}66, 0 4px 10px rgba(0,0,0,0.12)`
                      : `0 6px 14px ${accent}33`,
                  }}
                >
                  <KeywordIcon keyword={item.icon_keyword} className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.2} />
                </div>
                <span
                  className="text-xs font-extrabold lowercase tracking-tight"
                  style={{
                    color: labelColor,
                    textShadow: isTranslucent ? '0 2px 8px rgba(0,0,0,0.8)' : undefined,
                  }}
                >
                  {item.label}
                </span>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Subtle step progress dots at bottom */}
      <div className="relative z-10 flex items-center gap-1.5 mb-2">
        {items.map((_, idx) => (
          <motion.div
            key={idx}
            animate={{
              width: idx === activeStepIdx ? 18 : 6,
              opacity: idx <= activeStepIdx ? 1 : 0.28,
            }}
            transition={{ duration: 0.2 }}
            className="h-1.5 rounded-full"
            style={{ backgroundColor: accent }}
          />
        ))}
      </div>
    </motion.div>
  );
};
