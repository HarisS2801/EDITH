import { describe, expect, it, vi } from 'vitest';
import { interpretSinglishOrSinhala } from '@edith/shared';
import { AudioPlaybackQueue } from '../services/audioPlaybackQueue';
import { downsampleFloat32, floatTo16BitPcm } from '../services/audioCapture';

describe('Web Audio Capture & Ordered Playback Queue', () => {
  it('downsamples 48kHz audio to 16kHz and converts to 16-bit PCM', () => {
    const input = new Float32Array(4800).fill(0.5);
    const downsampled = downsampleFloat32(input, 48000, 16000);
    expect(downsampled.length).toBe(1600);
    const pcm = floatTo16BitPcm(downsampled);
    expect(pcm[0]).toBeGreaterThan(15000);
    expect(pcm[0]).toBeLessThan(17000);
  });

  it('plays segments strictly in sequenceNumber order even when arriving out of order', async () => {
    const playedOrder: number[] = [];
    const queue = new AudioPlaybackQueue({
      onPlaybackStart: (_id, seq) => playedOrder.push(seq),
      onPlaybackEnd: vi.fn(),
      onQueueChange: vi.fn(),
    });

    // Mute so items resolve quickly via deterministic 150ms sleep without needing DOM Audio
    queue.setMuted(true);

    queue.enqueue({
      segmentId: 'seg-2',
      sequenceNumber: 2,
      fallbackText: 'two',
      speechSpeed: 1,
      volume: 1,
    });
    queue.enqueue({
      segmentId: 'seg-1',
      sequenceNumber: 1,
      fallbackText: 'one',
      speechSpeed: 1,
      volume: 1,
    });

    await new Promise((r) => setTimeout(r, 450));
    expect(playedOrder).toEqual([1, 2]);
  });

  it('translates Singlish bus & price queries into Batticaloa Tamil and blocks nonsense', () => {
    const res = interpretSinglishOrSinhala('bus eka koheda');
    expect(res.isMeaningful).toBe(true);
    expect(res.detectedScript).toBe('singlish');
    expect(res.batticaloaTamilText).toContain('பஸ்');

    const invalid = interpretSinglishOrSinhala('zzzz xkq');
    expect(invalid.isMeaningful).toBe(false);
    expect(invalid.batticaloaTamilText).toBe('');

    const inflectedSinhala = interpretSinglishOrSinhala('වතුරක් දෙන්න');
    expect(inflectedSinhala.isMeaningful).toBe(true);
    expect(inflectedSinhala.batticaloaTamilText).toContain('தண்ணி');
  });
});
