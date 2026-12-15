import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Volume2, X } from 'lucide-react';
import { useEdith } from '../stores/useEdithStore';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const { settings, updateSettings, voices, providerHealth, previewVoice } = useEdith();

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/70 backdrop-blur-sm">
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            aria-label="Interpreter Settings"
            className="flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#111419]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#F4F2ED]">Settings</h2>
                <p className="text-xs text-[#8D93A0]">Voice, dialect, and audio preferences</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="rounded-lg border border-white/[0.08] p-1.5 text-[#9DA2AD] hover:text-[#F4F2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm">
              {/* Languages & Dialect */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8D93A0]">
                  Languages &amp; Dialect
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-[#161A22] p-3">
                    <span className="block text-[11px] text-[#8D93A0]">Input Language</span>
                    <span className="mt-1 block text-xs font-medium text-[#F4F2ED]">
                      Sinhala (si-LK)
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#161A22] p-3">
                    <span className="block text-[11px] text-[#8D93A0]">Output Language</span>
                    <span className="mt-1 block text-xs font-medium text-[#F4F2ED]">
                      Tamil (ta)
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D9A45B]/25 bg-[#D9A45B]/[0.06] p-3">
                  <span className="block text-[11px] text-[#8D93A0]">Tamil Dialect Target</span>
                  <span className="mt-1 block text-xs font-medium text-[#D9A45B]">
                    Batticaloa Town (Conversational)
                  </span>
                </div>
              </div>

              {/* Voice & Playback */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8D93A0]">
                  Tamil Voice Output
                </h3>

                <div>
                  <label htmlFor="voice-select" className="block text-xs text-[#C7CAD1]">
                    Voice Selection
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <select
                      id="voice-select"
                      value={settings.voiceId}
                      onChange={(e) => {
                        const nextVoice = e.target.value;
                        updateSettings({ voiceId: nextVoice });
                      }}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2.5 text-xs text-[#F4F2ED] focus:border-[#D9A45B] focus:outline-none"
                    >
                      {voices.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} ({v.gender})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void previewVoice(settings.voiceId)}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#D9A45B]/35 bg-[#D9A45B]/10 px-3 py-2.5 text-xs font-medium text-[#D9A45B] transition hover:bg-[#D9A45B]/20"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                  <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#8D93A0]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9A45B]" />
                    <span>
                      Initial voices use Tamil (India) <code className="font-mono-tech">ta-IN</code>.
                      The TTS provider is modular so a native Batticaloa accent voice can be plugged in later.
                    </span>
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="speed-range" className="text-[#C7CAD1]">
                      Speech Speed
                    </label>
                    <span className="font-mono-tech text-[#D9A45B]">
                      {settings.speechSpeed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="speed-range"
                    type="range"
                    min={0.75}
                    max={1.4}
                    step={0.05}
                    value={settings.speechSpeed}
                    onChange={(e) => updateSettings({ speechSpeed: Number(e.target.value) })}
                    className="mt-2 w-full accent-[#D9A45B]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="volume-range" className="text-[#C7CAD1]">
                      Playback Volume
                    </label>
                    <span className="font-mono-tech text-[#D9A45B]">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    id="volume-range"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                    className="mt-2 w-full accent-[#D9A45B]"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-[#161A22] px-3.5 py-3">
                  <div>
                    <span className="block text-xs font-medium text-[#F4F2ED]">
                      Automatic Playback
                    </span>
                    <span className="block text-[11px] text-[#8D93A0]">
                      Speak each Batticaloa Tamil segment immediately in order
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoPlay}
                    onChange={(e) => updateSettings({ autoPlay: e.target.checked })}
                    className="h-4 w-4 accent-[#D9A45B]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-[#161A22] px-3.5 py-3">
                  <div>
                    <span className="block text-xs font-medium text-[#F4F2ED]">
                      Show Original Sinhala Transcript
                    </span>
                    <span className="block text-[11px] text-[#8D93A0]">
                      Display side-by-side Sinhala text alongside Tamil
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showOriginalSinhala}
                    onChange={(e) => updateSettings({ showOriginalSinhala: e.target.checked })}
                    className="h-4 w-4 accent-[#D9A45B]"
                  />
                </label>
              </div>

              {/* Audio Processing & VAD */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8D93A0]">
                  Audio Processing &amp; VAD
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updateSettings({ vadSensitivity: level })}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium capitalize transition ${
                        settings.vadSensitivity === level
                          ? 'border-[#D9A45B] bg-[#D9A45B]/15 text-[#D9A45B]'
                          : 'border-white/[0.08] bg-[#161A22] text-[#9DA2AD]'
                      }`}
                    >
                      {level} VAD
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="vad-silence" className="text-[#C7CAD1]">
                      Pause Segmentation Delay
                    </label>
                    <span className="font-mono-tech text-[#9DA2AD]">{settings.vadSilenceMs} ms</span>
                  </div>
                  <input
                    id="vad-silence"
                    type="range"
                    min={400}
                    max={1400}
                    step={50}
                    value={settings.vadSilenceMs}
                    onChange={(e) => updateSettings({ vadSilenceMs: Number(e.target.value) })}
                    className="mt-2 w-full accent-[#D9A45B]"
                  />
                </div>

                {[
                  { key: 'noiseSuppression', label: 'Browser Noise Suppression' },
                  { key: 'echoCancellation', label: 'Echo Cancellation' },
                  { key: 'autoGainControl', label: 'Auto Gain Control' },
                ].map((item) => {
                  const k = item.key as 'noiseSuppression' | 'echoCancellation' | 'autoGainControl';
                  return (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-[#161A22] px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-[#D6D8DD]">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={settings[k]}
                        onChange={(e) => updateSettings({ [k]: e.target.checked })}
                        className="h-4 w-4 accent-[#D9A45B]"
                      />
                    </label>
                  );
                })}
              </div>

              {/* Backend Provider Diagnostics */}
              {providerHealth && (
                <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#0B0D10] p-3.5 text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-[#8D93A0]">
                    Server Provider Status
                  </span>
                  <div className="flex justify-between text-[#C7CAD1]">
                    <span>Speech-to-Text (si-LK)</span>
                    <span className={providerHealth.stt.configured ? 'text-[#48B58A]' : 'text-[#D9A45B]'}>
                      {providerHealth.stt.configured ? providerHealth.stt.mode : 'Mock fallback'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#C7CAD1]">
                    <span>Cloud Translation</span>
                    <span
                      className={
                        providerHealth.translation.configured ? 'text-[#48B58A]' : 'text-[#D9A45B]'
                      }
                    >
                      {providerHealth.translation.configured ? 'Configured' : 'Mock fallback'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#C7CAD1]">
                    <span>Gemini Dialect Adapter</span>
                    <span
                      className={
                        providerHealth.dialectGemini.configured
                          ? 'text-[#48B58A]'
                          : 'text-[#D9A45B]'
                      }
                    >
                      {providerHealth.dialectGemini.configured
                        ? providerHealth.dialectGemini.model
                        : 'Mock fallback'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#C7CAD1]">
                    <span>Tamil TTS (ta-IN)</span>
                    <span className={providerHealth.tts.configured ? 'text-[#48B58A]' : 'text-[#D9A45B]'}>
                      {providerHealth.tts.configured ? 'Configured' : 'Browser fallback'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
