import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const CONFIGURED_GEMINI_MODEL = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
const FALLBACK_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];
const RETRY_BACKOFF_MS = [1500, 3000, 6000];
const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
const CLIPS_DIR = path.resolve(UPLOAD_DIR, 'clips');

function getConfiguredModel() {
  return (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
}

function getAvailableModels() {
  const configured = getConfiguredModel();
  return [...new Set([configured, ...FALLBACK_GEMINI_MODELS].filter(Boolean))];
}

function formatModelDisplayName(modelId) {
  if (!modelId) return 'Gemini';
  const known = {
    'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite',
    'gemini-2.5-flash': 'Gemini 2.5 Flash',
    'gemini-2.5-flash-lite': 'Gemini 2.5 Flash-Lite',
    'gemini-2.0-flash': 'Gemini 2.0 Flash',
  };
  if (known[modelId]) return known[modelId];
  return modelId
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

function getErrorStatus(err) {
  const raw = err?.status ?? err?.statusCode ?? err?.code;
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 400 && num < 600) return num;
  if (raw === 'NOT_FOUND') return 404;
  if (raw === 'UNAVAILABLE') return 503;
  if (raw === 'RESOURCE_EXHAUSTED') return 429;
  const details = [err?.message, err?.error?.message, err?.error?.status].filter(Boolean).join(' ');
  if (/\b404\b|not_found|not found/i.test(details)) return 404;
  if (/\b503\b|unavailable|overloaded/i.test(details)) return 503;
  if (/\b429\b|resource_exhausted|rate limit|quota/i.test(details)) return 429;
  return 500;
}

function isModelNotFoundError(err) {
  const status = err?.status ?? err?.statusCode ?? err?.code;
  if (status === 404 || status === '404' || status === 'NOT_FOUND') {
    return true;
  }
  const details = [
    err?.message,
    err?.error?.message,
    err?.error?.status,
    typeof err?.details === 'string' ? err.details : '',
  ]
    .filter(Boolean)
    .join(' ');
  return /\b(404|not_found|not found|is not supported|does not exist|no longer available)\b/i.test(
    details
  );
}

function isTransientRetryableError(err) {
  const status = getErrorStatus(err);
  if (status === 503 || status === 429) return true;
  const details = [err?.message, err?.error?.message, err?.error?.status].filter(Boolean).join(' ');
  return /\b(503|429|unavailable|resource_exhausted|overloaded|try again)\b/i.test(details);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateContentWithFallback(ai, requestParams, preferredModel) {
  const primaryModel = (preferredModel || getConfiguredModel()).trim() || DEFAULT_GEMINI_MODEL;
  const candidates = [...new Set([primaryModel, ...getAvailableModels()])];
  const attempts = [];
  let lastError = null;

  for (const candidate of candidates) {
    for (let retryIdx = 0; retryIdx <= RETRY_BACKOFF_MS.length; retryIdx++) {
      try {
        console.log(
          `[gemini] Attempting model="${candidate}" (attempt ${retryIdx + 1}/${RETRY_BACKOFF_MS.length + 1})`
        );
        const response = await ai.models.generateContent({
          ...requestParams,
          model: candidate,
        });
        const fellBack = candidate !== primaryModel;
        if (fellBack) {
          console.log(
            `[gemini] Succeeded via fallback model="${candidate}" (requested: "${primaryModel}")`
          );
        } else {
          console.log(`[gemini] Succeeded with model="${candidate}" (HTTP 200)`);
        }
        return {
          response,
          modelUsed: candidate,
          requestedModel: primaryModel,
          fellBack,
        };
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        attempts.push(`${candidate} (HTTP ${status})`);
        console.warn(
          `[gemini] Attempt failed — model="${candidate}", status=${status}, message="${err?.message || 'Unknown error'}"`
        );

        // 404 / NOT_FOUND: immediately skip to the next model
        if (isModelNotFoundError(err)) {
          console.warn(`[gemini] Model "${candidate}" returned 404/NOT_FOUND — skipping immediately to next model.`);
          break;
        }

        // 503 / UNAVAILABLE or 429: retry with backoff (1.5s, 3s, 6s) before moving on
        if (isTransientRetryableError(err) && retryIdx < RETRY_BACKOFF_MS.length) {
          const waitMs = RETRY_BACKOFF_MS[retryIdx];
          console.warn(
            `[gemini] Transient error (HTTP ${status}) on "${candidate}" — retrying in ${(waitMs / 1000).toFixed(1)}s...`
          );
          await sleep(waitMs);
          continue;
        }

        // Retries exhausted for transient error -> move to next model
        if (isTransientRetryableError(err)) {
          console.warn(
            `[gemini] Exhausted retries for "${candidate}" (HTTP ${status}) — moving to next model.`
          );
          break;
        }

        // Non-retryable error (e.g., 400/401/403)
        const cleanErr = new Error(
          `Gemini request failed on "${candidate}" (HTTP ${status}): ${err?.message || 'Request rejected.'}`
        );
        cleanErr.status = status;
        cleanErr.code = 'GEMINI_REQUEST_FAILED';
        throw cleanErr;
      }
    }
  }

  const finalStatus = getErrorStatus(lastError);
  const cleanError = new Error(
    `All available Gemini models failed (${attempts.join(', ')}). Please retry in a moment.`
  );
  cleanError.status = finalStatus >= 400 && finalStatus < 600 ? finalStatus : 503;
  cleanError.code = 'ALL_MODELS_UNAVAILABLE';
  throw cleanError;
}

function sanitizeRequestedModel(rawModel) {
  if (typeof rawModel !== 'string') return null;
  const trimmed = rawModel.trim();
  if (!trimmed) return null;
  return trimmed.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80) || null;
}

for (const dir of [UPLOAD_DIR, CLIPS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/api/clips', express.static(CLIPS_DIR, { maxAge: '1h' }));

// Configure Multer for MP4 / MOV / WEBM video uploads (up to 500 MB for long-form videos)
const ALLOWED_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
]);

const ALLOWED_EXTENSIONS = new Set(['.mp4', '.mov', '.webm']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME_TYPES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported video format. Please upload an MP4, MOV, or WEBM file.'));
    }
  },
});

