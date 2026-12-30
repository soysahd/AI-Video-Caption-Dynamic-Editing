import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CaptionSegment, CaptionStyleConfig, TransitionType } from '../types';
import { FONT_MAP } from '../presets';
import { KeywordIcon, inferKeywordFromText } from './KeywordIcon';
import { StepCardCutaway } from './StepCardCutaway';

interface CaptionOverlayProps {
  segment: CaptionSegment | null;
  currentTime: number;
  styleConfig: CaptionStyleConfig;
  aspectRatio: '9:16' | '16:9';
  previewTriggerKey: number;
}

function getTransitionVariants(type: TransitionType, speed: number) {
  const duration = Math.max(0.1, Math.min(0.8, 0.28 / speed));

  switch (type) {
    case 'pop':
      return {
        initial: { opacity: 0, scale: 0.72, y: 8 },
        animate: {
          opacity: 1,
          scale: 1,
          y: 0,
          transition: { type: 'spring' as const, stiffness: 520 * speed, damping: 24 },
        },
        exit: { opacity: 0, scale: 0.9, transition: { duration: duration * 0.6 } },
      };
    case 'bounce':
      return {
        initial: { opacity: 0, y: -26, scale: 0.85 },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { type: 'spring' as const, stiffness: 420 * speed, damping: 14, mass: 0.8 },
        },
        exit: { opacity: 0, y: 12, transition: { duration: duration * 0.5 } },
      };
    case 'slide':
      return {
        initial: { opacity: 0, y: 24 },
        animate: {
          opacity: 1,
          y: 0,
          transition: { duration, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, y: -14, transition: { duration: duration * 0.6 } },
      };
    case 'fade':
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: duration * 1.1 } },
        exit: { opacity: 0, transition: { duration: duration * 0.7 } },
      };
    case 'typewriter':
      return {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: { duration: 0.1 } },
      };
    case 'none':
    default:
      return {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 1 },
      };
  }
}

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  segment,
  currentTime,
  styleConfig,
  aspectRatio,
  previewTriggerKey,
}) => {
  if (!segment) return null;

  // Full-screen animated editorial step-card cutaway
  if (styleConfig.showStepCardCutaways && segment.is_step_card) {
    return (
      <AnimatePresence mode="wait">
        <StepCardCutaway
          key={`cutaway-${segment.id}-${previewTriggerKey}`}
          segment={segment}
          currentTime={currentTime}
          styleConfig={styleConfig}
          aspectRatio={aspectRatio}
        />
      </AnimatePresence>
    );
  }

  const fontMeta = FONT_MAP[styleConfig.fontFamily] || FONT_MAP['Montserrat ExtraBold'];
  const effectiveTransition: TransitionType = styleConfig.useSegmentTransition
    ? segment.transition_in || styleConfig.transition
    : styleConfig.transition;

  const variants = getTransitionVariants(effectiveTransition, styleConfig.animationSpeed);
  const shadowOpacity = styleConfig.shadowStrength / 100;
  const scaleFactor = aspectRatio === '9:16' ? 0.88 : 1;
  const computedFontSize = Math.round(styleConfig.fontSize * scaleFactor);

  // Determine the currently active word
  const activeWordIndex = segment.words.findIndex(
    (w) => currentTime >= w.start && currentTime <= w.end
  );

  // Fallback for small gaps between words within a segment
  const fallbackActiveIndex =
    activeWordIndex === -1
      ? segment.words.reduce((acc, w, idx) => (currentTime >= w.start ? idx : acc), -1)
      : activeWordIndex;

  // Resolve optional floating mini-icon keyword
  const resolvedIconKeyword =
    segment.icon_keyword ||
    inferKeywordFromText(
      segment.words
        .filter((w) => w.highlight)
        .map((w) => w.word)
        .join(' ') || segment.words.map((w) => w.word).join(' ')
    );

  // Mixed-Weight "Viral Motion Points" Overlay Mode
  if (styleConfig.viralMotionPointsEnabled) {
    const accent = styleConfig.motionAccentColor || '#22C55E';
    return (
      <div
        className="pointer-events-none absolute inset-x-0 flex flex-col items-center justify-center z-20 px-4"
        style={{
          top: `${styleConfig.verticalPosition}%`,
          transform: 'translateY(-50%)',
          paddingLeft: aspectRatio === '9:16' ? '10%' : '8%',
          paddingRight: aspectRatio === '9:16' ? '12%' : '8%',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`vmp-${segment.id}-${previewTriggerKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}
            transition={{
              type: 'spring',
              stiffness: 420 * styleConfig.animationSpeed,
              damping: 26,
            }}
            className="flex flex-col items-center gap-2.5 max-w-full"
          >
            <div
              className="flex flex-wrap items-baseline justify-center gap-x-[0.26em] gap-y-[0.1em] text-center leading-[1.06] max-w-full"
              style={{
                fontFamily: fontMeta.cssFamily,
                letterSpacing: `${styleConfig.letterSpacing}em`,
                textTransform: styleConfig.uppercase ? 'uppercase' : 'none',
              }}
            >
              {segment.words.map((wordObj, idx) => {
                const isRevealed = currentTime >= wordObj.start;
                const isKeyword = wordObj.highlight;
                const isActive = idx === fallbackActiveIndex;
                const wordSize = isKeyword
                  ? Math.round(computedFontSize * 1.18)
                  : Math.round(computedFontSize * 0.62);

                return (
                  <motion.span
                    key={`${segment.id}-vmp-${idx}-${wordObj.word}`}
                    initial={{ opacity: 0, y: 10, scale: 0.92 }}
                    animate={{
                      opacity: isRevealed ? (isKeyword ? 1 : 0.9) : 0.18,
                      y: isRevealed ? 0 : 8,
                      scale: isActive && isKeyword ? 1.05 : 1,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 480 * styleConfig.animationSpeed,
                      damping: 24,
                    }}
                    className="inline-block will-change-transform"
                    style={{
                      fontSize: `${wordSize}px`,
                      fontWeight: isKeyword ? 800 : 400,
                      color: styleConfig.textColor || '#FFFFFF',
                      textShadow:
                        '0 4px 18px rgba(0,0,0,0.65), 0 1px 4px rgba(0,0,0,0.75)',
                    }}
                  >
                    {wordObj.word}
                  </motion.span>
                );
              })}
            </div>

            {/* Floating Keyword Mini-Icon beneath caption */}
            {styleConfig.showMiniIcons && resolvedIconKeyword && (
              <motion.div
                key={`icon-${segment.id}-${resolvedIconKeyword}`}
                initial={{ opacity: 0, scale: 0.5, rotateY: -90, y: 8 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0, y: 0 }}
                exit={{ opacity: 0, scale: 0.6, rotateY: 90, y: 6 }}
                transition={{
                  type: 'spring',
                  stiffness: 380 * styleConfig.animationSpeed,
                  damping: 20,
                  delay: 0.08,
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-zinc-900 shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
                style={{
                  border: `1.5px solid ${accent}55`,
                }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: accent }}
                >
                  <KeywordIcon keyword={resolvedIconKeyword} className="w-3.5 h-3.5" strokeWidth={2.4} />
                </span>
                <span
                  className="text-[11px] font-bold lowercase tracking-tight pr-0.5"
                  style={{ color: accent }}
                >
                  {resolvedIconKeyword}
                </span>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-0 flex justify-center z-20 px-4"
      style={{
        top: `${styleConfig.verticalPosition}%`,
        transform: 'translateY(-50%)',
        paddingLeft: aspectRatio === '9:16' ? '12%' : '8%',
        paddingRight: aspectRatio === '9:16' ? '14%' : '8%',
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${segment.id}-${effectiveTransition}-${previewTriggerKey}`}
          initial={variants.initial}
          animate={variants.animate}
          exit={variants.exit}
          className="flex flex-wrap items-center justify-center gap-x-[0.3em] gap-y-[0.18em] text-center leading-[1.12] max-w-full"
          style={{
            fontFamily: fontMeta.cssFamily,
            fontWeight: fontMeta.cssWeight,
            fontSize: `${computedFontSize}px`,
            letterSpacing: `${styleConfig.letterSpacing}em`,
            textTransform: styleConfig.uppercase ? 'uppercase' : 'none',
          }}
        >
          {segment.words.map((wordObj, idx) => {
            if (effectiveTransition === 'typewriter' && currentTime < wordObj.start) {
              return null;
            }

            const isActive = idx === fallbackActiveIndex;
            const isHighlightedKeyword = wordObj.highlight;

            // Choose accent color
            const accentColor =
              styleConfig.usePerWordColor && wordObj.color && wordObj.color !== '#FFFFFF'
                ? wordObj.color
                : styleConfig.highlightColor;

            const showAccent = isActive || (styleConfig.usePerWordColor && isHighlightedKeyword);
            const wordColor = styleConfig.highlightBoxEnabled && isActive
              ? styleConfig.highlightColor === '#FFE600' && styleConfig.highlightBoxColor === '#FFE600'
                ? '#0a0a0f'
                : styleConfig.highlightColor
              : showAccent
              ? accentColor
              : styleConfig.textColor;

            const strokeStyle =
              styleConfig.strokeWidth > 0
                ? `${styleConfig.strokeWidth}px ${styleConfig.strokeColor}`
                : '0px transparent';

            const shadows: string[] = [];
            if (shadowOpacity > 0) {
              shadows.push(`0 3px ${Math.round(10 * shadowOpacity)}px rgba(0, 0, 0, ${0.85 * shadowOpacity})`);
              shadows.push(`0 1px 2px rgba(0, 0, 0, ${0.95 * shadowOpacity})`);
            }
            if (styleConfig.glowEnabled && (isActive || isHighlightedKeyword)) {
              shadows.push(`0 0 18px ${accentColor}`);
              shadows.push(`0 0 34px ${accentColor}99`);
            }

            const boxActive = styleConfig.highlightBoxEnabled && isActive;

            return (
              <motion.span
                key={`${segment.id}-${idx}-${wordObj.word}`}
                animate={{
                  scale: isActive ? styleConfig.activeWordScale : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 600 * styleConfig.animationSpeed,
                  damping: 24,
                }}
                className="inline-block will-change-transform transition-colors duration-75"
                style={{
                  color: wordColor,
                  WebkitTextStroke: boxActive ? '0px transparent' : strokeStyle,
                  paintOrder: 'stroke fill',
                  textShadow: boxActive ? 'none' : shadows.join(', '),
                  backgroundColor: boxActive
                    ? hexToRgba(styleConfig.highlightBoxColor, styleConfig.highlightBoxOpacity)
                    : 'transparent',
                  padding: boxActive ? '0.06em 0.22em' : '0',
                  borderRadius: boxActive ? `${styleConfig.highlightBoxRadius}px` : '0',
                  boxShadow: boxActive
                    ? `0 6px 20px rgba(0,0,0,0.45)${styleConfig.glowEnabled ? `, 0 0 18px ${styleConfig.highlightBoxColor}` : ''}`
                    : 'none',
                }}
              >
                {wordObj.word}
              </motion.span>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 230, 0, ${opacity})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
