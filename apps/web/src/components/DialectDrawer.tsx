import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Plus, X } from 'lucide-react';
import type { DialectGlossaryEntry } from '../types';
import { useEdith } from '../stores/useEdithStore';

interface DialectDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const DialectDrawer: React.FC<DialectDrawerProps> = ({ open, onClose }) => {
  const { glossary, examples, corrections, createGlossaryItem } = useEdith();
  const [tab, setTab] = useState<'glossary' | 'examples' | 'corrections'>('glossary');

  const [standardTamil, setStandardTamil] = useState('');
  const [batticaloaTamil, setBatticaloaTamil] = useState('');
  const [sinhalaCue, setSinhalaCue] = useState('');
  const [category, setCategory] = useState<DialectGlossaryEntry['category']>('vocabulary');
  const [usageNote, setUsageNote] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!standardTamil.trim() || !batticaloaTamil.trim()) return;
    await createGlossaryItem({
      standardTamil: standardTamil.trim(),
      batticaloaTamil: batticaloaTamil.trim(),
      sinhalaCue: sinhalaCue.trim() || undefined,
      category,
      usageNote: usageNote.trim() || 'Added via EDITH UI',
    });
    setStandardTamil('');
    setBatticaloaTamil('');
    setSinhalaCue('');
    setUsageNote('');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/70 backdrop-blur-sm">
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            aria-label="Batticaloa Tamil Dialect Lexicon"
            className="flex h-full w-full max-w-lg flex-col border-l border-white/[0.08] bg-[#111419]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#F4F2ED]">
                  Batticaloa Tamil Lexicon
                </h2>
                <p className="text-xs text-[#8D93A0]">
                  Configurable glossary, examples &amp; native speaker review queue
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialect lexicon"
                className="rounded-lg border border-white/[0.08] p-1.5 text-[#9DA2AD] hover:text-[#F4F2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1 border-b border-white/[0.06] px-6 py-2.5 text-xs">
              {(
                [
                  { id: 'glossary', label: `Glossary (${glossary.length})` },
                  { id: 'examples', label: `Examples (${examples.length})` },
                  { id: 'corrections', label: `Corrections (${corrections.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 font-medium transition ${
                    tab === t.id
                      ? 'bg-[#D9A45B]/15 text-[#D9A45B]'
                      : 'text-[#9DA2AD] hover:text-[#F4F2ED]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              <div className="rounded-xl border border-[#D9A45B]/25 bg-[#D9A45B]/[0.06] p-3 text-[11px] text-[#D7D2C8]">
                Entries marked <strong>Pending Native Review</strong> are starter guidance and must
                be verified by a native Batticaloa Town speaker before being treated as authoritative.
              </div>

              {tab === 'glossary' && (
                <>
                  <form
                    onSubmit={(e) => void handleAdd(e)}
                    className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#161A22] p-3.5 text-xs"
                  >
                    <p className="font-medium text-[#F4F2ED]">Add Glossary Mapping</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Standard Tamil"
                        value={standardTamil}
                        onChange={(e) => setStandardTamil(e.target.value)}
                        className="font-tamil rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-[#F4F2ED] placeholder-[#676C77]"
                      />
                      <input
                        type="text"
                        placeholder="Batticaloa Tamil"
                        value={batticaloaTamil}
                        onChange={(e) => setBatticaloaTamil(e.target.value)}
                        className="font-tamil rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-[#F4F2ED] placeholder-[#676C77]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Sinhala cue (optional)"
                        value={sinhalaCue}
                        onChange={(e) => setSinhalaCue(e.target.value)}
                        className="font-sinhala rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-[#F4F2ED] placeholder-[#676C77]"
                      />
                      <select
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as DialectGlossaryEntry['category'])
                        }
                        className="rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-[#F4F2ED]"
                      >
                        <option value="vocabulary">Vocabulary</option>
                        <option value="pronoun">Pronoun</option>
                        <option value="verb_ending">Verb Ending</option>
                        <option value="respectful">Respectful</option>
                        <option value="greeting">Greeting</option>
                        <option value="connector">Connector</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="Usage context / note"
                      value={usageNote}
                      onChange={(e) => setUsageNote(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-[#F4F2ED] placeholder-[#676C77]"
                    />
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 rounded-lg bg-[#D9A45B] px-3 py-1.5 font-semibold text-[#0B0D10]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Submit for Review
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {glossary.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-white/[0.07] bg-[#161A22] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-white/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#9DA2AD]">
                            {entry.category}
                          </span>
                          {entry.validationStatus === 'native_validated' ? (
                            <span className="flex items-center gap-1 text-[11px] text-[#48B58A]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Native Validated
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] text-[#D9A45B]">
                              <AlertCircle className="h-3.5 w-3.5" />
                              Pending Native Review
                            </span>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] text-[#676C77]">Standard Tamil</span>
                            <p className="font-tamil text-sm text-[#C7CAD1]">
                              {entry.standardTamil}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#D9A45B]">Batticaloa Tamil</span>
                            <p className="font-tamil text-sm font-medium text-[#F4F2ED]">
                              {entry.batticaloaTamil}
                            </p>
                          </div>
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#8D93A0]">{entry.usageNote}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'examples' && (
                <div className="space-y-3">
                  {examples.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-white/[0.07] bg-[#161A22] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#8D93A0]">{ex.context}</span>
                        <span
                          className={
                            ex.validationStatus === 'native_validated'
                              ? 'text-[#48B58A]'
                              : 'text-[#D9A45B]'
                          }
                        >
                          {ex.validationStatus === 'native_validated'
                            ? 'Native Validated'
                            : 'Pending Native Review'}
                        </span>
                      </div>
                      <p className="font-sinhala mt-2 text-xs text-[#9DA2AD]">{ex.sinhala}</p>
                      <p className="font-tamil mt-1 text-xs text-[#676C77]">
                        Literal: {ex.literalTamil}
                      </p>
                      <p className="font-tamil mt-1.5 text-sm font-medium text-[#F4F2ED]">
                        {ex.batticaloaTamil}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'corrections' && (
                <div className="space-y-3">
                  {corrections.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#676C77]">
                      No user corrections submitted yet. Click &ldquo;Correct&rdquo; on any Tamil
                      card to log an improved phrasing.
                    </p>
                  ) : (
                    corrections.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/[0.07] bg-[#161A22] p-3.5 text-xs"
                      >
                        <p className="font-sinhala text-[#9DA2AD]">{c.sinhalaText}</p>
                        <p className="font-tamil mt-1 text-[#676C77] line-through">
                          {c.suggestedBatticaloaTamil}
                        </p>
                        <p className="font-tamil mt-1 text-sm font-medium text-[#48B58A]">
                          {c.correctedBatticaloaTamil}
                        </p>
                        {c.notes && <p className="mt-1 text-[11px] text-[#8D93A0]">{c.notes}</p>}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