// Shared segment schema matching Section 4 of the specification
const segmentsSchema = {
  type: Type.ARRAY,
  description: 'Ordered list of short punchy caption segments (typically 2-5 words per segment).',
  items: {
    type: Type.OBJECT,
    properties: {
      id: {
        type: Type.INTEGER,
        description: 'Sequential 1-based segment identifier.',
      },
      start: {
        type: Type.NUMBER,
        description: 'Segment start timestamp in seconds.',
      },
      end: {
        type: Type.NUMBER,
        description: 'Segment end timestamp in seconds.',
      },
      transition_in: {
        type: Type.STRING,
        description: 'Entry animation style for this caption segment.',
        enum: ['pop', 'slide', 'typewriter', 'bounce', 'fade', 'none'],
      },
      icon_keyword: {
        type: Type.STRING,
        description:
          'Optional single lowercase icon keyword matching the main topic of this segment (e.g., "calendar", "idea", "work", "camera", "editing", "money", "chart", "filming", "rocket", "clock", "target").',
      },
      is_step_card: {
        type: Type.BOOLEAN,
        description:
          'Optional flag set to true ONLY when this segment introduces a multi-step list, process, or timeline (e.g., "first idea, then filming, then editing").',
      },
      step_items: {
        type: Type.ARRAY,
        description:
          'Optional array of 2-4 concise step badges when is_step_card is true.',
        items: {
          type: Type.OBJECT,
          properties: {
            icon_keyword: {
              type: Type.STRING,
              description: 'Single lowercase icon keyword (e.g., "idea", "work", "filming", "editing", "money", "chart").',
            },
            label: {
              type: Type.STRING,
              description: 'Short lowercase step label (1-2 words max, e.g., "idea", "filming", "editing").',
            },
          },
          required: ['icon_keyword', 'label'],
        },
      },
      words: {
        type: Type.ARRAY,
        description: 'Word-level timestamps and emphasis metadata.',
        items: {
          type: Type.OBJECT,
          properties: {
            word: {
              type: Type.STRING,
              description: 'Single spoken word (uppercase recommended for high-energy videos).',
            },
            start: {
              type: Type.NUMBER,
              description: 'Exact start timestamp of this word in seconds.',
            },
            end: {
              type: Type.NUMBER,
              description: 'Exact end timestamp of this word in seconds.',
            },
            highlight: {
              type: Type.BOOLEAN,
              description: 'True if this is a high-impact emphasis keyword.',
            },
            color: {
              type: Type.STRING,
              description:
                'Hex color for this word (crisp "#FFFFFF" for normal words, vibrant accent hex like "#FFE600", "#00FF85", or "#FF3B30" for highlighted keywords).',
            },
          },
          required: ['word', 'start', 'end', 'highlight', 'color'],
        },
      },
    },
    required: ['id', 'start', 'end', 'transition_in', 'words'],
  },
};

// Option 1: Manual Captioning Schema
const captionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    video_mood: {
      type: Type.STRING,
      description:
        'Overall mood and energy of the video (e.g., energetic, inspirational, calm, dramatic, humorous, educational, bold).',
    },
    recommended_font: {
      type: Type.STRING,
      description:
        'Recommended bold display font matching the mood. Must be one of: "Montserrat ExtraBold", "Anton", "Bebas Neue", "Inter Black".',
      enum: ['Montserrat ExtraBold', 'Anton', 'Bebas Neue', 'Inter Black'],
    },
    default_highlight_color: {
      type: Type.STRING,
      description:
        'Primary vibrant accent hex color matching the video mood (e.g., "#FFE600", "#00FF85", "#FF3B30", "#38BDF8").',
    },
    segments: segmentsSchema,
  },
  required: ['video_mood', 'recommended_font', 'default_highlight_color', 'segments'],
};

// Option 2: Viral Reel Generator Schema (includes top-level viral_clip object)
const viralClipResponseSchema = {
  type: Type.OBJECT,
  properties: {
    video_mood: {
      type: Type.STRING,
      description:
        'Overall mood and energy of the selected viral clip (e.g., energetic, inspirational, calm, dramatic, humorous, educational, bold).',
    },
    recommended_font: {
      type: Type.STRING,
      enum: ['Montserrat ExtraBold', 'Anton', 'Bebas Neue', 'Inter Black'],
    },
    default_highlight_color: {
      type: Type.STRING,
      description: 'Primary vibrant accent hex color (e.g., "#FFE600", "#00FF85", "#FF3B30").',
    },
    viral_clip: {
      type: Type.OBJECT,
      description: 'Single highest-impact self-contained viral segment up to 60 seconds.',
      properties: {
        clip_start: {
          type: Type.NUMBER,
          description: 'Start time of the viral clip in the ORIGINAL source video (in seconds).',
        },
        clip_end: {
          type: Type.NUMBER,
          description:
            'End time of the viral clip in the ORIGINAL source video (in seconds). Duration (clip_end - clip_start) must be <= 60 seconds.',
        },
        viral_title: {
          type: Type.STRING,
          description: 'Short, punchy, scroll-stopping title for the 60s Reel (max ~8 words).',
        },
        hook_reason: {
          type: Type.STRING,
          description: 'Brief explanation of why this moment has the strongest viral hook and retention.',
        },
      },
      required: ['clip_start', 'clip_end', 'viral_title', 'hook_reason'],
    },
    segments: {
      ...segmentsSchema,
      description:
        'Word-level caption segments ONLY for the selected viral clip, with timestamps RELATIVE to the trimmed clip (starting at 0.0 seconds).',
    },
  },
  required: ['video_mood', 'recommended_font', 'default_highlight_color', 'viral_clip', 'segments'],
};

