import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useEdith } from '../stores/useEdithStore';
import { Header } from '../components/Header';
import { ListeningStage } from '../components/ListeningStage';
import { TranslationPanels } from '../components/TranslationPanels';
import { FooterControls } from '../components/FooterControls';
import { SettingsModal } from '../components/SettingsModal';
import { DialectDrawer } from '../components/DialectDrawer';

export const DashboardPage: React.FC = () => {
  const { errorBanner, dismissError } = useEdith();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dialectOpen, setDialectOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D10] text-[#F4F2ED]">
      <Header
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenDialect={() => setDialectOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
        {errorBanner && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-[#E06D6D]/35 bg-[#E06D6D]/10 px-4 py-3 text-xs text-[#F5C0C0]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#E06D6D]" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={dismissError}
              aria-label="Dismiss error"
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <ListeningStage />
        <TranslationPanels />
      </main>

      <FooterControls />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <DialectDrawer open={dialectOpen} onClose={() => setDialectOpen(false)} />
    </div>
  );
};
