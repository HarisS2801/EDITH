import React from 'react';
import { Clock, Pause, Play, Square, Trash2 } from 'lucide-react';
import { useEdith } from '../stores/useEdithStore';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FooterControls: React.FC = () => {
  const {
    elapsedSeconds,
    listeningState,
    segments,
    pauseListening,
    resumeListening,
    stopListening,
    clearConversation,
  } = useEdith();

  return (
    <footer className="sticky bottom-0 z-20 border-t border-white/[0.07] bg-[#0B0D10]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 text-xs text-[#9DA2AD]">
          <span className="font-mono-tech flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#13171E] px-2.5 py-1 text-[#F4F2ED]">
            <Clock className="h-3.5 w-3.5 text-[#D9A45B]" />
            {formatDuration(elapsedSeconds)}
          </span>
          <span className="hidden sm:inline">
            {segments.length} {segments.length === 1 ? 'segment' : 'segments'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {listeningState === 'listening' && (
            <button
              type="button"
              onClick={pauseListening}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#151921] px-3 py-1.5 text-xs font-medium text-[#F4F2ED] hover:border-white/20"
            >
              <Pause className="h-3.5 w-3.5 text-[#D9A45B]" />
              Pause
            </button>
          )}

          {listeningState === 'paused' && (
            <button
              type="button"
              onClick={resumeListening}
              className="flex items-center gap-1.5 rounded-lg border border-[#48B58A]/40 bg-[#48B58A]/10 px-3 py-1.5 text-xs font-medium text-[#48B58A] hover:bg-[#48B58A]/20"
            >
              <Play className="h-3.5 w-3.5" />
              Resume
            </button>
          )}

          {(listeningState === 'listening' || listeningState === 'paused') && (
            <button
              type="button"
              onClick={stopListening}
              className="flex items-center gap-1.5 rounded-lg border border-[#E06D6D]/35 bg-[#E06D6D]/10 px-3 py-1.5 text-xs font-medium text-[#E06D6D] hover:bg-[#E06D6D]/20"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop Listening
            </button>
          )}

          <button
            type="button"
            onClick={clearConversation}
            disabled={segments.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#151921] px-3 py-1.5 text-xs font-medium text-[#9DA2AD] transition hover:border-white/20 hover:text-[#F4F2ED] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Session
          </button>
        </div>
      </div>
    </footer>
  );
};