async function checkBinary(command) {
  try {
    await execFileAsync(command, ['--version'], { timeout: 5000 });
    return true;
  } catch {
    try {
      await execFileAsync(command, ['-version'], { timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }
}

async function getToolsStatus() {
  const [ytDlp, ffmpeg, ffprobe] = await Promise.all([
    checkBinary('yt-dlp'),
    checkBinary('ffmpeg'),
    checkBinary('ffprobe'),
  ]);
  return { ytDlp, ffmpeg, ffprobe };
}

function getNormalizedMimeType(filePath, providedMime) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.webm') return 'video/webm';
  return providedMime || 'video/mp4';
}

function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn(`Failed to clean up temp file ${filePath}:`, err.message);
  }
}

function isValidVideoUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function waitForFileActive(ai, fileName, timeoutMs = 240000) {
  const startedAt = Date.now();
  let currentFile = await ai.files.get({ name: fileName });

  while (currentFile.state === 'PROCESSING') {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('Timed out waiting for Gemini File API to process the video.');
    }
    await new Promise((resolve) => setTimeout(resolve, 2500));
    currentFile = await ai.files.get({ name: fileName });
  }

  if (currentFile.state === 'FAILED') {
    throw new Error('Gemini File API failed to process the uploaded video.');
  }

  return currentFile;
}

function getAudioMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.m4a' || ext === '.mp4') return 'audio/mp4';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.ogg' || ext === '.opus') return 'audio/ogg';
  if (ext === '.aac') return 'audio/aac';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.webm') return 'audio/webm';
  return 'audio/mp4';
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseTimestampToSeconds(ts) {
  const cleaned = ts.trim().replace(',', '.');
  const parts = cleaned.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function parseSubtitleToTranscript(rawContent, maxChars = 120000) {
  const blocks = rawContent.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const cues = [];
  let lastLineText = '';

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const firstLine = lines[0];
    if (
      firstLine.startsWith('WEBVTT') ||
      firstLine.startsWith('NOTE') ||
      firstLine.startsWith('Kind:') ||
      firstLine.startsWith('Language:')
    ) {
      continue;
    }

    const timingIdx = lines.findIndex((line) => line.includes('-->'));
    if (timingIdx === -1) continue;

    const timingMatch = lines[timingIdx].match(
      /(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/
    );
    if (!timingMatch) continue;

    const start = parseTimestampToSeconds(timingMatch[1]);
    const end = parseTimestampToSeconds(timingMatch[2]);

    const rawText = lines
      .slice(timingIdx + 1)
      .join(' ')
      .replace(/<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3}>/g, ' ')
      .replace(/<[^>]+>/g, ' ');

    const text = decodeHtmlEntities(rawText).replace(/\s+/g, ' ').trim();
    if (!text) continue;

    // Deduplicate rolling YouTube auto-caption repeats
    if (text === lastLineText) continue;
    if (lastLineText && text.startsWith(lastLineText) && text.length - lastLineText.length < 40) {
      const added = text.slice(lastLineText.length).trim();
      lastLineText = text;
      if (!added) continue;
      cues.push({ start, end, text: added });
      continue;
    }

    lastLineText = text;
    cues.push({ start, end, text });
  }

  if (cues.length === 0) return null;

  let formatted = '';
  for (const cue of cues) {
    const line = `[${cue.start.toFixed(1)}s - ${cue.end.toFixed(1)}s] ${cue.text}\n`;
    if (formatted.length + line.length > maxChars) break;
    formatted += line;
  }

  return {
    text: formatted.trim(),
    cueCount: cues.length,
    totalDurationApprox: cues[cues.length - 1]?.end ?? 0,
  };
}

function findMatchingFiles(outputPrefix, allowedExts = null) {
  const dir = path.dirname(outputPrefix);
  const baseName = path.basename(outputPrefix);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => {
      if (!name.startsWith(`${baseName}.`) || name.endsWith('.part') || name.endsWith('.ytdl')) {
        return false;
      }
      if (!allowedExts) return true;
      return allowedExts.some((ext) => name.toLowerCase().endsWith(ext));
    })
    .map((name) => path.join(dir, name));
}

async function fetchYouTubeTranscriptWithYtDlp(videoUrl, outputPrefix) {
  const outputTemplate = `${outputPrefix}.%(ext)s`;
  const args = [
    '--no-playlist',
    '--no-warnings',
    '--skip-download',
    '--write-sub',
    '--write-auto-sub',
    '--sub-lang',
    'en',
    '--sub-format',
    'vtt/srt/best',
    '-o',
    outputTemplate,
    videoUrl,
  ];

  console.log(`[viral-clip] Fetching lightweight transcript via yt-dlp (skip-download): ${videoUrl}`);
  try {
    await execFileAsync('yt-dlp', args, { timeout: 90000, maxBuffer: 10 * 1024 * 1024 });
  } catch (err) {
    console.warn(`[viral-clip] Subtitle fetch failed (${err.message}). Will check partial files / fallback to audio.`);
  }

  const subFiles = findMatchingFiles(outputPrefix, ['.vtt', '.srt']);
  try {
    if (subFiles.length === 0) return null;
    // Prefer manual English subtitles over auto-generated if multiple files exist
    subFiles.sort((a, b) => a.length - b.length);
    const chosen = subFiles[0];
    const rawContent = fs.readFileSync(chosen, 'utf8');
    const parsed = parseSubtitleToTranscript(rawContent);
    if (!parsed) return null;
    console.log(
      `[viral-clip] Transcript loaded from ${path.basename(chosen)} (${parsed.cueCount} cues, ~${parsed.totalDurationApprox.toFixed(0)}s).`
    );
    return parsed;
  } finally {
    for (const file of subFiles) {
      safeUnlink(file);
    }
  }
}

