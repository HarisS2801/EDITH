import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Edit3, Play, Volume2, X } from 'lucide-react';
import type { TranslationSegment } from '../types';
import { useEdith } from '../stores/useEdithStore';

const STATUS_STYLES: Record<
  TranslationSegment['status'],
  { label: string; badgeClass: string }
> = {
  transcribing: {
    label: 'Transcribing',
    badgeClass: 'border-[#D9A45B]/30 bg-[#D9A45B]/10 text-[#D9A45B]',
  },
  translating: {
    label: 'Translating',
    badgeClass: 'border-[#D9A45B]/30 bg-[#D9A45B]/10 text-[#D9A45B]',
  },
  adapting: {
    label: 'Adapting Dialect',
    badgeClass: 'border-[#D9A45B]/30 bg-[#D9A45B]/10 text-[#D9A45B]',
  },
  synthesizing: {
    label: 'Synthesizing',
    badgeClass: 'border-[#D9A45B]/30 bg-[#D9A45B]/10 text-[#D9A45B]',
  },
  ready: {
    label: 'Queued',
    badgeClass: 'border-white/15 bg-white/5 text-[#D6D8DD]',
  },
  playing: {
    label: 'Speaking',
    badgeClass: 'border-[#48B58A]/40 bg-[#48B58A]/15 text-[#48B58A]',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'border-white/10 bg-white/[0.04] text-[#9DA2AD]',
  },
  low_confidence: {
    label: 'Low Confidence',
    badgeClass: 'border-[#D9A45B]/45 bg-[#D9A45B]/15 text-[#D9A45B]',
  },
  unintelligible: {
    label: 'No Clear Meaning',
    badgeClass: 'border-white/15 bg-white/[0.05] text-[#9DA2AD]',
  },
  error: {
    label: 'Failed',
    badgeClass: 'border-[#E06D6D]/40 bg-[#E06D6D]/10 text-[#E06D6D]',
  },
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export const TranslationPanels: React.FC = () => {
  const {
    segments,
    interimTranscript,
    settings,
    playingSegmentId,
    replaySegment,
    saveCorrection,
  } = useEdith();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCorrection, setDraftCorrection] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [showLiteralId, setShowLiteralId] = useState<string | null>(null);

  const openCorrection = (seg: TranslationSegment) => {
    setEditingId(seg.id);
    setDraftCorrection(seg.userCorrectedText || seg.batticaloaTamilText);
    setDraftNotes('');
  };

  const handleSaveCorrection = async (seg: TranslationSegment) => {
    if (!draftCorrection.trim()) return;
    await saveCorrection({
      segmentId: seg.id,
      sinhalaText: seg.sinhalaText,
      literalTamilText: seg.literalTamilText,
      suggestedBatticaloaTamil: seg.batticaloaTamilText,
      correctedBatticaloaTamil: draftCorrection.trim(),
      notes: draftNotes.trim() || undefined,
    });
    setEditingId(null);
  };

  const showTwoColumns = settings.showOriginalSinhala;

  return (
    <section
      aria-label="Live translation feed"
      className={`grid gap-4 ${showTwoColumns ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}
    >
      {/* Panel 1: Original Sinhala Transcript */}
      {showTwoColumns && (
        <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#12151B]">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#F4F2ED]">Original Sinhala</h2>
              <p className="text-[11px] text-[#8D93A0]">Live speech transcript (si-LK)</p>
            </div>
            <span className="font-mono-tech rounded-md border border-white/[0.08] bg-[#171B23] px-2 py-0.5 text-[11px] text-[#9DA2AD]">
              Most recent first
            </span>
          </div>

          <div className="flex max-h-[460px] flex-col gap-3 overflow-y-auto p-4">
            {interimTranscript && (
              <div className="rounded-xl border border-[#D9A45B]/30 bg-[#D9A45B]/[0.06] p-3.5">
                <div className="mb-1 flex items-center justify-between text-[11px] text-[#D9A45B]">
                  <span>Listening… (interim)</span>
                </div>
                <p className="font-sinhala text-sm leading-relaxed text-[#F4F2ED]/90">
                  {interimTranscript}
                </p>
              </div>
            )}

            {segments.length === 0 && !interimTranscript && (
              <div className="py-12 text-center text-xs text-[#676C77]">
                No Sinhala speech captured in this session yet.
              </div>
            )}

            <AnimatePresence initial={false}>
              {segments.map((seg) => {
                const statusInfo = STATUS_STYLES[seg.status];
                return (
                  <motion.article
                    key={`si-${seg.id}`}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl border border-white/[0.06] bg-[#161A22] p-4"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-[11px] text-[#676C77]">
                          #{seg.sequenceNumber}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[#8D93A0]">
                          {formatTime(seg.timestamp)}
                        </span>
                        {seg.isMock && (
                          <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-[#8D93A0]">
                            Demo
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <p className="font-sinhala text-[15px] leading-relaxed text-[#F4F2ED]">
                      {seg.sinhalaText}
                    </p>

                    {seg.dictionaryCorrections && seg.dictionaryCorrections.length > 0 && (
                      <p className="mt-2 text-[11px] text-[#48B58A]">
                        Dictionary matched:{' '}
                        {seg.dictionaryCorrections
                          .map((c) => `${c.original} → ${c.sinhala}`)
                          .join(', ')}
                      </p>
                    )}

                    {seg.confidence > 0 && seg.confidence < 0.72 && (
                      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#D9A45B]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Low recognition confidence ({Math.round(seg.confidence * 100)}%)
                      </p>
                    )}
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Panel 2: Batticaloa Tamil Translation */}
      <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#12151B]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#D9A45B]">Batticaloa Tamil</h2>
            <p className="text-[11px] text-[#8D93A0]">
              Natural conversational adaptation &amp; earphone output
            </p>
          </div>
          <span className="font-mono-tech rounded-md border border-[#D9A45B]/25 bg-[#D9A45B]/10 px-2 py-0.5 text-[11px] text-[#D9A45B]">
            ta · Batticaloa
          </span>
        </div>

        <div className="flex max-h-[460px] flex-col gap-3 overflow-y-auto p-4">
          {segments.length === 0 && (
            <div className="py-12 text-center text-xs text-[#676C77]">
              Translated Batticaloa Tamil will appear and play automatically here.
            </div>
          )}

          <AnimatePresence initial={false}>
            {segments.map((seg) => {
              const statusInfo = STATUS_STYLES[seg.status];
              const isPlaying = playingSegmentId === seg.id;
              const displayTamil = seg.userCorrectedText || seg.batticaloaTamilText;

              return (
                <motion.article
                  key={`ta-${seg.id}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-xl border p-4 transition-colors ${
                    isPlaying
                      ? 'border-[#48B58A]/50 bg-[#17211D]'
                      : 'border-white/[0.07] bg-[#171B23]'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[11px] text-[#676C77]">
                        #{seg.sequenceNumber}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#8D93A0]">
                        {formatTime(seg.timestamp)}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openCorrection(seg)}
                        disabled={!displayTamil}
                        title="Suggest or save a better Batticaloa Tamil phrasing"
                        className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#12151B] px-2 py-1 text-[11px] text-[#9DA2AD] transition hover:border-white/20 hover:text-[#F4F2ED] disabled:opacity-40"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span className="hidden sm:inline">Correct</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void replaySegment(seg)}
                        disabled={!displayTamil}
                        aria-label={`Play translation segment ${seg.sequenceNumber}`}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-40 ${
                          isPlaying
                            ? 'border-[#48B58A]/50 bg-[#48B58A]/20 text-[#48B58A]'
                            : 'border-[#D9A45B]/35 bg-[#D9A45B]/10 text-[#D9A45B] hover:bg-[#D9A45B]/20'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Playing</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 fill-current" />
                            <span>Play</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {seg.errorMessage ? (
                    <p className="text-xs text-[#E06D6D]">{seg.errorMessage}</p>
                  ) : seg.status === 'unintelligible' || seg.isMeaningful === false ? (
                    <p className="text-xs italic text-[#9DA2AD]">
                      {seg.rejectionReason ||
                        'Sentence has no clear Sinhala meaning — translation and audio skipped.'}
                    </p>
                  ) : displayTamil ? (
                    <p className="font-tamil text-[16px] leading-relaxed text-[#F4F2ED]">
                      {displayTamil}
                    </p>
                  ) : (
                    <p className="text-xs italic text-[#8D93A0]">Adapting into Batticaloa Tamil…</p>
                  )}

                  {seg.userCorrectedText && (
                    <p className="mt-1.5 text-[11px] text-[#48B58A]">
                      Corrected by user for future dialect review
                    </p>
                  )}

                  {/* Optional literal translation & latency inspection */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#676C77]">
                    {seg.literalTamilText && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowLiteralId((prev) => (prev === seg.id ? null : seg.id))
                        }
                        className="hover:text-[#9DA2AD]"
                      >
                        {showLiteralId === seg.id ? 'Hide literal Tamil' : 'Compare literal Tamil'}
                      </button>
                    )}

                    {seg.latencyMs && (
                      <span className="font-mono-tech">
                        {seg.latencyMs.totalMs} ms total
                      </span>
                    )}
                  </div>

                  {showLiteralId === seg.id && seg.literalTamilText && (
                    <p className="font-tamil mt-2 rounded-lg border border-white/[0.06] bg-[#12151B] px-3 py-2 text-xs text-[#9DA2AD]">
                      Literal: {seg.literalTamilText}
                    </p>
                  )}

                  {/* Inline Dialect Correction Editor */}
                  {editingId === seg.id && (
                    <div className="mt-3 rounded-xl border border-[#D9A45B]/30 bg-[#111419] p-3">
                      <label className="block text-[11px] font-medium text-[#D9A45B]">
                        Edit Batticaloa Town Tamil phrasing
                      </label>
                      <textarea
                        rows={2}
                        value={draftCorrection}
                        onChange={(e) => setDraftCorrection(e.target.value)}
                        className="font-tamil mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0D10] p-2 text-sm text-[#F4F2ED] focus:border-[#D9A45B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="Optional note (e.g., preferred local word)"
                        className="mt-2 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-1.5 text-xs text-[#F4F2ED] placeholder-[#676C77] focus:border-[#D9A45B] focus:outline-none"
                      />
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#9DA2AD] hover:text-[#F4F2ED]"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveCorrection(seg)}
                          className="flex items-center gap-1 rounded-lg bg-[#D9A45B] px-3 py-1 text-xs font-semibold text-[#0B0D10]"
                        >
                          <Check className="h-3 w-3" />
                          Save Correction
                        </button>
                      </div>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
