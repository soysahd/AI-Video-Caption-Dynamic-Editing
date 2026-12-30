import {
  AspectRatioMode,
  CaptionData,
  CaptionSegment,
  CaptionStyleConfig,
  ExportOptionsConfig,
} from '../types';
import { FONT_MAP, SERIF_FONT_MAP } from '../presets';
import { inferKeywordFromText } from '../components/KeywordIcon';

export interface ExportProgressCallback {
  (progressPct: number, label: string): void;
}

interface ExportOptions {
  videoEl: HTMLVideoElement | null;
  isDemoMode: boolean;
  duration: number;
  clipOffset: number;
  aspectRatio: AspectRatioMode;
  captionData: CaptionData;
  styleConfig: CaptionStyleConfig;
  exportOptions: ExportOptionsConfig;
  fileName: string;
  onProgress: ExportProgressCallback;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawVectorIcon(
  ctx: CanvasRenderingContext2D,
  keyword: string,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.36;
  const k = (keyword || 'sparkles').toLowerCase();

  if (k === 'idea') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.18, r * 0.62, Math.PI * 0.75, Math.PI * 2.25);
    ctx.lineTo(r * 0.3, r * 0.6);
    ctx.lineTo(-r * 0.3, r * 0.6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, r * 0.85);
    ctx.lineTo(r * 0.22, r * 0.85);
    ctx.stroke();
  } else if (k === 'calendar' || k === 'clock') {
    drawRoundedRect(ctx, -r * 0.85, -r * 0.7, r * 1.7, r * 1.55, r * 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.2);
    ctx.lineTo(r * 0.85, -r * 0.2);
    ctx.moveTo(-r * 0.4, -r * 0.95);
    ctx.lineTo(-r * 0.4, -r * 0.55);
    ctx.moveTo(r * 0.4, -r * 0.95);
    ctx.lineTo(r * 0.4, -r * 0.55);
    ctx.stroke();
  } else if (k === 'camera' || k === 'filming') {
    drawRoundedRect(ctx, -r * 0.9, -r * 0.55, r * 1.8, r * 1.25, r * 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  } else if (k === 'money') {
    ctx.font = `800 ${Math.round(size * 0.62)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 2);
  } else if (k === 'chart') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.65);
    ctx.lineTo(-r * 0.25, r * 0.1);
    ctx.lineTo(r * 0.2, r * 0.35);
    ctx.lineTo(r * 0.85, -r * 0.55);
    ctx.stroke();
  } else if (k === 'work' || k === 'laptop') {
    drawRoundedRect(ctx, -r * 0.85, -r * 0.45, r * 1.7, r * 1.25, r * 0.22);
    ctx.stroke();
    drawRoundedRect(ctx, -r * 0.35, -r * 0.85, r * 0.7, r * 0.4, r * 0.12);
    ctx.stroke();
  } else if (k === 'editing') {
    ctx.beginPath();
    ctx.arc(-r * 0.45, r * 0.45, r * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.45, r * 0.45, r * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.25);
    ctx.lineTo(r * 0.55, -r * 0.75);
    ctx.moveTo(r * 0.3, r * 0.25);
    ctx.lineTo(-r * 0.55, -r * 0.75);
    ctx.stroke();
  } else if (k === 'check') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, r * 0.05);
    ctx.lineTo(-r * 0.15, r * 0.55);
    ctx.lineTo(r * 0.7, -r * 0.45);
    ctx.stroke();
  } else {
    // Sparkle star
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(r * 0.25, -r * 0.25);
    ctx.lineTo(r * 0.9, 0);
    ctx.lineTo(r * 0.25, r * 0.25);
    ctx.lineTo(0, r * 0.9);
    ctx.lineTo(-r * 0.25, r * 0.25);
    ctx.lineTo(-r * 0.9, 0);
    ctx.lineTo(-r * 0.25, -r * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStepCardFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  segment: CaptionSegment,
  currentTime: number,
  styleConfig: CaptionStyleConfig
) {
  const accent = styleConfig.motionAccentColor || '#22C55E';
  const isTranslucent = (styleConfig.stepCardStyle || 'translucent') === 'translucent';
  const bg = isTranslucent ? 'rgba(10, 15, 12, 0.45)' : (styleConfig.stepCardBgColor || '#FFFBF2');
  const titleColor = isTranslucent ? '#FFFFFF' : accent;
  const labelColor = isTranslucent ? '#86EFAC' : accent;
  const serifFamily = SERIF_FONT_MAP[styleConfig.stepCardSerifFont] || "'Playfair Display', Georgia, serif";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Corner accents
  const pad = Math.round(w * 0.055);
  const arm = Math.round(w * 0.09);
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(4, Math.round(w * 0.008));
  ctx.lineCap = 'round';
  // Top-left
  ctx.beginPath(); ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad); ctx.stroke();
  // Top-right
  ctx.beginPath(); ctx.moveTo(w - pad - arm, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + arm); ctx.stroke();
  // Bottom-left
  ctx.beginPath(); ctx.moveTo(pad, h - pad - arm); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + arm, h - pad); ctx.stroke();
  // Bottom-right
  ctx.beginPath(); ctx.moveTo(w - pad - arm, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - arm); ctx.stroke();
  ctx.restore();

  // Quick white flash on enter
  const elapsed = Math.max(0, currentTime - segment.start);
  if (elapsed < 0.22) {
    ctx.fillStyle = `rgba(255,255,255,${(1 - elapsed / 0.22) * 0.85})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top serif phrase with word-by-word reveal (25% -> 100%)
  const fontSize = Math.round(w * 0.072);
  ctx.save();
  ctx.font = `700 ${fontSize}px ${serifFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const maxLineWidth = w * 0.82;
  const spaceW = ctx.measureText(' ').width;
  const lines: { words: { text: string; start: number; width: number }[]; width: number }[] = [];
  let currentLine: { text: string; start: number; width: number }[] = [];
  let currentWidth = 0;

  for (const wordObj of segment.words) {
    const ww = ctx.measureText(wordObj.word).width;
    if (currentLine.length > 0 && currentWidth + spaceW + ww > maxLineWidth) {
      lines.push({ words: currentLine, width: currentWidth });
      currentLine = [{ text: wordObj.word, start: wordObj.start, width: ww }];
      currentWidth = ww;
    } else {
      currentWidth = currentLine.length === 0 ? ww : currentWidth + spaceW + ww;
      currentLine.push({ text: wordObj.word, start: wordObj.start, width: ww });
    }
  }
  if (currentLine.length > 0) lines.push({ words: currentLine, width: currentWidth });

  const lineH = fontSize * 1.24;
  let y = h * 0.16;
  for (const line of lines) {
    let x = (w - line.width) / 2;
    for (const item of line.words) {
      ctx.globalAlpha = currentTime >= item.start ? 1 : 0.25;
      ctx.fillStyle = titleColor;
      if (isTranslucent) {
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 4;
      }
      ctx.fillText(item.text, x, y);
      x += item.width + spaceW;
    }
    y += lineH;
  }
  ctx.restore();

  // Center sliding circular green icon badges
  const items =
    segment.step_items && segment.step_items.length > 0
      ? segment.step_items
      : [
          { icon_keyword: 'idea', label: 'idea' },
          { icon_keyword: 'work', label: 'work' },
          { icon_keyword: 'filming', label: 'filming' },
          { icon_keyword: 'editing', label: 'editing' },
        ];

  const duration = Math.max(0.4, segment.end - segment.start);
  const progress = Math.max(0, Math.min(1, elapsed / duration));
  const activeStepIdx = Math.min(items.length - 1, Math.floor(progress * items.length));

  const badgeRadius = Math.round(w * 0.088);
  const gap = Math.round(w * 0.065);
  const stepStride = badgeRadius * 2 + gap;
  const centerY = h * 0.56;

  items.forEach((item, idx) => {
    const isActive = idx === activeStepIdx;
    const scale = isActive ? 1.15 : 0.88;
    const alpha = isActive ? 1 : idx < activeStepIdx ? 0.72 : 0.42;
    const offsetX = (idx - activeStepIdx) * stepStride;
    const bx = w / 2 + offsetX;
    const by = centerY + (isActive ? -10 : 0);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(bx, by);
    ctx.scale(scale, scale);

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = isActive ? 24 : 10;
    ctx.shadowOffsetY = isActive ? 10 : 4;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, badgeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    drawVectorIcon(ctx, item.icon_keyword, 0, 0, badgeRadius * 1.1, '#FFFFFF');

    ctx.fillStyle = labelColor;
    if (isTranslucent) {
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }
    ctx.font = `800 ${Math.round(w * 0.036)}px "Montserrat", "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(item.label.toLowerCase(), 0, badgeRadius + 14);
    ctx.restore();
  });

  // Bottom progress dots
  const dotY = h * 0.86;
  const dotSpacing = 22;
  const startDotX = w / 2 - ((items.length - 1) * dotSpacing) / 2;
  items.forEach((_, idx) => {
    const isActive = idx === activeStepIdx;
    ctx.fillStyle = accent;
    ctx.globalAlpha = idx <= activeStepIdx ? 1 : 0.28;
    drawRoundedRect(
      ctx,
      startDotX + idx * dotSpacing - (isActive ? 14 : 5),
      dotY,
      isActive ? 28 : 10,
      10,
      5
    );
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawCaptionFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  segment: CaptionSegment,
  currentTime: number,
  styleConfig: CaptionStyleConfig
) {
  if (styleConfig.showStepCardCutaways && segment.is_step_card) {
    drawStepCardFrame(ctx, w, h, segment, currentTime, styleConfig);
    return;
  }

  const fontMeta = FONT_MAP[styleConfig.fontFamily] || FONT_MAP['Montserrat ExtraBold'];
  const baseFontSize = Math.round(styleConfig.fontSize * (w / 390));
  const yCenter = h * (styleConfig.verticalPosition / 100);
  const maxWidth = w * 0.84;

  const activeWordIdx = segment.words.findIndex(
    (word) => currentTime >= word.start && currentTime <= word.end
  );
  const fallbackIdx =
    activeWordIdx === -1
      ? segment.words.reduce((acc, word, idx) => (currentTime >= word.start ? idx : acc), -1)
      : activeWordIdx;

  // Mixed-weight "Viral Motion Points" mode
  if (styleConfig.viralMotionPointsEnabled) {
    const measured = segment.words.map((wordObj) => {
      const text = styleConfig.uppercase ? wordObj.word.toUpperCase() : wordObj.word;
      const isKeyword = wordObj.highlight;
      const fSize = Math.round(baseFontSize * (isKeyword ? 1.18 : 0.62));
      const fWeight = isKeyword ? 800 : 400;
      ctx.font = `${fWeight} ${fSize}px ${fontMeta.cssFamily}`;
      return {
        wordObj,
        text,
        fSize,
        fWeight,
        isKeyword,
        width: ctx.measureText(text).width,
      };
    });

    const gap = Math.round(baseFontSize * 0.28);
    const lines: { items: typeof measured; width: number; maxSize: number }[] = [];
    let cur: typeof measured = [];
    let curW = 0;
    let curMax = 0;

    for (const m of measured) {
      if (cur.length > 0 && curW + gap + m.width > maxWidth) {
        lines.push({ items: cur, width: curW, maxSize: curMax });
        cur = [m];
        curW = m.width;
        curMax = m.fSize;
      } else {
        curW = cur.length === 0 ? m.width : curW + gap + m.width;
        cur.push(m);
        curMax = Math.max(curMax, m.fSize);
      }
    }
    if (cur.length > 0) lines.push({ items: cur, width: curW, maxSize: curMax });

    const totalH = lines.reduce((sum, l) => sum + l.maxSize * 1.12, 0);
    let y = yCenter - totalH / 2;

    for (const line of lines) {
      let x = (w - line.width) / 2;
      const baselineY = y + line.maxSize * 0.85;
      for (const m of line.items) {
        const revealed = currentTime >= m.wordObj.start;
        ctx.save();
        ctx.font = `${m.fWeight} ${m.fSize}px ${fontMeta.cssFamily}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.globalAlpha = revealed ? (m.isKeyword ? 1 : 0.9) : 0.2;
        ctx.fillStyle = styleConfig.textColor || '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.72)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 5;
        ctx.fillText(m.text, x, baselineY);
        ctx.restore();
        x += m.width + gap;
      }
      y += line.maxSize * 1.12;
    }

    // Floating mini-icon badge beneath caption
    if (styleConfig.showMiniIcons) {
      const iconKw =
        segment.icon_keyword ||
        inferKeywordFromText(
          segment.words
            .filter((word) => word.highlight)
            .map((word) => word.word)
            .join(' ') || segment.words.map((word) => word.word).join(' ')
        );
      if (iconKw) {
        const accent = styleConfig.motionAccentColor || '#22C55E';
        const pillH = Math.round(w * 0.088);
        ctx.font = `700 ${Math.round(w * 0.032)}px "Inter", sans-serif`;
        const labelText = iconKw.toLowerCase();
        const labelW = ctx.measureText(labelText).width;
        const pillW = pillH + labelW + 26;
        const px = (w - pillW) / 2;
        const py = y + 14;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = 'rgba(255,255,255,0.96)';
        drawRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px + pillH / 2, py + pillH / 2, pillH * 0.36, 0, Math.PI * 2);
        ctx.fill();

        drawVectorIcon(ctx, iconKw, px + pillH / 2, py + pillH / 2, pillH * 0.5, '#FFFFFF');
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, px + pillH + 6, py + pillH / 2 + 1);
        ctx.restore();
      }
    }
    return;
  }

  // Standard viral captions mode
  ctx.font = `${fontMeta.cssWeight} ${baseFontSize}px ${fontMeta.cssFamily}`;
  const spaceW = ctx.measureText(' ').width * 1.1;
  const lines: { words: { text: string; idx: number; width: number }[]; width: number }[] = [];
  let cur: { text: string; idx: number; width: number }[] = [];
  let curW = 0;

  segment.words.forEach((wordObj, idx) => {
    const text = styleConfig.uppercase ? wordObj.word.toUpperCase() : wordObj.word;
    const ww = ctx.measureText(text).width;
    if (cur.length > 0 && curW + spaceW + ww > maxWidth) {
      lines.push({ words: cur, width: curW });
      cur = [{ text, idx, width: ww }];
      curW = ww;
    } else {
      curW = cur.length === 0 ? ww : curW + spaceW + ww;
      cur.push({ text, idx, width: ww });
    }
  });
  if (cur.length > 0) lines.push({ words: cur, width: curW });

  const lineH = baseFontSize * 1.18;
  let y = yCenter - ((lines.length - 1) * lineH) / 2;

  for (const line of lines) {
    let x = (w - line.width) / 2;
    for (const item of line.words) {
      const wordObj = segment.words[item.idx];
      const isActive = item.idx === fallbackIdx;
      const accentColor =
        styleConfig.usePerWordColor && wordObj.color && wordObj.color !== '#FFFFFF'
          ? wordObj.color
          : styleConfig.highlightColor;
      const showAccent = isActive || (styleConfig.usePerWordColor && wordObj.highlight);
      const fill = showAccent ? accentColor : styleConfig.textColor;

      ctx.save();
      ctx.font = `${fontMeta.cssWeight} ${baseFontSize}px ${fontMeta.cssFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cx = x + item.width / 2;
      ctx.translate(cx, y);
      if (isActive) {
        const s = styleConfig.activeWordScale;
        ctx.scale(s, s);
      }

      if (styleConfig.highlightBoxEnabled && isActive) {
        ctx.fillStyle = styleConfig.highlightBoxColor;
        drawRoundedRect(
          ctx,
          -item.width / 2 - 12,
          -baseFontSize * 0.62,
          item.width + 24,
          baseFontSize * 1.24,
          styleConfig.highlightBoxRadius
        );
        ctx.fill();
        ctx.fillStyle = '#0a0a0f';
        ctx.fillText(item.text, 0, 0);
      } else {
        if (styleConfig.shadowStrength > 0) {
          ctx.shadowColor = `rgba(0,0,0,${(styleConfig.shadowStrength / 100) * 0.9})`;
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 4;
        }
        if (styleConfig.strokeWidth > 0) {
          ctx.lineWidth = styleConfig.strokeWidth * 2;
          ctx.strokeStyle = styleConfig.strokeColor;
          ctx.lineJoin = 'round';
          ctx.strokeText(item.text, 0, 0);
        }
        ctx.fillStyle = fill;
        ctx.fillText(item.text, 0, 0);
      }
      ctx.restore();
      x += item.width + spaceW;
    }
    y += lineH;
  }
}

export async function exportBurnedVideo({
  videoEl,
  isDemoMode,
  duration,
  clipOffset,
  aspectRatio,
  captionData,
  styleConfig,
  exportOptions,
  fileName,
  onProgress,
}: ExportOptions): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = aspectRatio === '9:16' ? 720 : 1280;
  const height = aspectRatio === '9:16' ? 1280 : 720;
  const safeDuration = Math.max(1, duration || 10);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize HTML5 Canvas 2D context.');

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // Mix original video audio if available
  if (!isDemoMode && videoEl) {
    const captureFn =
      (videoEl as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream ||
      (videoEl as HTMLVideoElement & { mozCaptureStream?: () => MediaStream }).mozCaptureStream;
    if (typeof captureFn === 'function') {
      try {
        const mediaStream = captureFn.call(videoEl);
        mediaStream.getAudioTracks().forEach((track) => tracks.push(track));
      } catch {
        // Proceed without audio if browser restricts cross-origin capture
      }
    }
  }

  const combinedStream = new MediaStream(tracks);
  const preferredMime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(
    (m) => MediaRecorder.isTypeSupported(m)
  );
  const recorder = new MediaRecorder(combinedStream, {
    mimeType: preferredMime,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const effectiveStyleConfig: CaptionStyleConfig = {
    ...styleConfig,
    viralMotionPointsEnabled: exportOptions.includeMotionGraphics && styleConfig.viralMotionPointsEnabled,
    showMiniIcons: exportOptions.includeMotionGraphics && styleConfig.showMiniIcons,
    showStepCardCutaways: exportOptions.includeStepCards && styleConfig.showStepCardCutaways,
  };

  const renderFrameAt = (relTime: number) => {
    const activeSeg = captionData.segments.find(
      (s) => relTime >= s.start && relTime <= s.end
    );

    // Subtle dynamic zoom pulse on emphasis words when includeZoomMotion is enabled
    let zoomFactor = 1.0;
    if (exportOptions.includeZoomMotion && activeSeg) {
      const hasHighlight = activeSeg.words.some(
        (wd) => wd.highlight && relTime >= wd.start && relTime <= wd.end + 0.15
      );
      zoomFactor = hasHighlight ? 1.045 : 1.0 + 0.015 * Math.sin(relTime * 1.6);
    }

    // 1. Draw video frame (cover-crop + optional zoom motion) or demo studio backdrop
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoomFactor, zoomFactor);
    ctx.translate(-width / 2, -height / 2);
    if (!isDemoMode && videoEl && videoEl.readyState >= 2) {
      const vw = videoEl.videoWidth || width;
      const vh = videoEl.videoHeight || height;
      const scale = Math.max(width / vw, height / vh);
      const sw = width / scale;
      const sh = height / scale;
      const sx = (vw - sw) / 2;
      const sy = (vh - sh) / 2;
      ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, width, height);
    } else {
      const grad = ctx.createRadialGradient(width * 0.3, height * 0.2, 40, width / 2, height / 2, height);
      grad.addColorStop(0, '#2b1f4e');
      grad.addColorStop(0.5, '#11111c');
      grad.addColorStop(1, '#09090f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    // 2. Subtle bottom vignette (only when captions or step cards are enabled)
    if (exportOptions.includeCaptions || exportOptions.includeStepCards) {
      const vig = ctx.createLinearGradient(0, height * 0.5, 0, height);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, height * 0.5, width, height * 0.5);
    }

    // 3. Draw active step-card cutaway and/or captions
    if (activeSeg) {
      if (effectiveStyleConfig.showStepCardCutaways && activeSeg.is_step_card) {
        drawStepCardFrame(ctx, width, height, activeSeg, relTime, effectiveStyleConfig);
      } else if (exportOptions.includeCaptions) {
        drawCaptionFrame(ctx, width, height, activeSeg, relTime, effectiveStyleConfig);
      }
    }
  };

  const prevPaused = videoEl ? videoEl.paused : true;
  const prevTime = videoEl ? videoEl.currentTime : 0;
  const prevMuted = videoEl ? videoEl.muted : false;

  onProgress(1, 'Preparing render...');

  const webmBlob: Blob = await new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: preferredMime || 'video/webm' }));
    recorder.onerror = () => reject(new Error('MediaRecorder failed during export.'));

    recorder.start(120);

    if (!isDemoMode && videoEl) {
      videoEl.muted = false;
      videoEl.currentTime = clipOffset;
      videoEl.play().catch(() => {});
    }

    const startedAt = performance.now();

    const step = () => {
      const relTime =
        !isDemoMode && videoEl
          ? Math.max(0, videoEl.currentTime - clipOffset)
          : (performance.now() - startedAt) / 1000;

      renderFrameAt(Math.min(safeDuration, relTime));
      const pct = Math.min(92, Math.max(1, Math.round((relTime / safeDuration) * 92)));
      onProgress(pct, `Rendering frames ${pct}%...`);

      const finished =
        relTime >= safeDuration || (!isDemoMode && videoEl && videoEl.ended);

      if (finished) {
        if (!isDemoMode && videoEl) {
          videoEl.pause();
          videoEl.currentTime = prevTime;
          videoEl.muted = prevMuted;
          if (!prevPaused) videoEl.play().catch(() => {});
        }
        setTimeout(() => recorder.stop(), 180);
      } else {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  });

  // Convert recorded WebM to H.264 MP4 via backend ffmpeg if available
  onProgress(95, 'Encoding final MP4...');
  const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'captionflow-reel';
  let downloadBlob = webmBlob;
  let ext = 'webm';

  try {
    const formData = new FormData();
    formData.append('video', webmBlob, `${baseName}.webm`);
    const res = await fetch('/api/convert-mp4', { method: 'POST', body: formData });
    if (res.ok) {
      downloadBlob = await res.blob();
      ext = 'mp4';
    }
  } catch {
    // Fallback to downloading WebM directly
  }

  onProgress(100, 'Download ready!');
  const url = URL.createObjectURL(downloadBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}-burned.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