async function downloadLowBitrateAudioWithYtDlp(videoUrl, outputPrefix) {
  const outputTemplate = `${outputPrefix}.%(ext)s`;
  const args = [
    '--no-playlist',
    '--no-warnings',
    '-f',
    'bestaudio[abr<=64]/bestaudio[abr<=96]/worstaudio[ext=m4a]/bestaudio',
    '-o',
    outputTemplate,
    videoUrl,
  ];

  console.log(`[viral-clip] No transcript found — downloading low-bitrate audio fallback: ${videoUrl}`);
  await execFileAsync('yt-dlp', args, { timeout: 180000, maxBuffer: 10 * 1024 * 1024 });

  const matches = findMatchingFiles(outputPrefix);
  if (matches.length === 0) {
    throw new Error('yt-dlp failed to download the audio stream fallback.');
  }
  return matches[0];
}

async function downloadVideoSectionWithYtDlp(videoUrl, outputPrefix, startSec, endSec) {
  const safeStart = Math.max(0, Number(startSec) || 0);
  const safeEnd = Math.min(safeStart + 60, Math.max(safeStart + 1, Number(endSec) || safeStart + 60));
  const sectionRange = `*${safeStart.toFixed(2)}-${safeEnd.toFixed(2)}`;
  const outputTemplate = `${outputPrefix}.%(ext)s`;

  const args = [
    '--no-playlist',
    '--no-warnings',
    '--download-sections',
    sectionRange,
    '--force-keyframes-at-cuts',
    '-f',
    'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best[ext=mp4]/best',
    '--merge-output-format',
    'mp4',
    '-o',
    outputTemplate,
    videoUrl,
  ];

  console.log(`[viral-clip] Downloading ONLY section ${sectionRange} via yt-dlp --download-sections...`);
  await execFileAsync('yt-dlp', args, { timeout: 240000, maxBuffer: 10 * 1024 * 1024 });

  const mp4Path = `${outputPrefix}.mp4`;
  if (fs.existsSync(mp4Path)) {
    return mp4Path;
  }

  const matches = findMatchingFiles(outputPrefix);
  if (matches.length === 0) {
    throw new Error(`yt-dlp --download-sections finished without producing a clip for ${sectionRange}.`);
  }
  return matches[0];
}

async function getMediaDurationSeconds(filePath) {
  if (!filePath) return null;
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath,
      ],
      { timeout: 10000 }
    );
    const val = parseFloat(stdout.trim());
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

async function getRemoteDurationSeconds(videoUrl) {
  try {
    const { stdout } = await execFileAsync(
      'yt-dlp',
      ['--no-playlist', '--no-warnings', '--print', 'duration', videoUrl],
      { timeout: 15000 }
    );
    const val = parseFloat(stdout.trim().split('\n')[0]);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

async function extractAudioChunk(inputMediaPath, outputAudioPath, startSec, durationSec) {
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      Math.max(0, startSec).toFixed(2),
      '-i',
      inputMediaPath,
      '-t',
      Math.max(1, durationSec).toFixed(2),
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-b:a',
      '48k',
      outputAudioPath,
    ],
    { timeout: 90000, maxBuffer: 5 * 1024 * 1024 }
  );
}

