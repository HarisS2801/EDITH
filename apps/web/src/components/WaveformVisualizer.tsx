import React, { useEffect, useRef } from 'react';
import type { ListeningState } from '../types';

interface WaveformVisualizerProps {
  analyserNode: AnalyserNode | null;
  listeningState: ListeningState;
  isSpeechActive: boolean;
  simulatedEnergy: number;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  analyserNode,
  listeningState,
  isSpeechActive,
  simulatedEnergy,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bufferLength = analyserNode ? analyserNode.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const barCount = Math.min(48, Math.max(24, Math.floor(width / 10)));
      const gap = 4;
      const barWidth = (width - gap * (barCount - 1)) / barCount;
      const centerY = height / 2;

      if (analyserNode && listeningState === 'listening') {
        analyserNode.getByteFrequencyData(dataArray);
      }

      phase += listeningState === 'listening' ? 0.08 : 0.02;

      for (let i = 0; i < barCount; i += 1) {
        let normalized = 0.08;

        if (analyserNode && listeningState === 'listening') {
          const binIdx = Math.min(dataArray.length - 1, Math.floor((i / barCount) * (dataArray.length * 0.65)));
          normalized = Math.max(0.08, dataArray[binIdx] / 255);
        } else if (simulatedEnergy > 0.05) {
          const wave = Math.sin(phase + i * 0.42) * 0.5 + 0.5;
          normalized = Math.max(0.1, simulatedEnergy * (0.35 + wave * 0.65));
        } else if (listeningState === 'listening') {
          // Subtle breathing baseline while listening quietly
          normalized = 0.09 + (Math.sin(phase + i * 0.3) * 0.5 + 0.5) * 0.08;
        } else if (listeningState === 'paused') {
          normalized = 0.06;
        }

        const barHeight = Math.max(3, normalized * (height - 10));
        const x = i * (barWidth + gap);
        const y = centerY - barHeight / 2;

        ctx.fillStyle =
          isSpeechActive || simulatedEnergy > 0.15
            ? 'rgba(217, 164, 91, 0.88)'
            : listeningState === 'listening'
              ? 'rgba(244, 242, 237, 0.28)'
              : 'rgba(244, 242, 237, 0.11)';

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [analyserNode, isSpeechActive, listeningState, simulatedEnergy]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live microphone waveform"
      className="h-14 w-full max-w-md"
    />
  );
};
