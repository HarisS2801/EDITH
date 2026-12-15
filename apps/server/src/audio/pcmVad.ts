/**
 * Server-side PCM16 energy & Voice Activity Detection gate.
 * Ensures pure silence or ultra-low ambient noise segments are discarded
 * in memory before invoking paid Speech-to-Text APIs.
 */
export interface PcmAnalysis {
  sampleCount: number;
  durationMs: number;
  rms: number;
  peak: number;
  hasSpeechEnergy: boolean;
}

export function analyzeLinear16Pcm(
  pcmBuffer: Buffer,
  sampleRate = 16000,
  rmsThreshold = 0.008
): PcmAnalysis {
  const sampleCount = Math.floor(pcmBuffer.length / 2);
  if (sampleCount === 0) {
    return { sampleCount: 0, durationMs: 0, rms: 0, peak: 0, hasSpeechEnergy: false };
  }

  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const sample = pcmBuffer.readInt16LE(i * 2) / 32768;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
    sumSq += sample * sample;
  }

  const rms = Math.sqrt(sumSq / sampleCount);
  const durationMs = Math.round((sampleCount / sampleRate) * 1000);
  const hasSpeechEnergy = durationMs >= 300 && rms >= rmsThreshold;

  return {
    sampleCount,
    durationMs,
    rms,
    peak,
    hasSpeechEnergy,
  };
}