async function transcribeSingleAudioChunk(ai, audioPath, chunkStart, chunkDuration, requestedModel) {
  let uploadedName = null;
  try {
    const uploaded = await ai.files.upload({
      file: audioPath,
      config: { mimeType: 'audio/mp3', displayName: path.basename(audioPath) },
    });
    uploadedName = uploaded.name;
    const active = await waitForFileActive(ai, uploadedName);

    const prompt = [
      `Transcribe EVERY SINGLE SPOKEN WORD from this ${chunkDuration.toFixed(1)}-second audio clip.`,
      'Rules:',
      '1. Start at 0.0s and continue all the way until the very end of the audio — DO NOT stop early or summarize.',
      '2. Split into short punchy segments of 2 to 5 words each.',
      '3. Provide exact word-level start/end timestamps relative to 0.0s of THIS audio clip.',
      '4. Mark high-impact emphasis words with `highlight: true` and vibrant hex colors.',
      '5. Assign `transition_in` and optional `icon_keyword` / `is_step_card` where fitting.',
      '6. Return ONLY valid JSON matching the required schema.',
    ].join('\n');

    const { response, modelUsed } = await generateContentWithFallback(
      ai,
      {
        contents: [
          {
            role: 'user',
            parts: [
              { fileData: { fileUri: active.uri, mimeType: active.mimeType || 'audio/mp3' } },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: captionResponseSchema,
          temperature: 0.15,
          maxOutputTokens: 8192,
        },
      },
      requestedModel
    );

    if (!response.text) return { segments: [], modelUsed };
    const parsed = JSON.parse(response.text);
    const shifted = (parsed.segments || []).map((seg) => ({
      ...seg,
      start: Number((Math.max(0, Number(seg.start) || 0) + chunkStart).toFixed(2)),
      end: Number((Math.max(0, Number(seg.end) || 0) + chunkStart).toFixed(2)),
      words: (seg.words || []).map((w) => ({
        ...w,
        start: Number((Math.max(0, Number(w.start) || 0) + chunkStart).toFixed(2)),
        end: Number((Math.max(0, Number(w.end) || 0) + chunkStart).toFixed(2)),
      })),
    }));
    return { segments: shifted, modelUsed, meta: parsed };
  } finally {
    if (uploadedName) {
      ai.files.delete({ name: uploadedName }).catch(() => {});
    }
  }
}

async function transcribeFinalClipWithChunks(ai, clipVideoPath, clipDuration, requestedModel) {
  const safeDur = Math.max(1, Number(clipDuration) || 60);
  const chunks = [];
  if (safeDur <= 24) {
    chunks.push({ start: 0, dur: safeDur });
  } else {
    // 3 overlapping ~22s windows: 0-22, 20-42, 40-end
    for (let s = 0; s < safeDur - 1; s += 20) {
      const end = Math.min(safeDur, s + 22);
      chunks.push({ start: s, dur: Math.max(1, end - s) });
      if (end >= safeDur) break;
    }
  }

  console.log(
    `[viral-clip] Re-transcribing FINAL ${safeDur.toFixed(1)}s clip audio in ${chunks.length} overlapping chunk(s)...`
  );

  const merged = [];
  let lastModel = requestedModel;

  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    const tmpAudio = path.join(UPLOAD_DIR, `final-chunk-${Date.now()}-${i}.mp3`);
    try {
      await extractAudioChunk(clipVideoPath, tmpAudio, ch.start, ch.dur);
      const { segments, modelUsed } = await transcribeSingleAudioChunk(
        ai,
        tmpAudio,
        ch.start,
        ch.dur,
        requestedModel
      );
      lastModel = modelUsed || lastModel;
      for (const seg of segments) {
        const mid = (seg.start + seg.end) / 2;
        const dup = merged.some((existing) => mid >= existing.start - 0.15 && mid <= existing.end + 0.15);
        if (!dup && seg.words && seg.words.length > 0) {
          merged.push(seg);
        }
      }
    } catch (err) {
      console.warn(`[viral-clip] Chunk ${i + 1} (${ch.start}s) failed: ${err.message}`);
    } finally {
      safeUnlink(tmpAudio);
    }
  }

  merged.sort((a, b) => a.start - b.start);

  // Tail coverage validation: if last caption ends > 3s before clip end, transcribe tail
  const lastEnd = merged.length > 0 ? merged[merged.length - 1].end : 0;
  if (safeDur - lastEnd > 3 && safeDur - lastEnd >= 1.5) {
    const tailStart = Math.max(0, lastEnd - 0.5);
    const tailDur = safeDur - tailStart;
    const tailAudio = path.join(UPLOAD_DIR, `final-tail-${Date.now()}.mp3`);
    try {
      console.log(
        `[viral-clip] Tail gap detected (lastEnd=${lastEnd.toFixed(1)}s vs duration=${safeDur.toFixed(1)}s). Transcribing tail...`
      );
      await extractAudioChunk(clipVideoPath, tailAudio, tailStart, tailDur);
      const { segments: tailSegs } = await transcribeSingleAudioChunk(
        ai,
        tailAudio,
        tailStart,
        tailDur,
        requestedModel
      );
      for (const seg of tailSegs) {
        const mid = (seg.start + seg.end) / 2;
        const dup = merged.some((existing) => mid >= existing.start - 0.15 && mid <= existing.end + 0.15);
        if (!dup && seg.words && seg.words.length > 0) {
          merged.push(seg);
        }
      }
      merged.sort((a, b) => a.start - b.start);
    } catch (err) {
      console.warn(`[viral-clip] Tail retry failed: ${err.message}`);
    } finally {
      safeUnlink(tailAudio);
    }
  }

  return {
    segments: merged.map((seg, idx) => ({ ...seg, id: idx + 1 })),
    modelUsed: lastModel,
  };
}

async function trimAndCropToVertical(inputPath, outputPath, startSec, endSec, smartZoom = 1.12) {
  const safeStart = Math.max(0, Number(startSec) || 0);
  const rawDuration = Number(endSec) - safeStart;
  const safeDuration = Math.max(1, Math.min(60, Number.isFinite(rawDuration) ? rawDuration : 60));
  const zoom = Math.max(1.0, Math.min(1.35, Number(smartZoom) || 1.12));

  // Center-crop to exact 9:16 with Smart Safe Crop / Zoom (default 1.12x) to trim corner watermarks
  const cropFilter = `crop='trunc(min(iw,ih*9/16)/${zoom.toFixed(2)}/2)*2':'trunc(min(ih,iw*16/9)/${zoom.toFixed(2)}/2)*2',scale=1080:1920`;

  const args = [
    '-y',
    '-ss',
    safeStart.toFixed(3),
    '-i',
    inputPath,
    '-t',
    safeDuration.toFixed(3),
    '-vf',
    cropFilter,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '22',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    outputPath,
  ];

  console.log(
    `[viral-clip] Trimming & cropping with ffmpeg: start=${safeStart.toFixed(2)}s duration=${safeDuration.toFixed(2)}s -> ${path.basename(outputPath)}`
  );
  await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 10 * 1024 * 1024 });
}

function getApiKeyOrThrow() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Copy .env.example to .env and add your Gemini API key.'
    );
    err.status = 500;
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  return apiKey;
}

app.get('/api/health', async (_req, res) => {
  const tools = await getToolsStatus();
  const activeModel = getConfiguredModel();
  res.json({
    ok: true,
    apiKeyConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
    ),
    model: activeModel,
    modelDisplayName: formatModelDisplayName(activeModel),
    availableModels: getAvailableModels().map((id) => ({
      id,
      label: formatModelDisplayName(id),
    })),
    tools,
  });
});

