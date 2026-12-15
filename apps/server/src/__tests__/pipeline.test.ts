import { describe, expect, it, afterAll } from 'vitest';
import WebSocket from 'ws';
import {
  DEFAULT_EDITH_SETTINGS,
  interpretSinglishOrSinhala,
  isSinglishInput,
  validateAndCorrectUtterance,
  type ServerWsEvent,
} from '@edith/shared';
import { analyzeLinear16Pcm } from '../audio/pcmVad.js';
import { AudioPlaybackQueueService, SessionService } from '../services/SessionService.js';
import { createEdithApp } from '../index.js';

function createTonePcmBuffer(durationMs = 500, sampleRate = 16000, amplitude = 0.25): Buffer {
  const sampleCount = Math.floor((sampleRate * durationMs) / 1000);
  const buf = Buffer.alloc(sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    const val = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * amplitude;
    buf.writeInt16LE(Math.round(val * 32767), i * 2);
  }
  return buf;
}

describe('EDITH Server VAD, Queue, Session & WebSocket Pipeline', () => {
  const { httpServer } = createEdithApp();
  let port = 0;

  afterAll(async () => {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it('rejects pure silence and accepts speech-energy PCM segments', () => {
    const silent = Buffer.alloc(16000 * 2 * 0.5);
    const silentAnalysis = analyzeLinear16Pcm(silent, 16000, 0.008);
    expect(silentAnalysis.hasSpeechEnergy).toBe(false);

    const tone = createTonePcmBuffer(500, 16000, 0.2);
    const toneAnalysis = analyzeLinear16Pcm(tone, 16000, 0.008);
    expect(toneAnalysis.hasSpeechEnergy).toBe(true);
    expect(toneAnalysis.durationMs).toBe(500);
  });

  it('orders out-of-order emissions strictly by sequenceNumber', () => {
    const queue = new AudioPlaybackQueueService<string>();
    expect(queue.enqueue(2, 'second')).toEqual([]);
    expect(queue.enqueue(3, 'third')).toEqual([]);
    expect(queue.enqueue(1, 'first')).toEqual([
      { sequenceNumber: 1, payload: 'first' },
      { sequenceNumber: 2, payload: 'second' },
      { sequenceNumber: 3, payload: 'third' },
    ]);
  });

  it('suppresses immediate duplicate transcripts per session', () => {
    const sessions = new SessionService();
    sessions.startSession('s1', DEFAULT_EDITH_SETTINGS);
    expect(sessions.isDuplicateTranscript('s1', 'කොහොමද')).toBe(false);
    expect(sessions.isDuplicateTranscript('s1', 'කොහොමද')).toBe(true);
    expect(sessions.isDuplicateTranscript('s1', 'හොඳින් ඉන්නවා')).toBe(false);
  });

  it('detects Singlish and converts to Sinhala + Batticaloa Tamil', () => {
    expect(isSinglishInput('kohomada')).toBe(true);
    expect(isSinglishInput('කොහොමද')).toBe(false);

    const greeting = interpretSinglishOrSinhala('kohomada?');
    expect(greeting.detectedScript).toBe('singlish');
    expect(greeting.sinhalaText).toContain('කොහොමද');
    expect(greeting.batticaloaTamilText).toContain('எப்படி');

    const novel = interpretSinglishOrSinhala('mama kolamba yanna');
    expect(novel.isMeaningful).toBe(true);
    expect(novel.detectedScript).toBe('singlish');
    expect(novel.sinhalaText).toContain('මම');
    expect(novel.batticaloaTamilText).toContain('கொழும்பு');
  });

  it('snaps misspelled Singlish to Sinhala dictionary and rejects gibberish without translating', () => {
    const corrected = validateAndCorrectUtterance('kohmada wathra denna');
    expect(corrected.isMeaningful).toBe(true);
    expect(corrected.correctedSinhalaText).toContain('කොහොමද');
    expect(corrected.correctedSinhalaText).toContain('වතුර');
    expect(corrected.corrections.length).toBeGreaterThanOrEqual(2);

    const gibberish = interpretSinglishOrSinhala('asdfgh xkqz blabla');
    expect(gibberish.isMeaningful).toBe(false);
    expect(gibberish.batticaloaTamilText).toBe('');

    const particleOnly = interpretSinglishOrSinhala('eka');
    expect(particleOnly.isMeaningful).toBe(false);
    expect(particleOnly.batticaloaTamilText).toBe('');
  });

  it('handles REST health & WebSocket audio.segment lifecycle in mock mode', async () => {
    await new Promise<void>((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const addr = httpServer.address();
        port = typeof addr === 'object' && addr ? addr.port : 0;
        resolve();
      });
    });

    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { mockMode: boolean };
    expect(typeof healthJson.mockMode).toBe('boolean');

    const received: ServerWsEvent[] = [];
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('WebSocket test timed out'));
      }, 6000);

      ws.on('open', () => {
        ws.send(
          JSON.stringify({
            type: 'session.start',
            sessionId: 'test-ws-1',
            settings: DEFAULT_EDITH_SETTINGS,
            privacyAccepted: true,
          })
        );
      });

      ws.on('message', (data) => {
        const evt = JSON.parse(data.toString()) as ServerWsEvent;
        received.push(evt);

        if (evt.type === 'session.started') {
          const pcm = createTonePcmBuffer(500, 16000, 0.25);
          ws.send(
            JSON.stringify({
              type: 'audio.segment',
              sessionId: 'test-ws-1',
              sequenceNumber: 1,
              sampleRate: 16000,
              encoding: 'LINEAR16',
              durationMs: 500,
              audioBase64: pcm.toString('base64'),
            })
          );
        }

        if (evt.type === 'audio.ready') {
          clearTimeout(timeout);
          ws.send(JSON.stringify({ type: 'session.stop', sessionId: 'test-ws-1' }));
          ws.close();
          resolve();
        }
      });

      ws.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const types = received.map((r) => r.type);
    expect(types).toContain('session.started');
    expect(types).toContain('transcript.final');
    expect(types).toContain('translation.completed');
    expect(types).toContain('audio.ready');
  });
});
