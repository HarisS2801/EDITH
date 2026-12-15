import type { IncomingMessage } from 'node:http';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import { DEFAULT_EDITH_SETTINGS, type ServerWsEvent } from '@edith/shared';
import { env } from '../config/env.js';
import type { InterpretationPipeline } from '../services/InterpretationPipeline.js';
import type { SessionService } from '../services/SessionService.js';
import { ProviderError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const SettingsSchema = z.object({
  inputLanguage: z.literal('si-LK').default('si-LK'),
  outputLanguage: z.literal('ta').default('ta'),
  tamilDialect: z.literal('batticaloa-town').default('batticaloa-town'),
  voiceId: z.string().min(1).max(120).default(DEFAULT_EDITH_SETTINGS.voiceId),
  speechSpeed: z.number().min(0.7).max(1.5).default(1.0),
  volume: z.number().min(0).max(1).default(0.9),
  autoPlay: z.boolean().default(true),
  showOriginalSinhala: z.boolean().default(true),
  noiseSuppression: z.boolean().default(true),
  echoCancellation: z.boolean().default(true),
  autoGainControl: z.boolean().default(true),
  vadSilenceMs: z.number().int().min(300).max(2500).default(650),
  vadSensitivity: z.enum(['low', 'medium', 'high']).default('medium'),
  maxSegmentMs: z.number().int().min(2000).max(20000).default(9000),
});

const ClientWsEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('session.start'),
    sessionId: z.string().min(3).max(80),
    settings: SettingsSchema,
    privacyAccepted: z.boolean(),
  }),
  z.object({
    type: z.literal('session.pause'),
    sessionId: z.string().min(3).max(80),
  }),
  z.object({
    type: z.literal('session.resume'),
    sessionId: z.string().min(3).max(80),
  }),
  z.object({
    type: z.literal('session.stop'),
    sessionId: z.string().min(3).max(80),
  }),
  z.object({
    type: z.literal('settings.update'),
    sessionId: z.string().min(3).max(80),
    settings: SettingsSchema.partial(),
  }),
  z.object({
    type: z.literal('audio.segment'),
    sessionId: z.string().min(3).max(80),
    sequenceNumber: z.number().int().min(1).max(1_000_000),
    sampleRate: z.number().int().min(8000).max(48000),
    encoding: z.literal('LINEAR16'),
    durationMs: z.number().int().min(100).max(25000),
    audioBase64: z.string().min(16).max(600_000),
  }),
  z.object({
    type: z.literal('audio.playback.completed'),
    sessionId: z.string().min(3).max(80),
    sequenceNumber: z.number().int().min(1),
    segmentId: z.string().min(1).max(120),
  }),
]);

function sendEvent(ws: WebSocket, event: ServerWsEvent): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}

