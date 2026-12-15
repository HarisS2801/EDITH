# EDITH Setup & Deployment Guide

## 1. Prerequisites

- **Node.js** >= 20 (tested with Node 24) and **npm** >= 10
- A **Google Cloud Project** with billing enabled and the following APIs enabled:
  - Cloud Speech-to-Text API (`speech.googleapis.com`)
  - Cloud Translation API (`translate.googleapis.com`)
  - Cloud Text-to-Speech API (`texttospeech.googleapis.com`)
- A **Service Account** JSON key with roles:
  - `roles/cloudspeech.user` (or `roles/editor` in dev)
  - `roles/cloudtranslate.user`
  - Service account usage for Cloud TTS (no special read-only role needed beyond project access / `roles/serviceusage.serviceUsageConsumer`)
- A **Gemini API Key** from Google AI Studio (`GEMINI_API_KEY`)

## 2. Local Development Setup

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy environment configuration
cp .env.example .env
```

Edit `.env`:
- To test immediately **without** cloud credentials, keep `EDITH_MOCK_MODE=true`.
- To run **live** AI services, set `EDITH_MOCK_MODE=false` and configure `GOOGLE_CLOUD_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_TRANSLATION_PROJECT_ID`, and `GEMINI_API_KEY`.

### Run Phase 2 API Validation
```bash
npm run validate:apis
```
This probes STT v2 (`si-LK` / `chirp_2` in `asia-southeast1`), Translation v3 (`si` → `ta`), Gemini (`gemini-2.5-flash`), and TTS (`ta-IN` `listVoices` + synthesis) independently before running the full pipeline.

### Start Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend REST + WebSocket: `http://localhost:8080`

## 3. Production Build & Deployment

```bash
# Build shared types, server, and static frontend bundle
npm run build

# Start production server (serves API, WebSocket, and built web assets if configured)
npm start
```

### Deployment Checklist
1. Terminate TLS (`HTTPS` / `WSS`) at your reverse proxy (Nginx, Caddy, Cloud Run, or Fly.io) — browser `getUserMedia` microphone access **requires HTTPS** outside `localhost`.
2. Mount `GOOGLE_APPLICATION_CREDENTIALS` via a secret manager (e.g., GCP Secret Manager or Cloud Run IAM Workload Identity) rather than baking key files into container images.
3. Set `EDITH_MOCK_MODE=false`, `NODE_ENV=production`, and restrict `CORS_ORIGIN` and `WS_ALLOWED_ORIGINS` to your production domain.

## 4. Future Mobile Development (Android & iOS)

EDITH's backend and `@edith/shared` protocol are intentionally decoupled from browser DOM APIs:
1. Capture 16 kHz mono PCM audio natively (Android `AudioRecord` / iOS `AVAudioEngine`) with on-device VAD.
2. Connect via native WebSocket (`wss://your-edith-domain/ws`) using the exact `ClientWsEvent` JSON schema.
3. Queue incoming `audio.ready` base64 MP3 payloads in a native audio player (`ExoPlayer` / `AVAudioPlayer`) routed to Bluetooth/wired earphones (`AUDIO_COMMUNICATION` / `AVAudioSessionCategoryPlayAndRecord`).
