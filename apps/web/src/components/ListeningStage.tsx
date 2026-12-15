import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Headphones,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SIMULATION_SCENARIOS, useEdith } from '../stores/useEdithStore';
import { WaveformVisualizer } from './WaveformVisualizer';

export const ListeningStage: React.FC = () => {
  const {
    listeningState,
    isSpeechActive,
    simulatedEnergy,
    analyserNode,
    earphoneStatus,
    muted,
    toggleMute,
    queuedAudioCount,
    playingSegmentId,
    micPermissionError,
    privacyAccepted,
    acceptPrivacy,
    startListening,
    pauseListening,
    resumeListening,
    stopListening,
    runSimulationScenario,
    runQuickTextInterpret,
  } = useEdith();

  const [testInput, setTestInput] = useState('');
  const [testingText, setTestingText] = useState(false);

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim() || testingText) return;
    setTestingText(true);
    try {
      await runQuickTextInterpret(testInput);
      setTestInput('');
    } finally {
      setTestingText(false);
    }
  };

  const stateLabel = (() => {
    if (listeningState === 'listening') {
      return isSpeechActive ? 'Sinhala speech detected' : 'Listening for Sinhala…';
    }
    if (listeningState === 'paused') return 'Listening paused';
    if (listeningState === 'error') return 'Microphone attention needed';
    return 'Ready to interpret';
  })();

  const handlePrimaryMicClick = () => {
    if (listeningState === 'idle' || listeningState === 'error') {
      void startListening();
    } else if (listeningState === 'listening') {
      pauseListening();
    } else if (listeningState === 'paused') {
      resumeListening();
    }
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#12151B] p-5 sm:p-7">
      {/* Top Status Strip: Language Direction & Earphone Output */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#171B23] px-3.5 py-1.5 text-xs font-medium text-[#E5E3DD]">
          <span>Sinhala</span>
          <span className="font-mono-tech text-[11px] text-[#8D93A0]">si-LK</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#D9A45B]" />
          <span className="text-[#D9A45B]">Batticaloa Tamil</span>
        </div>

        <div className="flex items-center gap-2">
          <div
            title={earphoneStatus.label}
            className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#171B23] px-3 py-1.5 text-xs text-[#C7CAD1]"
          >
            <Headphones
              className={`h-3.5 w-3.5 ${
                earphoneStatus.detected ? 'text-[#48B58A]' : 'text-[#9DA2AD]'
              }`}
            />
            <span className="max-w-[170px] truncate sm:max-w-[230px]">
              {earphoneStatus.detected ? earphoneStatus.label : 'Earphones / Audio Out'}
            </span>
            {playingSegmentId && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#48B58A]" title="Speaking" />
            )}
            {queuedAudioCount > 0 && (
              <span className="font-mono-tech text-[10px] text-[#D9A45B]">
                +{queuedAudioCount}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio playback' : 'Mute audio playback'}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              muted
                ? 'border-[#E06D6D]/40 bg-[#E06D6D]/10 text-[#E06D6D]'
                : 'border-white/[0.08] bg-[#171B23] text-[#C7CAD1] hover:border-white/20'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>
      </div>

      {/* Central Microphone & Waveform */}
      <div className="flex flex-col items-center py-7 text-center">
        <div className="relative flex items-center justify-center">
          {listeningState === 'listening' && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.95, opacity: 0.35 }}
              animate={{
                scale: isSpeechActive ? [1, 1.24, 1] : [1, 1.12, 1],
                opacity: isSpeechActive ? [0.45, 0.12, 0.45] : [0.22, 0.08, 0.22],
              }}
              transition={{ duration: isSpeechActive ? 1.1 : 2.2, repeat: Infinity }}
              className="absolute h-24 w-24 rounded-full border border-[#D9A45B]"
            />
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handlePrimaryMicClick}
            aria-label={
              listeningState === 'idle'
                ? 'Start listening'
                : listeningState === 'listening'
                  ? 'Pause listening'
                  : 'Resume listening'
            }
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full border transition-colors ${
              listeningState === 'listening'
                ? isSpeechActive
                  ? 'border-[#D9A45B] bg-[#D9A45B] text-[#0B0D10]'
                  : 'border-[#D9A45B]/60 bg-[#1B1F27] text-[#D9A45B]'
                : listeningState === 'paused'
                  ? 'border-[#D9A45B]/40 bg-[#171B23] text-[#D9A45B]'
                  : 'border-white/15 bg-[#191D26] text-[#F4F2ED] hover:border-[#D9A45B]/60'
            }`}
          >
            {listeningState === 'error' ? (
              <MicOff className="h-7 w-7 text-[#E06D6D]" />
            ) : (
              <Mic className="h-7 w-7" />
            )}
          </motion.button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              listeningState === 'listening'
                ? isSpeechActive
                  ? 'bg-[#D9A45B]'
                  : 'bg-[#48B58A]'
                : listeningState === 'paused'
                  ? 'bg-[#D9A45B]/60'
                  : 'bg-[#676C77]'
            }`}
          />
          <p className="text-sm font-medium text-[#F4F2ED]">{stateLabel}</p>
        </div>

        <div className="mt-4 flex w-full justify-center">
          <WaveformVisualizer
            analyserNode={analyserNode}
            listeningState={listeningState}
            isSpeechActive={isSpeechActive}
            simulatedEnergy={simulatedEnergy}
          />
        </div>

        {/* Primary Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {listeningState === 'idle' || listeningState === 'error' ? (
            <button
              type="button"
              onClick={() => void startListening()}
              className="flex items-center gap-2 rounded-xl bg-[#D9A45B] px-5 py-2.5 text-sm font-semibold text-[#0B0D10] transition hover:bg-[#e2b26e]"
            >
              <Mic className="h-4 w-4" />
              Start Listening
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={listeningState === 'listening' ? pauseListening : resumeListening}
                className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#1A1E26] px-4 py-2 text-sm font-medium text-[#F4F2ED] transition hover:border-white/25"
              >
                {listeningState === 'listening' ? (
                  <>
                    <Pause className="h-4 w-4 text-[#D9A45B]" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 text-[#48B58A]" />
                    Resume
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={stopListening}
                className="flex items-center gap-2 rounded-xl border border-[#E06D6D]/35 bg-[#E06D6D]/10 px-4 py-2 text-sm font-medium text-[#E06D6D] transition hover:bg-[#E06D6D]/20"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop
              </button>
            </>
          )}
        </div>

        {/* Microphone Permission / Error Alert */}
        {micPermissionError && (
          <div
            role="alert"
            className="mt-4 max-w-lg rounded-xl border border-[#E06D6D]/30 bg-[#E06D6D]/10 px-4 py-2.5 text-xs text-[#F3B3B3]"
          >
            {micPermissionError}
          </div>
        )}

        {/* Privacy Notice */}
        <div className="mt-4 flex max-w-xl items-center gap-2 rounded-xl border border-white/[0.06] bg-[#0F1217] px-3.5 py-2 text-left text-[11px] text-[#9DA2AD]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#48B58A]" />
          <span className="flex-1">
            Microphone audio is segmented in memory and sent to external AI services for real-time
            Sinhala recognition and Tamil adaptation. Recordings are never stored on disk.
          </span>
          {!privacyAccepted && (
            <button
              type="button"
              onClick={acceptPrivacy}
              className="shrink-0 rounded-md border border-white/15 px-2 py-1 text-[11px] font-medium text-[#F4F2ED] hover:border-white/30"
            >
              Got it
            </button>
          )}
        </div>
      </div>

      {/* Prototype Simulation & Text Pipeline Bar */}
      <div className="border-t border-white/[0.06] pt-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#8D93A0]">
              <Sparkles className="h-3 w-3 text-[#D9A45B]" />
              Simulate Sinhala:
            </span>
            {SIMULATION_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => void runSimulationScenario(sc)}
                className="rounded-lg border border-white/[0.08] bg-[#171B23] px-2.5 py-1 text-xs text-[#D6D8DD] transition hover:border-[#D9A45B]/45 hover:text-[#F4F2ED]"
              >
                {sc.label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void handleQuickSubmit(e)} className="flex items-center gap-2">
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Or type Sinhala to test pipeline…"
              className="font-sinhala w-full rounded-lg border border-white/[0.08] bg-[#0B0D10] px-3 py-1.5 text-xs text-[#F4F2ED] placeholder-[#676C77] focus:border-[#D9A45B]/60 focus:outline-none sm:w-64"
            />
            <button
              type="submit"
              disabled={!testInput.trim() || testingText}
              aria-label="Translate Sinhala test text"
              className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1A1F28] px-3 py-1.5 text-xs font-medium text-[#F4F2ED] transition hover:border-white/25 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5 text-[#D9A45B]" />
              <span>{testingText ? '…' : 'Test'}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
