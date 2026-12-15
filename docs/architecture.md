# EDITH Architecture

**Product tagline:** Understand Sinhala. Hear it in Tamil.

EDITH is a low-latency personal voice interpreter designed for Tamil-speaking users in Sinhala-speaking environments, translating nearby Sinhala speech (`si-LK`) into natural **Batticaloa Town conversational Tamil** and delivering spoken audio through earphones.

## 1. End-to-End Processing Pipeline

```
Microphone (Web Audio API, 16 kHz mono LINEAR16)
  → Client VAD & Pre-roll Segmentation (AudioCaptureService + VoiceActivityDetectionService)
  → WebSocket (`audio.segment` with `sessionId` + monotonic `sequenceNumber`)
  → Server VAD Energy Gate (filters silence/noise before paid cloud calls)
  → Sinhala Speech Recognition (`SpeechRecognitionService` — Google Cloud STT v2 `chirp_2` / `si-LK` at `asia-southeast1-speech.googleapis.com`)
  → Sinhala-to-Tamil Translation (`TranslationService` — Google Cloud Translation v3 `si` → `ta`)
  → Batticaloa Town Dialect Adaptation (`BatticaloaDialectAdapterService` — Gemini `gemini-2.5-flash` + configurable glossary & validated examples)
  → Tamil Text-to-Speech (`TextToSpeechService` — Google Cloud TTS `ta-IN` WaveNet / Chirp3-HD / Standard)
  → WebSocket (`transcript.final`, `translation.completed`, `audio.ready`)
  → Ordered Playback Queue (`AudioPlaybackQueueService` — strict `sequenceNumber` ordering, zero overlap)
  → Live Transcript & Translation UI
```

## 2. Backend Service Boundaries & Provider Abstraction

All AI integrations live exclusively on the Node.js/Express backend (`apps/server`) behind TypeScript interfaces in `apps/server/src/services/interfaces.ts`:

| Service | Responsibility | Default Provider | Replaceable Interface |
| :--- | :--- | :--- | :--- |
| `AudioCaptureService` | Client microphone capture, downsampling to 16 kHz PCM | Web Audio API (`apps/web`) | Browser / React Native bridge |
| `VoiceActivityDetectionService` | RMS energy + hangover segmentation + silence rejection | Client + Server RMS VAD | Silero VAD / WebRTC VAD |
| `SpeechRecognitionService` | Sinhala (`si-LK`) transcription | Google Cloud STT v2 (`chirp_2`) | `ISpeechRecognitionProvider` |
| `TranslationService` | Meaning-preserving `si` → `ta` translation | Google Cloud Translation v3 | `ITranslationProvider` |
| `BatticaloaDialectAdapterService` | Formal Tamil → Batticaloa Town conversational Tamil | Gemini (`gemini-2.5-flash`) + JSON glossary | `IDialectAdapterProvider` |
| `TextToSpeechService` | Tamil audio synthesis (`audio/mp3` or `LINEAR16`) | Google Cloud TTS (`ta-IN`) | `ITextToSpeechProvider` |
| `AudioPlaybackQueueService` | Sequence-ordered segment buffering & non-overlapping playback | `AudioPlaybackQueue` (server + client) | Native mobile audio queue |
| `SessionService` | In-memory session lifecycle, per-session sequence tracking, privacy guarantees | `SessionService` | Redis-backed session store |

## 3. Verified API Capabilities & Constraints

1. **Google Cloud Speech-to-Text V2 (`si-LK`)**:
   - Sinhala (`si-LK`) is supported in STT V2 by `chirp` and `chirp_2` on regional endpoints (such as `asia-southeast1-speech.googleapis.com`), **not** the `global` endpoint.
   - Streaming recognition (`StreamingRecognize`) availability for `si-LK` on Chirp models is constrained and can vary by region/model rollout. Therefore, EDITH defaults to `GOOGLE_STT_MODE=auto`: VAD slices natural speech pauses (650 ms silence hangover, max 9 s cap) into clean short audio segments and submits them via V2 unary `recognize`, while supporting capability probing for streaming.
2. **Google Cloud Translation v3 (`si` → `ta`)**:
   - Uses `TranslationServiceClient.translateText` with `sourceLanguageCode: 'si'` and `targetLanguageCode: 'ta'`.
   - Output tends toward standard/formal written Tamil, which is why the Gemini dialect adaptation stage is essential.
3. **Gemini API (`@google/genai`, `gemini-2.5-flash`)**:
   - Adapts the literal Tamil translation (grounded against the original Sinhala text) into natural Batticaloa Town conversational Tamil using a strict system prompt, configurable glossary, and validated examples.
   - Preserves names, numbers, places, and meaning without inventing unverified facts.
4. **Google Cloud Text-to-Speech (`ta-IN`)**:
   - Supports `ta-IN-Standard-*`, `ta-IN-Wavenet-*`, `ta-IN-Neural2-*` (region-dependent), and `ta-IN-Chirp3-HD-*` voices, dynamically queryable via `listVoices({ languageCode: 'ta-IN' })`.
   - **Important limitation**: Google Cloud currently provides `ta-IN` (Indian Tamil) voices rather than a dedicated Sri Lankan / Batticaloa Tamil voice. `ITextToSpeechProvider` is kept modular so a custom or regional Sri Lankan Tamil voice can be plugged in later without touching the UI or pipeline.

## 4. Security, Privacy & Mobile Readiness

- **No disk audio persistence**: Microphone audio chunks are processed strictly in memory and discarded immediately after transcription.
- **No exposed secrets**: Google Cloud service account credentials and `GEMINI_API_KEY` remain exclusively on the backend.
- **Explicit privacy disclosure**: Users must acknowledge external AI audio processing before starting a live session, and can stop listening immediately at any time.
- **Mobile-ready architecture**: Shared WebSocket contracts in `@edith/shared` allow future React Native / Swift / Kotlin clients to connect to the exact same backend WebSocket and REST endpoints.
