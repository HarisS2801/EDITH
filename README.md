# EDITH — Real-Time Sinhala to Batticaloa Tamil Voice Interpreter

> **Understand Sinhala. Hear it in Tamil.**

EDITH is a production-minded personal voice interpreter web application designed for Tamil-speaking people living in Sinhala-speaking environments. It listens to nearby Sinhala speech (`si-LK`), translates the meaning into natural **Batticaloa Town conversational Tamil**, and speaks it in order through the user's earphones.

## Architecture Overview

- **Frontend (`apps/web`)**: React, Vite, TypeScript, Tailwind CSS, Framer Motion, Web Audio API (`16 kHz` PCM capture, RMS VAD segmentation, live waveform visualizer, ordered playback queue).
- **Backend (`apps/server`)**: Node.js, Express, TypeScript, WebSockets (`ws`), Zod validation, rate limiting, modular AI provider abstractions:
  - **Speech Recognition**: Google Cloud Speech-to-Text V2 (`si-LK`, `chirp_2` regional endpoint with automatic VAD-segment fallback)
  - **Translation**: Google Cloud Translation v3 (`si` → `ta`)
  - **Dialect Adaptation**: Gemini API (`@google/genai`, `gemini-2.5-flash`) with configurable Batticaloa Town Tamil glossary & native-validation workflow
  - **Text-to-Speech**: Google Cloud Text-to-Speech (`ta-IN` WaveNet / Chirp3-HD / Standard)
- **Shared Contracts (`packages/shared`)**: End-to-end TypeScript types for REST APIs and WebSocket events.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. By default `EDITH_MOCK_MODE=true` is enabled in `.env.example` so you can explore the full interface, simulated live waveform, ordered audio playback, settings, and dialect correction tools before adding Google Cloud / Gemini credentials.

## Documentation

- [Architecture](docs/architecture.md)
- [API & WebSocket Specification](docs/api-specification.md)
- [Setup & Deployment Guide](docs/setup-guide.md)
- [Testing & Validation Plan](docs/testing-plan.md)