export function attachWebSocketServer(
  httpServer: HttpServer,
  deps: {
    sessions: SessionService;
    pipeline: InterpretationPipeline;
    isMockMode: () => boolean;
  }
): WebSocketServer {
  const allowedOrigins = env.WS_ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  const connectionsByIp = new Map<string, number>();

  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: env.WS_MAX_AUDIO_CHUNK_BYTES * 2,
    verifyClient: (info: { origin?: string; req: IncomingMessage }, done) => {
      const origin = info.origin;
      if (origin && env.NODE_ENV === 'production' && !allowedOrigins.includes(origin)) {
        done(false, 403, 'Origin not allowed');
        return;
      }
      const ip = info.req.socket.remoteAddress ?? 'unknown';
      const current = connectionsByIp.get(ip) ?? 0;
      if (current >= env.WS_MAX_CONNECTIONS_PER_IP) {
        done(false, 429, 'Too many concurrent WebSocket connections');
        return;
      }
      done(true);
    },
  });

  wss.on('connection', (ws, req) => {
    const ip = req.socket.remoteAddress ?? 'unknown';
    connectionsByIp.set(ip, (connectionsByIp.get(ip) ?? 0) + 1);

    let boundSessionId: string | null = null;
    let segmentsInWindow = 0;
    let windowStart = Date.now();

    ws.on('message', async (raw) => {
      let json: unknown;
      try {
        json = JSON.parse(raw.toString('utf-8'));
      } catch {
        sendEvent(ws, {
          type: 'session.error',
          sessionId: boundSessionId ?? 'unknown',
          code: 'INVALID_PAYLOAD',
          message: 'Malformed JSON WebSocket frame.',
          recoverable: true,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const parsed = ClientWsEventSchema.safeParse(json);
      if (!parsed.success) {
        sendEvent(ws, {
          type: 'session.error',
          sessionId: boundSessionId ?? 'unknown',
          code: 'INVALID_PAYLOAD',
          message: `Invalid WebSocket event: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
          recoverable: true,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const evt = parsed.data;
      switch (evt.type) {
        case 'session.start': {
          if (!evt.privacyAccepted) {
            sendEvent(ws, {
              type: 'session.error',
              sessionId: evt.sessionId,
              code: 'INVALID_PAYLOAD',
              message: 'User privacy acknowledgement is required before processing microphone audio.',
              recoverable: true,
              timestamp: new Date().toISOString(),
            });
            return;
          }
          boundSessionId = evt.sessionId;
          deps.sessions.startSession(evt.sessionId, evt.settings);
          sendEvent(ws, {
            type: 'session.started',
            sessionId: evt.sessionId,
            timestamp: new Date().toISOString(),
            mockMode: deps.isMockMode(),
            sttMode: `${env.GOOGLE_STT_MODEL}:${env.GOOGLE_STT_MODE}`,
          });
          break;
        }

        case 'session.pause': {
          deps.sessions.pauseSession(evt.sessionId);
          sendEvent(ws, {
            type: 'session.paused',
            sessionId: evt.sessionId,
            timestamp: new Date().toISOString(),
            mockMode: deps.isMockMode(),
            sttMode: env.GOOGLE_STT_MODE,
          });
          break;
        }

        case 'session.resume': {
          deps.sessions.resumeSession(evt.sessionId);
          sendEvent(ws, {
            type: 'session.resumed',
            sessionId: evt.sessionId,
            timestamp: new Date().toISOString(),
            mockMode: deps.isMockMode(),
            sttMode: env.GOOGLE_STT_MODE,
          });
          break;
        }

        case 'session.stop': {
          deps.sessions.stopSession(evt.sessionId);
          sendEvent(ws, {
            type: 'session.stopped',
            sessionId: evt.sessionId,
            timestamp: new Date().toISOString(),
            mockMode: deps.isMockMode(),
            sttMode: env.GOOGLE_STT_MODE,
          });
          break;
        }

        case 'settings.update': {
          deps.sessions.updateSettings(evt.sessionId, evt.settings);
          break;
        }

        case 'audio.playback.completed': {
          // Tracked for observability
          break;
        }

        case 'audio.segment': {
          const now = Date.now();
          if (now - windowStart > 60_000) {
            windowStart = now;
            segmentsInWindow = 0;
          }
          segmentsInWindow += 1;
          if (segmentsInWindow > 45) {
            sendEvent(ws, {
              type: 'session.error',
              sessionId: evt.sessionId,
              sequenceNumber: evt.sequenceNumber,
              code: 'RATE_LIMITED',
              message: 'Audio segment rate limit reached. Pausing momentarily.',
              recoverable: true,
              timestamp: new Date().toISOString(),
            });
            return;
          }

          const session = deps.sessions.getSession(evt.sessionId);
          if (!session || session.status !== 'active') {
            return;
          }

          const audioBuffer = Buffer.from(evt.audioBase64, 'base64');
          if (audioBuffer.byteLength > env.WS_MAX_AUDIO_CHUNK_BYTES) {
            sendEvent(ws, {
              type: 'session.error',
              sessionId: evt.sessionId,
              sequenceNumber: evt.sequenceNumber,
              code: 'INVALID_PAYLOAD',
              message: 'Audio segment exceeds maximum allowed buffer size.',
              recoverable: true,
              timestamp: new Date().toISOString(),
            });
            return;
          }

          const segmentId = `${evt.sessionId}-seg-${evt.sequenceNumber}`;
          try {
            const result = await deps.pipeline.processAudioSegment(
              {
                sessionId: evt.sessionId,
                sequenceNumber: evt.sequenceNumber,
                segmentId,
                audioBuffer,
                sampleRate: evt.sampleRate,
                settings: session.settings,
              },
              (transcript) => {
                sendEvent(ws, {
                  type: 'transcript.final',
                  sessionId: evt.sessionId,
                  sequenceNumber: evt.sequenceNumber,
                  segmentId,
                  sinhalaText: transcript.sinhalaText,
                  confidence: transcript.confidence,
                  isLowConfidence: transcript.isLowConfidence,
                  timestamp: new Date().toISOString(),
                  isMock: transcript.isMock,
                });
              }
            );

            if (result.skippedAsSilenceOrDuplicate) {
              return;
            }

            // Ensure session wasn't stopped mid-flight before emitting translation/audio
            if (!deps.sessions.getSession(evt.sessionId)) {
              return;
            }

            sendEvent(ws, {
              type: 'translation.completed',
              sessionId: evt.sessionId,
              sequenceNumber: evt.sequenceNumber,
              segmentId,
              sinhalaText: result.sinhalaText,
              literalTamilText: result.literalTamilText,
              batticaloaTamilText: result.batticaloaTamilText,
              confidence: result.confidence,
              latencyMs: result.latencyMs,
              timestamp: new Date().toISOString(),
              isMock: result.isMock,
              isMeaningful: result.isMeaningful,
              rejectionReason: result.rejectionReason,
              dictionaryCorrections: result.dictionaryCorrections,
            });

            if (result.isMeaningful) {
              sendEvent(ws, {
                type: 'audio.ready',
                sessionId: evt.sessionId,
                sequenceNumber: evt.sequenceNumber,
                segmentId,
                audioBase64: result.audioBase64,
                audioMimeType: result.audioMimeType,
                voiceId: result.voiceId,
                latencyMs: result.latencyMs,
                timestamp: new Date().toISOString(),
                isMock: result.isMock,
              });
            }
          } catch (err) {
            const pErr =
              err instanceof ProviderError
                ? err
                : new ProviderError('INTERNAL_ERROR', 'Unexpected processing error.', true);
            logger.error('Pipeline segment failed', {
              sessionId: evt.sessionId,
              sequenceNumber: evt.sequenceNumber,
              code: pErr.code,
              message: pErr.message,
            });
            sendEvent(ws, {
              type: 'session.error',
              sessionId: evt.sessionId,
              sequenceNumber: evt.sequenceNumber,
              segmentId,
              code: pErr.code,
              message: pErr.message,
              recoverable: pErr.recoverable,
              timestamp: new Date().toISOString(),
            });
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      const nextCount = Math.max(0, (connectionsByIp.get(ip) ?? 1) - 1);
      if (nextCount === 0) connectionsByIp.delete(ip);
      else connectionsByIp.set(ip, nextCount);

      if (boundSessionId) {
        deps.sessions.stopSession(boundSessionId);
      }
    });
  });

  return wss;
}
