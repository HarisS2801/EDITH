# EDITH Testing & Validation Plan

## 1. Automated Test Coverage

Run all unit and integration tests via:
```bash
npm test
```

Automated suites cover:
- **VAD & Segmentation**: Silence rejection, speech onset detection, hangover boundary slicing, max-duration cap.
- **Ordered Audio Playback Queue**: Out-of-order segment arrival buffering, non-interruption of active playback, error-skip recovery.
- **WebSocket Pipeline**: Session start/pause/resume/stop, sequence ordering, invalid payload rejection, rate limiting, and mock-mode end-to-end flow.
- **Dialect Glossary & Corrections**: Validation status preservation (`pending_native_review` vs `native_validated`), user correction storage.
- **UI Components & State**: Controls, settings persistence, transcript/translation rendering, clear session.

## 2. Field & Real-World Validation Matrix

| Category | Test Scenario | Pass Criteria |
| :--- | :--- | :--- |
| **Speakers & Accents** | Male/female Sinhala speakers (Colombo, Kandy, Southern) | >= 85% intelligible Sinhala transcription; graceful low-confidence UI badge when noisy |
| **Speech Cadence** | Fast conversational speech vs slow deliberate speech | VAD splits natural pauses without clipping initial/final syllables |
| **Noise & Multi-Speaker** | Bus/street noise, overlapping speakers | Server energy gate suppresses pure ambient noise; nearest speaker prioritized |
| **Long Pauses** | 1.5s–3s mid-sentence pauses | Segments remain bounded (`maxSegmentMs` cap) and play sequentially without overlap |
| **Code-Switching** | Sinhala-English mixed speech (e.g., "bus එක", "hospital එකට") | English loanwords, numbers, and Sri Lankan place names preserved accurately |
| **Accuracy & Meaning** | Idiomatic Sinhala requests, questions, prices, times | No word-for-word robotic calques; numbers/names match source |
| **Batticaloa Dialect** | Native Batticaloa Town speaker review | Conversational, respectful, free of Chennai slang and inappropriate Jaffna forms |
| **Tamil TTS Quality** | Earphone listening at 0.9x, 1.0x, 1.15x speeds | Clear pronunciation, comfortable cadence, no clipped audio starts |
| **Browser & Mobile** | Chrome Desktop, Edge, Android Chrome, iOS Safari | Permission prompt clarity, responsive layout, clean earphone routing |
| **Resilience** | Wi-Fi drop, expired GCP credentials, quota 429 | Non-crashing `session.error` banner, reconnect handling, immediate Stop Listening |

## 3. Native Speaker Dialect Validation Workflow

1. During live use, users can click **Correct Dialect** on any Tamil card to submit an improved Batticaloa Town phrasing.
2. Corrections are stored via `POST /api/dialect/corrections` (`apps/server/data/corrections.local.json`).
3. Native Batticaloa Tamil reviewers inspect corrections and promote verified entries in the glossary/examples to `validationStatus: "native_validated"`.
4. Only validated/reviewed expressions are promoted into Gemini's few-shot adaptation prompt.

## 4. Latency Measurement Targets

Each completed segment records `sttMs`, `translationMs`, `dialectMs`, `ttsMs`, and `totalMs` after speech pause detection:
- **Target**: <= 2.5–3.5 seconds end-to-end on typical broadband/4G for 2–4 second speech segments (measured, not guaranteed).
- Measured timings are surfaced directly in the UI segment metadata and server structured logs for Phase 5 tuning.
