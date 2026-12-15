# EDITH API & WebSocket Specification

## 1. REST Endpoints (`/api`)

### `GET /api/health`
Returns server status and configuration state of all AI providers (without exposing secrets).

### `GET /api/voices`
Returns available `ta-IN` TTS voices (live from Google Cloud TTS `listVoices` when configured, or curated catalog metadata in mock mode).

### `GET /api/dialect/glossary`
Returns the configurable Batticaloa Town Tamil glossary entries and validated example sentences, including `validationStatus` (`pending_native_review` | `native_validated`).

### `POST /api/dialect/glossary`
Adds or updates a glossary entry (rate-limited, Zod-validated).

### `GET /api/dialect/corrections`
Lists user-submitted Tamil dialect corrections for review by native Batticaloa speakers.

### `POST /api/dialect/corrections`
Submits a user correction for a translated segment (`sinhalaText`, `literalTamilText`, `suggestedBatticaloaTamil`, `correctedBatticaloaTamil`, `notes`).

### `POST /api/translate/test`
Runs text-only Sinhala → Tamil → Batticaloa Tamil adaptation (+ optional TTS) for quick API validation without microphone audio.

---

## 2. WebSocket Protocol (`/ws`)

All frames are JSON UTF-8 messages validated with Zod. Audio payloads use base64-encoded 16 kHz mono `LINEAR16` PCM.

### Client → Server Events

| Event `type` | Required Fields | Purpose |
| :--- | :--- | :--- |
| `session.start` | `sessionId`, `settings`, `privacyAccepted` | Starts an in-memory interpreter session |
| `session.pause` | `sessionId` | Pauses segment acceptance |
| `session.resume` | `sessionId` | Resumes segment acceptance |
| `session.stop` | `sessionId` | Immediately terminates session & discards in-memory buffers |
| `settings.update` | `sessionId`, `settings` | Updates voice, speed, or dialect preferences live |
| `audio.segment` | `sessionId`, `sequenceNumber`, `sampleRate`, `encoding`, `durationMs`, `audioBase64` | Submits one VAD-bounded speech segment |
| `audio.playback.completed` | `sessionId`, `sequenceNumber`, `segmentId` | Notifies server queue that client finished playing a segment |

### Server → Client Events

| Event `type` | Fields | Purpose |
| :--- | :--- | :--- |
| `session.started` / `paused` / `resumed` / `stopped` | `sessionId`, `timestamp`, `mockMode`, `sttMode` | Confirms lifecycle state transitions |
| `transcript.partial` | `sessionId`, `sequenceNumber`, `segmentId`, `sinhalaText`, `confidence` | Interim recognition hypothesis (when available) |
| `transcript.final` | `sessionId`, `sequenceNumber`, `segmentId`, `sinhalaText`, `confidence`, `isLowConfidence`, `isMock` | Final Sinhala transcription |
| `translation.completed` | `sessionId`, `sequenceNumber`, `segmentId`, `sinhalaText`, `literalTamilText`, `batticaloaTamilText`, `latencyMs`, `isMock` | Completed translation + Batticaloa adaptation |
| `audio.ready` | `sessionId`, `sequenceNumber`, `segmentId`, `audioBase64`, `audioMimeType`, `voiceId`, `latencyMs`, `isMock` | Synthesized Tamil audio ready for ordered playback |
| `session.error` | `sessionId`, `code`, `message`, `recoverable`, `sequenceNumber?` | Structured error (`AUTH_ERROR`, `QUOTA_EXCEEDED`, `RATE_LIMITED`, etc.) |

### Ordering Guarantee

Segments carry a monotonically increasing `sequenceNumber` (`1, 2, 3, ...`). Even if segment `N+1` finishes translation/TTS slightly faster than segment `N`, the client's `AudioPlaybackQueueService` holds `N+1` until `N` completes playback (with a bounded timeout guard if `N` errored).