// Option 1: Manual Video Captioning
app.post('/api/analyze', upload.single('video'), async (req, res) => {
  const localPath = req.file?.path;
  let uploadedFileName = null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file was provided.' });
    }

    const apiKey = getApiKeyOrThrow();
    const ai = new GoogleGenAI({ apiKey });
    const mimeType = getNormalizedMimeType(localPath, req.file.mimetype);

    console.log(
      `[analyze] Uploading "${req.file.originalname}" (${(req.file.size / 1024 / 1024).toFixed(2)} MB, ${mimeType}) to Gemini File API...`
    );

    const uploadedFile = await ai.files.upload({
      file: localPath,
      config: {
        mimeType,
        displayName: req.file.originalname,
      },
    });

    uploadedFileName = uploadedFile.name;
    const activeFile = await waitForFileActive(ai, uploadedFileName);

    const prompt = [
      'Analyze both the audio speech and visual context of this video.',
      'Produce viral, short-form, high-retention captions with accurate word-level timestamps.',
      'Rules:',
      '1. Split the spoken transcript into short, punchy segments of 2 to 5 words each so they fit cleanly on a 9:16 vertical screen.',
      '2. Provide exact word-level start and end timestamps in seconds (floating point, monotonically increasing, never overlapping).',
      '3. Detect the speaker tone, emotion, and visual energy to set `video_mood`, `recommended_font`, and `default_highlight_color`.',
      '4. Mark high-impact keywords, numbers, verbs, and emotional words with `highlight: true` and assign vibrant hex colors (e.g., "#FFE600", "#00FF85", "#FF3B30", "#38BDF8"). Leave ordinary words as `highlight: false` with `"#FFFFFF"`.',
      '5. Assign a fitting `transition_in` animation per segment ("pop", "slide", "typewriter", "bounce", "fade", or "none").',
      '6. If the video has no speech, return an empty `segments` array while still describing `video_mood`, `recommended_font`, and `default_highlight_color`.',
      '7. Return ONLY valid JSON matching the required schema.',
    ].join('\n');

    const requestedModel = sanitizeRequestedModel(req.body?.model) || getConfiguredModel();
    const { response, modelUsed, fellBack } = await generateContentWithFallback(
      ai,
      {
        contents: [
          {
            role: 'user',
            parts: [
              {
                fileData: {
                  fileUri: activeFile.uri,
                  mimeType: activeFile.mimeType || mimeType,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: captionResponseSchema,
          temperature: 0.2,
          maxOutputTokens: 8192,
        },
      },
      requestedModel
    );

    if (!response.text) {
      throw new Error('Gemini returned an empty response.');
    }

    const parsed = JSON.parse(response.text);
    console.log(
      `[analyze] Done (${modelUsed}). Mood="${parsed.video_mood}", segments=${parsed.segments?.length ?? 0}`
    );

    ai.files.delete({ name: uploadedFileName }).catch(() => {});
    return res.json({
      ...parsed,
      model_used: modelUsed,
      model_display_name: formatModelDisplayName(modelUsed),
      requested_model: requestedModel,
      model_fell_back: fellBack,
    });
  } catch (err) {
    console.error('[analyze] Error:', err);
    if (uploadedFileName && process.env.GEMINI_API_KEY) {
      new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).files
        .delete({ name: uploadedFileName })
        .catch(() => {});
    }
    return res.status(err.status || 500).json({
      error: err.message || 'Failed to analyze video with Gemini API.',
      code: err.code,
    });
  } finally {
    safeUnlink(localPath);
  }
});

// Option 2: AI Viral Reel Generator (optimized transcript-first URL workflow OR long-form video upload)
app.post('/api/viral-clip', upload.single('video'), async (req, res) => {
  let sourcePath = req.file?.path || null;
  let audioTempPath = null;
  let sectionTempPath = null;
  let uploadedFileName = null;
  const tools = await getToolsStatus();

  try {
    const apiKey = getApiKeyOrThrow();
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';

    if (!sourcePath && !rawUrl) {
      return res.status(400).json({
        error: 'Please provide either a video URL or upload a long-form video file.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const requestedModel = sanitizeRequestedModel(req.body?.model) || getConfiguredModel();
    let analysisMode = 'video';
    let userParts = [];
    let isRemoteUrl = false;

    const viralPromptBase = [
      'Your task:',
      '1. Identify the SINGLE highest-impact, continuous viral segment that is **45 to 60 seconds long** (target **60 seconds**, NEVER return a tiny 10s–20s clip!) unless the entire source video itself is shorter than 60 seconds.',
      '2. Return `viral_clip` with:',
      '   - `clip_start`: exact start time in seconds in the ORIGINAL source video.',
      '   - `clip_end`: exact end time in seconds in the ORIGINAL source video. MUST satisfy `45 <= (clip_end - clip_start) <= 60` when the source video is at least 60s long.',
      '   - `viral_title`: a punchy, scroll-stopping title for this 9:16 Reel.',
      '   - `hook_reason`: a short sentence explaining why this moment will retain viewers.',
      '3. Transcribe ALL speech inside that selected 45–60s viral clip window into short, punchy `segments` (2 to 5 words per segment).',
      '4. CRITICAL: All `segments[].start`, `segments[].end`, and `words[].start` / `words[].end` timestamps MUST be RELATIVE TO THE TRIMMED CLIP starting at 0.0 seconds (i.e. subtract `clip_start` from every timestamp).',
      '5. Mark high-impact keywords with `highlight: true` and vibrant hex colors (`#FFE600`, `#00FF85`, `#FF3B30`, `#38BDF8`), keeping normal words `#FFFFFF`.',
      '6. Assign fitting `transition_in` cues ("pop", "slide", "typewriter", "bounce", "fade", or "none") — prefer "pop" and "bounce" for energetic hooks.',
      '7. Optionally include `icon_keyword` (e.g., "calendar", "idea", "work", "camera", "editing", "money", "chart") for key moments, and `is_step_card: true` + `step_items` when a segment lists multiple steps.',
      '8. Return ONLY valid JSON matching the required schema.',
    ].join('\n');

    let sourceDuration = null;

    if (!sourcePath && rawUrl) {
      isRemoteUrl = true;
      if (!isValidVideoUrl(rawUrl)) {
        return res.status(400).json({
          error: 'Invalid URL. Please enter a valid http:// or https:// video link.',
        });
      }
      if (!tools.ytDlp) {
        return res.status(503).json({
          error:
            'yt-dlp is not installed on the server. Install it (e.g. `winget install yt-dlp.yt-dlp` and `winget install Gyan.FFmpeg`) or upload a long-form video file directly.',
          code: 'YTDLP_MISSING',
          tools,
        });
      }

      const workPrefix = path.join(UPLOAD_DIR, `yt-${Date.now()}-${Math.round(Math.random() * 1e6)}`);

      // Step 1: Lightweight transcript-first analysis (NO video download!)
      const [transcript, remoteDuration] = await Promise.all([
        fetchYouTubeTranscriptWithYtDlp(rawUrl, `${workPrefix}-sub`),
        getRemoteDurationSeconds(rawUrl),
      ]);
      sourceDuration = remoteDuration || (transcript?.totalDurationApprox || null);

      if (transcript && transcript.text) {
        analysisMode = 'transcript';
        console.log(
          `[viral-clip] Sending lightweight transcript (${transcript.text.length} chars) to Gemini instead of downloading video.`
        );
        userParts = [
          {
            text: [
              'Analyze this timestamped video transcript as a viral short-form video editor.',
              'Each line is formatted as `[startSec - endSec] spoken text` from the original video.',
              viralPromptBase,
              '',
              '--- TRANSCRIPT ---',
              transcript.text,
              '--- END TRANSCRIPT ---',
            ].join('\n'),
          },
        ];
      } else {
        // Fallback: Download ONLY low-bitrate audio stream (still avoids downloading full HD video)
        analysisMode = 'audio-fallback';
        audioTempPath = await downloadLowBitrateAudioWithYtDlp(rawUrl, `${workPrefix}-audio`);
        const audioMime = getAudioMimeType(audioTempPath);
        const audioSizeMb = fs.statSync(audioTempPath).size / 1024 / 1024;
        console.log(
          `[viral-clip] Uploading lightweight audio (${audioSizeMb.toFixed(2)} MB, ${audioMime}) to Gemini File API...`
        );

        const uploadedAudio = await ai.files.upload({
          file: audioTempPath,
          config: { mimeType: audioMime, displayName: path.basename(audioTempPath) },
        });
        uploadedFileName = uploadedAudio.name;
        const activeAudio = await waitForFileActive(ai, uploadedFileName);

        userParts = [
          {
            fileData: {
              fileUri: activeAudio.uri,
              mimeType: activeAudio.mimeType || audioMime,
            },
          },
          {
            text: [
              'Analyze this full audio track (speech, tone, pacing, and energy) as a viral short-form video editor.',
              viralPromptBase,
            ].join('\n'),
          },
        ];
      }
    } else {
      // Direct local file upload workflow
      const displayName = req.file?.originalname || 'uploaded-video.mp4';
      const mimeType = getNormalizedMimeType(sourcePath, req.file?.mimetype);
      const sizeMb = fs.statSync(sourcePath).size / 1024 / 1024;
      if (tools.ffprobe) {
        sourceDuration = await getMediaDurationSeconds(sourcePath);
      }

      console.log(
        `[viral-clip] Uploading "${displayName}" (${sizeMb.toFixed(2)} MB, ${mimeType}) to Gemini File API...`
      );

      const uploadedFile = await ai.files.upload({
        file: sourcePath,
        config: { mimeType, displayName },
      });

      uploadedFileName = uploadedFile.name;
      const activeFile = await waitForFileActive(ai, uploadedFileName);

      userParts = [
        {
          fileData: {
            fileUri: activeFile.uri,
            mimeType: activeFile.mimeType || mimeType,
          },
        },
        {
          text: [
            'Analyze this entire video (both audio speech and visual context) as a viral short-form video editor.',
            viralPromptBase,
          ].join('\n'),
        },
      ];
    }

    const { response, modelUsed, fellBack } = await generateContentWithFallback(
      ai,
      {
        contents: [
          {
            role: 'user',
            parts: userParts,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: viralClipResponseSchema,
          temperature: 0.25,
          maxOutputTokens: 8192,
        },
      },
      requestedModel
    );

    if (!response.text) {
      throw new Error('Gemini returned an empty response.');
    }

    const parsed = JSON.parse(response.text);
    let clipStart = Math.max(0, Number(parsed.viral_clip?.clip_start) || 0);
    let clipEnd = Number(parsed.viral_clip?.clip_end) || clipStart + 60;

    // Enforce 45–60s target duration when source video is >= 60s
    if (sourceDuration && sourceDuration > 0) {
      if (sourceDuration >= 60) {
        if (clipEnd - clipStart < 45) {
          clipEnd = Math.min(sourceDuration, clipStart + 60);
        }
        if (clipStart + 60 > sourceDuration && clipEnd - clipStart < 45) {
          clipStart = Math.max(0, sourceDuration - 60);
          clipEnd = sourceDuration;
        } else if (clipStart + 60 > sourceDuration) {
          clipStart = Math.max(0, sourceDuration - 60);
          clipEnd = Math.min(sourceDuration, clipStart + 60);
        }
      } else {
        // Entire source video is shorter than 60s
        clipStart = Math.max(0, Math.min(clipStart, Math.max(0, sourceDuration - 1)));
        clipEnd = Math.min(sourceDuration, Math.max(clipStart + 1, clipEnd));
      }
    } else if (clipEnd - clipStart < 45) {
      // Unknown source duration: still expand to target 60s
      clipEnd = clipStart + 60;
    }

    clipEnd = Math.min(clipStart + 60, Math.max(clipStart + 1, clipEnd));
    const clipDuration = Math.max(1, Math.min(60, clipEnd - clipStart));
    console.log(
      `[viral-clip] Final enforced window: ${clipStart.toFixed(2)}s - ${clipEnd.toFixed(2)}s (duration=${clipDuration.toFixed(2)}s, sourceDuration=${sourceDuration ? sourceDuration.toFixed(1) + 's' : 'unknown'})`
    );

    parsed.viral_clip = {
      ...parsed.viral_clip,
      clip_start: Number(clipStart.toFixed(2)),
      clip_end: Number(clipEnd.toFixed(2)),
    };

    let clipUrl = null;
    let trimmedByFfmpeg = false;

    if (tools.ffmpeg) {
      const clipFileName = `reel-${Date.now()}-${Math.round(Math.random() * 1e6)}.mp4`;
      const clipOutputPath = path.join(CLIPS_DIR, clipFileName);

      if (isRemoteUrl) {
        // Step 3: Download ONLY the winning <=60s section in good quality, then crop to 9:16
        const sectionPrefix = path.join(
          UPLOAD_DIR,
          `section-${Date.now()}-${Math.round(Math.random() * 1e6)}`
        );
        sectionTempPath = await downloadVideoSectionWithYtDlp(
          rawUrl,
          sectionPrefix,
          clipStart,
          clipEnd
        );
        await trimAndCropToVertical(sectionTempPath, clipOutputPath, 0, clipDuration);
      } else {
        await trimAndCropToVertical(sourcePath, clipOutputPath, clipStart, clipEnd);
      }

      clipUrl = `/api/clips/${clipFileName}`;
      trimmedByFfmpeg = true;

      // Always re-transcribe directly from the FINAL cropped 60s clip's audio track (0.0s -> end)
      try {
        const actualDur = (await getMediaDurationSeconds(clipOutputPath)) || clipDuration;
        const synced = await transcribeFinalClipWithChunks(
          ai,
          clipOutputPath,
          actualDur,
          requestedModel
        );
        if (synced.segments && synced.segments.length > 0) {
          parsed.segments = synced.segments;
          console.log(
            `[viral-clip] Synced final-clip captions: ${synced.segments.length} segments covering up to ${synced.segments[synced.segments.length - 1].end.toFixed(1)}s / ${actualDur.toFixed(1)}s`
          );
        }
      } catch (syncErr) {
        console.warn(`[viral-clip] Final-clip re-sync failed, keeping initial segments: ${syncErr.message}`);
      }
    } else {
      console.warn(
        '[viral-clip] ffmpeg not found — skipping --download-sections / cropping and returning clip metadata.'
      );
    }

    if (uploadedFileName) {
      ai.files.delete({ name: uploadedFileName }).catch(() => {});
    }

    console.log(
      `[viral-clip] Done (mode=${analysisMode}, model=${modelUsed}). Clip: ${parsed.viral_clip.clip_start}s-${parsed.viral_clip.clip_end}s`
    );

    return res.json({
      ...parsed,
      clip_url: clipUrl,
      trimmed_by_ffmpeg: trimmedByFfmpeg,
      analysis_mode: analysisMode,
      model_used: modelUsed,
      model_display_name: formatModelDisplayName(modelUsed),
      requested_model: requestedModel,
      model_fell_back: fellBack,
      tools,
    });
  } catch (err) {
    console.error('[viral-clip] Error:', err);
    if (uploadedFileName && process.env.GEMINI_API_KEY) {
      new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).files
        .delete({ name: uploadedFileName })
        .catch(() => {});
    }
    return res.status(err.status || 500).json({
      error: err.message || 'Failed to generate viral clip.',
      code: err.code,
      tools,
    });
  } finally {
    safeUnlink(sourcePath);
    safeUnlink(audioTempPath);
    safeUnlink(sectionTempPath);
  }
});

// Option 3: Convert browser-rendered WebM (with burned-in captions, icons & step cards) into H.264 MP4
app.post('/api/convert-mp4', upload.single('video'), async (req, res) => {
  const inputPath = req.file?.path;
  let outputPath = null;
  try {
    if (!inputPath) {
      return res.status(400).json({ error: 'No rendered video file uploaded.' });
    }
    const tools = await getToolsStatus();
    if (!tools.ffmpeg) {
      return res.status(503).json({
        error: 'ffmpeg is not installed on the server.',
        code: 'FFMPEG_MISSING',
      });
    }

    outputPath = path.join(CLIPS_DIR, `burned-${Date.now()}-${Math.round(Math.random() * 1e6)}.mp4`);
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        inputPath,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '21',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      { timeout: 300000, maxBuffer: 10 * 1024 * 1024 }
    );

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', 'attachment; filename="viral-reel-burned-in.mp4"');
    const stream = fs.createReadStream(outputPath);
    stream.on('close', () => {
      safeUnlink(outputPath);
    });
    stream.pipe(res);
  } catch (err) {
    console.error('[convert-mp4] Error:', err);
    safeUnlink(outputPath);
    if (!res.headersSent) {
      return res.status(500).json({ error: err.message || 'Failed to convert video to MP4.' });
    }
  } finally {
    safeUnlink(inputPath);
  }
});

// Express error handler for Multer & unexpected errors
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  return res.status(400).json({ error: err.message || 'Request failed.' });
});

app.listen(PORT, async () => {
  const tools = await getToolsStatus();
  console.log(`AI Video Caption backend v2.0 running on http://localhost:${PORT}`);
  console.log(`Primary Gemini model: ${CONFIGURED_GEMINI_MODEL}`);
  console.log(`Fallback model chain: ${getAvailableModels().join(' -> ')}`);
  console.log(
    `Tools — yt-dlp: ${tools.ytDlp ? 'OK' : 'MISSING'}, ffmpeg: ${tools.ffmpeg ? 'OK' : 'MISSING'}`
  );
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.warn('Warning: GEMINI_API_KEY is not set. Add it to .env to enable live video analysis.');
  }
});
