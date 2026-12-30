# AI Video Caption & Dynamic Editing App (CaptionFlow AI)

<p align="left">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0a0a0f" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Gemini%20API-Multimodal-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini API" />
  <img src="https://img.shields.io/badge/FFmpeg-H.264%20%2F%20AAC-007808?style=flat-square&logo=ffmpeg&logoColor=white" alt="FFmpeg" />
  <img src="https://img.shields.io/badge/yt--dlp-Transcript%20%26%20Clip-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="yt-dlp" />
</p>

Turn raw videos or YouTube links into **high-retention 9:16 vertical Reels/Shorts/TikToks** with AI-powered word-level captions, mixed-weight **Viral Motion Points** typography, floating keyword icons, and animated editorial step-card overlays — all burned directly into a downloadable MP4.

> **Status:** Actively developed — more updates and pro editing features are coming soon!

---

## App Preview / Screenshots

### Home & Dual-Mode Upload Studio
![CaptionFlow AI Home Screen](./screenshots/home.png)
*Choose between Manual Captioning or URL / Long Video → 60s Viral Reel with live backend, tool status, and Gemini model controls.*

---

## Key Features

- **Manual Upload + AI Captions:** Upload `.mp4`, `.mov`, or `.webm` videos. Gemini transcribes word-level timestamps, highlights key phrases, detects video mood, and styles dynamic captions automatically.
- **URL / Long Video → 60s Viral Reel:** Paste a YouTube link or upload a long-form video. Uses a lightweight **transcript-first** `yt-dlp` workflow (with low-bitrate audio fallback), picks a strong **45–60s** viral segment, crops cleanly to `9:16` (`1080×1920` with smart safe zoom), and **re-transcribes the final clip audio** in overlapping chunks for accurate sync.
- **Mixed-Weight Motion Graphics & Step Cards:** Apply the **Viral Motion Points** preset with small/light filler words + large extra-bold keywords, animated floating Lucide keyword icons, and **Translucent Overlay** (speaker visible) or **Solid Full-Screen** animated step-card cutaways.
- **Pre-Render Export Options:** Choose what to burn into your final MP4 before rendering (**Clean Montage**, **Captions Only**, or **Full Pro Viral**), with individual toggles for captions, motion graphics, step cards, and zoom pulses, plus live progress tracking and synced audio.
- **Flexible Gemini Model Selection:** Automatic model fallback on `404/NOT_FOUND`, exponential backoff retries on `503`/`429`, and a live model selector dropdown in the header.

---

## Prerequisites

- **Node.js** (v18+ recommended)
- **`yt-dlp`** and **`ffmpeg`** (for YouTube URL downloads, 9:16 cropping, final-clip audio sync, and H.264 MP4 encoding)
  - On Windows (PowerShell):
    ```powershell
    winget install yt-dlp.yt-dlp Gyan.FFmpeg
    ```

---

## Getting Started

1. **Clone the repository & install dependencies**
   ```bash
   git clone https://github.com/soysahd/AI-Video-Caption-Dynamic-Editing.git
   cd AI-Video-Caption-Dynamic-Editing
   npm install
   ```

2. **Configure your Gemini API key**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
     *(On Windows PowerShell: `Copy-Item .env.example .env`)*
   - Open `.env` and add your own API key from [Google AI Studio](https://aistudio.google.com/app/apikey):
     ```env
     GEMINI_API_KEY=your_gemini_api_key_here
     PORT=3001
     GEMINI_MODEL=gemini-2.5-flash
     ```

3. **Run the app**
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** in your browser.
