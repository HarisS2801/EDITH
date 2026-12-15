import React from 'react';
import { BookOpen, Settings, Wifi, WifiOff } from 'lucide-react';
import { useEdith } from '../stores/useEdithStore';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenDialect: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenDialect }) => {
  const { connectionStatus, mockMode } = useEdith();

  const statusMeta = {
    connected: {
      label: 'Connected',
      dot: 'bg-[#48B58A]',
      text: 'text-[#48B58A]',
      icon: Wifi,
    },
    connecting: {
      label: 'Connecting',
      dot: 'bg-[#D9A45B]',
      text: 'text-[#D9A45B]',
      icon: Wifi,
    },
    reconnecting: {
      label: 'Reconnecting',
      dot: 'bg-[#D9A45B]',
      text: 'text-[#D9A45B]',
      icon: Wifi,
    },
    disconnected: {
      label: 'Offline',
      dot: 'bg-[#676C77]',
      text: 'text-[#9DA2AD]',
      icon: WifiOff,
    },
    error: {
      label: 'Link Issue',
      dot: 'bg-[#E06D6D]',
      text: 'text-[#E06D6D]',
      icon: WifiOff,
    },
  }[connectionStatus];

  const StatusIcon = statusMeta.icon;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0D10]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand Logo & Wordmark */}
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151921]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12H7.5M16.5 12H20M9.5 6.5V17.5M14.5 9V15"
                stroke="#D9A45B"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="9.25" stroke="rgba(244,242,237,0.22)" strokeWidth="1.2" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-[0.14em] text-[#F4F2ED]">
                EDITH
              </span>
              {mockMode && (
                <span className="rounded-md border border-[#D9A45B]/30 bg-[#D9A45B]/10 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[#D9A45B]">
                  DEMO MODE
                </span>
              )}
            </div>
            <p className="hidden text-xs text-[#8D93A0] sm:block">
              Understand Sinhala. Hear it in Tamil.
            </p>
          </div>
        </div>

        {/* Status & Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div
            title={`WebSocket status: ${statusMeta.label}`}
            className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#13171E] px-3 py-1.5 text-xs"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            <StatusIcon className={`h-3.5 w-3.5 ${statusMeta.text}`} />
            <span className="hidden text-[#D6D8DD] sm:inline">{statusMeta.label}</span>
          </div>

          <button
            type="button"
            onClick={onOpenDialect}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#13171E] px-3 py-1.5 text-xs font-medium text-[#D6D8DD] transition hover:border-white/20 hover:bg-[#191E28]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#D9A45B]" />
            <span className="hidden sm:inline">Dialect Lexicon</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#13171E] px-3 py-1.5 text-xs font-medium text-[#D6D8DD] transition hover:border-white/20 hover:bg-[#191E28]"
          >
            <Settings className="h-3.5 w-3.5 text-[#9DA2AD]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
