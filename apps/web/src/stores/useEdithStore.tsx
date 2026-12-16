import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_EDITH_SETTINGS,
  interpretSinglishOrSinhala,
  type ConnectionStatus,
  type DialectExampleSentence,
  type DialectGlossaryEntry,
  type EarphoneStatus,
  type EdithSettings,
  type ListeningState,
  type ProviderHealth,
  type ServerWsEvent,
  type SimulationScenario,
  type TranslationSegment,
  type UserCorrectionRecord,
  type VoiceGender,
  type VoiceOption,
} from '../types';
import { AudioCaptureService } from '../services/audioCapture';
import { AudioPlaybackQueue } from '../services/audioPlaybackQueue';
import { BrowserSpeechRecognitionService } from '../services/browserSpeechRecognition';
import {
  addGlossaryEntry,
  fetchCorrections,
  fetchDialectData,
  fetchHealth,
  fetchVoices,
  submitCorrection,
  testTextPipeline,
} from '../services/apiClient';
import {
  FALLBACK_TAMIL_VOICES,
  MOCK_INITIAL_SEGMENTS,
  SEED_EXAMPLES_PREVIEW,
  SEED_GLOSSARY_PREVIEW,
  SIMULATION_SCENARIOS,
} from '../services/mockConversationData';
import { EdithWsClient } from '../services/wsClient';

const SETTINGS_STORAGE_KEY = 'edith.settings.v1';
const PRIVACY_STORAGE_KEY = 'edith.privacyAccepted.v1';

interface EdithContextValue {
  settings: EdithSettings;
  updateSettings: (patch: Partial<EdithSettings>) => void;
  listeningState: ListeningState;
  connectionStatus: ConnectionStatus;
  providerHealth: ProviderHealth | null;
  mockMode: boolean;
  segments: TranslationSegment[];
  interimTranscript: string;
  isSpeechActive: boolean;
  simulatedEnergy: number;
  analyserNode: AnalyserNode | null;
  playingSegmentId: string | null;
  queuedAudioCount: number;
  muted: boolean;
  toggleMute: () => void;
  elapsedSeconds: number;
  earphoneStatus: EarphoneStatus;
  voices: VoiceOption[];
  glossary: DialectGlossaryEntry[];
  examples: DialectExampleSentence[];
  corrections: UserCorrectionRecord[];
  privacyAccepted: boolean;
  acceptPrivacy: () => void;
  errorBanner: string | null;
  dismissError: () => void;
  micPermissionError: string | null;
  startListening: () => Promise<void>;
  pauseListening: () => void;
  resumeListening: () => void;
  stopListening: () => void;
  clearConversation: () => void;
  replaySegment: (segment: TranslationSegment) => Promise<void>;
  previewVoice: (voiceId?: string) => Promise<void>;
  runSimulationScenario: (scenario: SimulationScenario) => Promise<void>;
  runQuickTextInterpret: (sinhalaText: string) => Promise<void>;
  saveCorrection: (payload: {
    segmentId: string;
    sinhalaText: string;
    literalTamilText: string;
    suggestedBatticaloaTamil: string;
    correctedBatticaloaTamil: string;
    notes?: string;
  }) => Promise<void>;
  createGlossaryItem: (payload: {
    standardTamil: string;
    batticaloaTamil: string;
    sinhalaCue?: string;
    category: DialectGlossaryEntry['category'];
    usageNote: string;
  }) => Promise<void>;
}

const EdithContext = createContext<EdithContextValue | null>(null);

function loadStoredSettings(): EdithSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_EDITH_SETTINGS;
    return { ...DEFAULT_EDITH_SETTINGS, ...(JSON.parse(raw) as Partial<EdithSettings>) };
  } catch {
    return DEFAULT_EDITH_SETTINGS;
  }
}

export const EdithProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<EdithSettings>(loadStoredSettings);
  const [listeningState, setListeningState] = useState<ListeningState>('idle');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [providerHealth, setProviderHealth] = useState<ProviderHealth | null>(null);
  const [mockMode, setMockMode] = useState<boolean>(true);

  const [segments, setSegments] = useState<TranslationSegment[]>(MOCK_INITIAL_SEGMENTS);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [isSpeechActive, setIsSpeechActive] = useState<boolean>(false);
  const [simulatedEnergy, setSimulatedEnergy] = useState<number>(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [playingSegmentId, setPlayingSegmentId] = useState<string | null>(null);
  const [queuedAudioCount, setQueuedAudioCount] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [micPermissionError, setMicPermissionError] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(() => {
    return localStorage.getItem(PRIVACY_STORAGE_KEY) === 'true';
  });

  const [voices, setVoices] = useState<VoiceOption[]>(FALLBACK_TAMIL_VOICES);
  const [glossary, setGlossary] = useState<DialectGlossaryEntry[]>(SEED_GLOSSARY_PREVIEW);
  const [examples, setExamples] = useState<DialectExampleSentence[]>(SEED_EXAMPLES_PREVIEW);
  const [corrections, setCorrections] = useState<UserCorrectionRecord[]>([]);
  const [earphoneStatus, setEarphoneStatus] = useState<EarphoneStatus>({
    detected: false,
    label: 'Default Audio Output',
    deviceCount: 1,
    isBluetoothOrHeadset: false,
  });

  const sessionIdRef = useRef<string>(`edith-${crypto.randomUUID().slice(0, 8)}`);
  const sequenceRef = useRef<number>(1);
  const settingsRef = useRef<EdithSettings>(settings);
  settingsRef.current = settings;
  const voicesRef = useRef<VoiceOption[]>(voices);
  voicesRef.current = voices;
  const mockModeRef = useRef<boolean>(mockMode);
  mockModeRef.current = mockMode;

  const getVoiceGender = useCallback((voiceId: string): VoiceGender | undefined => {
    return voicesRef.current.find((v) => v.id === voiceId)?.gender;
  }, []);

  const wsRef = useRef<EdithWsClient | null>(null);
  const captureRef = useRef<AudioCaptureService | null>(null);
  const browserSpeechRef = useRef<BrowserSpeechRecognitionService | null>(null);
  const playbackRef = useRef<AudioPlaybackQueue | null>(null);
  const listeningStateRef = useRef<ListeningState>(listeningState);
  listeningStateRef.current = listeningState;
  const runQuickTextRef = useRef<(text: string) => Promise<void>>(async () => {});

  // Initialize Playback Queue once
  if (!playbackRef.current) {
    playbackRef.current = new AudioPlaybackQueue({
      onPlaybackStart: (segmentId) => {
        setPlayingSegmentId(segmentId);
        setSegments((prev) =>
          prev.map((s) => (s.id === segmentId ? { ...s, status: 'playing' } : s))
        );
        // Prevent mobile audio-focus conflict & speaker echo while speaking Tamil
        if (browserSpeechRef.current && listeningStateRef.current === 'listening') {
          browserSpeechRef.current.pause();
        }
      },
      onPlaybackEnd: (segmentId, sequenceNumber) => {
        setPlayingSegmentId((curr) => (curr === segmentId ? null : curr));
        setSegments((prev) =>
          prev.map((s) =>
            s.id === segmentId && s.status === 'playing' ? { ...s, status: 'completed' } : s
          )
        );
        wsRef.current?.send({
          type: 'audio.playback.completed',
          sessionId: sessionIdRef.current,
          sequenceNumber,
          segmentId,
        });
        if (browserSpeechRef.current && listeningStateRef.current === 'listening') {
          globalThis.setTimeout(() => {
            if (browserSpeechRef.current && listeningStateRef.current === 'listening') {
              browserSpeechRef.current.resume();
            }
          }, 250);
        }
      },
      onQueueChange: (count) => {
        setQueuedAudioCount(count);
      },
    });
  }

  // Detect audio output devices (earphones / headphones)
  const refreshAudioOutputs = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter((d) => d.kind === 'audiooutput');
      const headset = outputs.find((d) =>
        /headphone|earphone|airpods|buds|headset|bluetooth|hands-free|usb audio/i.test(d.label)
      );
      setEarphoneStatus({
        detected: Boolean(headset),
        label: headset?.label || outputs[0]?.label || 'System Audio Output',
        deviceCount: outputs.length || 1,
        isBluetoothOrHeadset: Boolean(headset),
      });
    } catch {
      // Ignore enumerateDevices restrictions before permission
    }
  }, []);

  useEffect(() => {
    void refreshAudioOutputs();
    const handler = () => void refreshAudioOutputs();
    navigator.mediaDevices?.addEventListener?.('devicechange', handler);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', handler);
    };
  }, [refreshAudioOutputs]);

  // Load backend metadata if server is running
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const health = await fetchHealth();
        if (!active) return;
        setProviderHealth(health);
        setMockMode(health.mockMode);
      } catch {
        if (!active) return;
        setMockMode(true);
      }

      try {
        const v = await fetchVoices();
        if (active && v.voices.length > 0) setVoices(v.voices);
      } catch {
        // Keep curated fallback voices in Phase 1 prototype mode
      }

      try {
        const d = await fetchDialectData();
        if (active) {
          setGlossary(d.glossary);
          setExamples(d.examples);
        }
      } catch {
        // Keep starter glossary preview
      }

      try {
        const c = await fetchCorrections();
        if (active) setCorrections(c);
      } catch {
        // Ignore when offline
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Handle Server WebSocket Events
  const handleServerEvent = useCallback((event: ServerWsEvent) => {
    switch (event.type) {
      case 'session.started': {
        setMockMode(event.mockMode);
        break;
      }
      case 'transcript.partial': {
        setInterimTranscript(event.sinhalaText);
        break;
      }
      case 'transcript.final': {
        setInterimTranscript('');
        setSegments((prev) => {
          const exists = prev.some((s) => s.id === event.segmentId);
          const nextSeg: TranslationSegment = {
            id: event.segmentId,
            sessionId: event.sessionId,
            sequenceNumber: event.sequenceNumber,
            timestamp: event.timestamp,
            sinhalaText: event.sinhalaText,
            literalTamilText: '',
            batticaloaTamilText: '',
            confidence: event.confidence,
            status: event.isLowConfidence ? 'low_confidence' : 'translating',
            isMock: event.isMock,
          };
          if (exists) {
            return prev.map((s) => (s.id === event.segmentId ? { ...s, ...nextSeg } : s));
          }
          return [nextSeg, ...prev];
        });
        break;
      }
      case 'translation.completed': {
        const unintelligible = event.isMeaningful === false;
        setSegments((prev) =>
          prev.map((s) =>
            s.id === event.segmentId
              ? {
                  ...s,
                  sinhalaText: event.sinhalaText,
                  literalTamilText: event.literalTamilText,
                  batticaloaTamilText: event.batticaloaTamilText,
                  latencyMs: event.latencyMs,
                  status: unintelligible ? 'unintelligible' : 'synthesizing',
                  isMeaningful: event.isMeaningful,
                  rejectionReason: event.rejectionReason,
                  dictionaryCorrections: event.dictionaryCorrections,
                  isMock: event.isMock,
                }
              : s
          )
        );
        if (unintelligible) {
          playbackRef.current?.skipSequence(event.sequenceNumber);
        }
        break;
      }
      case 'audio.ready': {
        const currentSettings = settingsRef.current;
        let batticaloaText = '';
        setSegments((prev) =>
          prev.map((s) => {
            if (s.id !== event.segmentId) return s;
            batticaloaText = s.batticaloaTamilText;
            return {
              ...s,
              audioBase64: event.audioBase64,
              audioMimeType: event.audioMimeType,
              voiceId: event.voiceId || currentSettings.voiceId,
              latencyMs: event.latencyMs,
              status: currentSettings.autoPlay ? 'ready' : 'completed',
              isMock: event.isMock,
            };
          })
        );

        if (currentSettings.autoPlay) {
          const activeVoiceId = event.voiceId || currentSettings.voiceId;
          playbackRef.current?.enqueue({
            segmentId: event.segmentId,
            sequenceNumber: event.sequenceNumber,
            audioBase64: event.audioBase64 || undefined,
            audioMimeType: event.audioMimeType,
            fallbackText: batticaloaText || undefined,
            voiceId: activeVoiceId,
            voiceGender: getVoiceGender(activeVoiceId),
            speechSpeed: currentSettings.speechSpeed,
            volume: currentSettings.volume,
          });
        } else {
          playbackRef.current?.skipSequence(event.sequenceNumber);
        }
        break;
      }
      case 'session.error': {
        setErrorBanner(event.message);
        if (event.sequenceNumber !== undefined) {
          playbackRef.current?.skipSequence(event.sequenceNumber);
        }
        if (event.segmentId) {
          setSegments((prev) =>
            prev.map((s) =>
              s.id === event.segmentId
                ? { ...s, status: 'error', errorMessage: event.message }
                : s
            )
          );
        }
        if (!event.recoverable) {
          setListeningState('error');
        }
        break;
      }
      default:
        break;
    }
  }, []);

  // Connect WebSocket on mount
  useEffect(() => {
    const client = new EdithWsClient({
      onStatusChange: (status) => setConnectionStatus(status),
      onEvent: handleServerEvent,
    });
    wsRef.current = client;
    client.connect();

    return () => {
      client.disconnect();
      captureRef.current?.stop();
      browserSpeechRef.current?.stop();
      playbackRef.current?.stopCurrent();
    };
  }, [handleServerEvent]);

  // Session duration timer
  useEffect(() => {
    if (listeningState !== 'listening') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [listeningState]);

  const updateSettings = useCallback((patch: Partial<EdithSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      captureRef.current?.updateSettings(next);
      playbackRef.current?.setVolume(next.volume);
      wsRef.current?.send({
        type: 'settings.update',
        sessionId: sessionIdRef.current,
        settings: patch,
      });
      return next;
    });
  }, []);

  const acceptPrivacy = useCallback(() => {
    setPrivacyAccepted(true);
    localStorage.setItem(PRIVACY_STORAGE_KEY, 'true');
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      playbackRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const startListening = useCallback(async () => {
    setMicPermissionError(null);
    setErrorBanner(null);

    if (!privacyAccepted) {
      setPrivacyAccepted(true);
      localStorage.setItem(PRIVACY_STORAGE_KEY, 'true');
    }

    const newSessionId = `edith-${crypto.randomUUID().slice(0, 8)}`;
    sessionIdRef.current = newSessionId;
    sequenceRef.current = 1;
    playbackRef.current?.reset(1);

    const backendConnected = Boolean(wsRef.current?.isOpen());

    // When no backend WebSocket is connected (e.g. GitHub Pages or offline Demo Mode),
    // use browser-native Web Speech API (si-LK) to catch live Sinhala speech directly.
    if (!backendConnected && BrowserSpeechRecognitionService.isSupported()) {
      const browserRec = new BrowserSpeechRecognitionService({
        onInterimTranscript: (text) => setInterimTranscript(text),
        onFinalTranscript: (text) => {
          void runQuickTextRef.current(text);
        },
        onSpeechActivity: (active, energy) => {
          setIsSpeechActive(active);
          setSimulatedEnergy(energy);
        },
        onError: (msg, fatal) => {
          if (fatal) {
            setMicPermissionError(msg);
            setListeningState('error');
          } else {
            setErrorBanner(msg);
          }
        },
      });

      try {
        browserRec.start();
        browserSpeechRef.current = browserRec;
        void refreshAudioOutputs();
        setElapsedSeconds(0);
        setListeningState('listening');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to start browser speech recognition.';
        setMicPermissionError(message);
        setListeningState('idle');
      }
      return;
    }

    const capture = new AudioCaptureService(settingsRef.current, {
      onSpeechActivity: (active, rms) => {
        setIsSpeechActive(active);
        setSimulatedEnergy(Math.min(1, rms * 18));
      },
      onSpeechSegment: (payload) => {
        if (!wsRef.current?.isOpen()) {
          setErrorBanner(
            'Live server is disconnected and this browser does not support built-in Sinhala speech recognition. Open in Chrome/Edge/Safari or start the EDITH server.'
          );
          return;
        }
        const seq = sequenceRef.current;
        sequenceRef.current += 1;
        wsRef.current.send({
          type: 'audio.segment',
          sessionId: sessionIdRef.current,
          sequenceNumber: seq,
          sampleRate: payload.sampleRate,
          encoding: 'LINEAR16',
          durationMs: payload.durationMs,
          audioBase64: payload.audioBase64,
        });
      },
      onError: (msg) => {
        setMicPermissionError(msg);
        setListeningState('error');
      },
    });

    try {
      await capture.start();
      captureRef.current = capture;
      setAnalyserNode(capture.getAnalyser());
      void refreshAudioOutputs();

      if (backendConnected) {
        wsRef.current?.send({
          type: 'session.start',
          sessionId: newSessionId,
          settings: settingsRef.current,
          privacyAccepted: true,
        });
      } else {
        setErrorBanner(
          'Browser speech recognition (si-LK) is unavailable on this browser and no EDITH backend is connected. Use Chrome/Edge/Safari for live mic translation, or type Sinhala/Singlish below.'
        );
      }

      setElapsedSeconds(0);
      setListeningState('listening');
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access in your browser site settings to listen to nearby Sinhala speech.'
          : err instanceof Error
            ? err.message
            : 'Unable to access microphone.';
      setMicPermissionError(message);
      setListeningState('idle');
    }
  }, [privacyAccepted, refreshAudioOutputs]);

  const pauseListening = useCallback(() => {
    captureRef.current?.pause();
    browserSpeechRef.current?.pause();
    wsRef.current?.send({ type: 'session.pause', sessionId: sessionIdRef.current });
    setIsSpeechActive(false);
    setListeningState('paused');
  }, []);

  const resumeListening = useCallback(() => {
    captureRef.current?.resume();
    browserSpeechRef.current?.resume();
    wsRef.current?.send({ type: 'session.resume', sessionId: sessionIdRef.current });
    setListeningState('listening');
  }, []);

  const stopListening = useCallback(() => {
    captureRef.current?.stop();
    captureRef.current = null;
    browserSpeechRef.current?.stop();
    browserSpeechRef.current = null;
    setAnalyserNode(null);
    setIsSpeechActive(false);
    setSimulatedEnergy(0);
    setInterimTranscript('');
    playbackRef.current?.stopCurrent();
    wsRef.current?.send({ type: 'session.stop', sessionId: sessionIdRef.current });
    setListeningState('idle');
  }, []);

  const clearConversation = useCallback(() => {
    playbackRef.current?.reset(sequenceRef.current);
    setSegments([]);
    setInterimTranscript('');
    setElapsedSeconds(0);
  }, []);

  const replaySegment = useCallback(async (segment: TranslationSegment) => {
    const activeVoiceId = settingsRef.current.voiceId;
    const text = segment.userCorrectedText || segment.batticaloaTamilText;
    const voiceChanged = Boolean(segment.voiceId && segment.voiceId !== activeVoiceId);

    let audioBase64 = voiceChanged ? undefined : segment.audioBase64;
    let audioMimeType = voiceChanged ? undefined : segment.audioMimeType;

    if (voiceChanged && !mockModeRef.current && text) {
      try {
        const res = await testTextPipeline({
          sinhalaText: segment.sinhalaText,
          voiceId: activeVoiceId,
          speechSpeed: settingsRef.current.speechSpeed,
          synthesizeAudio: true,
        });
        if (res.audioBase64) {
          audioBase64 = res.audioBase64;
          audioMimeType = res.audioMimeType;
        }
      } catch {
        // Fall back cleanly to browser speech synthesis with new voiceId
      }
    }

    await playbackRef.current?.playSingleNow({
      segmentId: segment.id,
      sequenceNumber: segment.sequenceNumber,
      audioBase64,
      audioMimeType,
      fallbackText: text,
      voiceId: activeVoiceId,
      voiceGender: getVoiceGender(activeVoiceId),
      speechSpeed: settingsRef.current.speechSpeed,
      volume: settingsRef.current.volume,
    });
  }, [getVoiceGender]);

  const previewVoice = useCallback(async (overrideVoiceId?: string) => {
    const activeVoiceId = overrideVoiceId || settingsRef.current.voiceId;
    const sampleTamil = 'வணக்கம், இது மட்டக்களப்பு தமிழ் குரல் சோதனை.';
    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;

    const isStaticGhPages =
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io') &&
      !(import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();

    if (!isStaticGhPages && !mockModeRef.current) {
      try {
        const res = await testTextPipeline({
          sinhalaText: 'ආයුබෝවන්, මේ කටහඬ පරීක්ෂාවයි.',
          voiceId: activeVoiceId,
          speechSpeed: settingsRef.current.speechSpeed,
          synthesizeAudio: true,
        });
        audioBase64 = res.audioBase64;
        audioMimeType = res.audioMimeType;
      } catch {
        // Fallback to browser voice synthesis
      }
    }

    await playbackRef.current?.playSingleNow({
      segmentId: `preview-${Date.now()}`,
      sequenceNumber: 0,
      audioBase64,
      audioMimeType,
      fallbackText: sampleTamil,
      voiceId: activeVoiceId,
      voiceGender: getVoiceGender(activeVoiceId),
      speechSpeed: settingsRef.current.speechSpeed,
      volume: settingsRef.current.volume,
    });
  }, [getVoiceGender]);

  const runSimulationScenario = useCallback(async (scenario: SimulationScenario) => {
    const seq = sequenceRef.current;
    sequenceRef.current += 1;
    const segmentId = `sim-${Date.now()}-${seq}`;

    setInterimTranscript(scenario.sinhalaText.slice(0, Math.ceil(scenario.sinhalaText.length * 0.55)) + '…');
    setIsSpeechActive(true);
    setSimulatedEnergy(0.75);

    await new Promise((r) => window.setTimeout(r, 420));
    setIsSpeechActive(false);
    setSimulatedEnergy(0);
    setInterimTranscript('');

    const newSegment: TranslationSegment = {
      id: segmentId,
      sessionId: sessionIdRef.current,
      sequenceNumber: seq,
      timestamp: new Date().toISOString(),
      sinhalaText: scenario.sinhalaText,
      literalTamilText: scenario.literalTamilText,
      batticaloaTamilText: scenario.batticaloaTamilText,
      confidence: scenario.confidence,
      status: settingsRef.current.autoPlay ? 'ready' : 'completed',
      isMock: true,
      latencyMs: { sttMs: 560, translationMs: 170, dialectMs: 380, ttsMs: 260, totalMs: 1370 },
    };

    setSegments((prev) => [newSegment, ...prev]);

    if (settingsRef.current.autoPlay) {
      const activeVoiceId = settingsRef.current.voiceId;
      playbackRef.current?.enqueue({
        segmentId,
        sequenceNumber: seq,
        fallbackText: scenario.batticaloaTamilText,
        voiceId: activeVoiceId,
        voiceGender: getVoiceGender(activeVoiceId),
        speechSpeed: settingsRef.current.speechSpeed,
        volume: settingsRef.current.volume,
      });
    }
  }, [getVoiceGender]);

  const runQuickTextInterpret = useCallback(async (sinhalaText: string) => {
    const trimmed = sinhalaText.trim();
    if (!trimmed) return;
    const seq = sequenceRef.current;
    sequenceRef.current += 1;
    const segmentId = `text-${Date.now()}-${seq}`;
    const activeVoiceId = settingsRef.current.voiceId;

    const pending: TranslationSegment = {
      id: segmentId,
      sessionId: sessionIdRef.current,
      sequenceNumber: seq,
      timestamp: new Date().toISOString(),
      sinhalaText: trimmed,
      literalTamilText: '',
      batticaloaTamilText: '',
      confidence: 1,
      status: 'translating',
    };
    setSegments((prev) => [pending, ...prev]);

    const isStaticGhPages =
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io') &&
      !(import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();

    let resolvedSinhala = trimmed;
    let literalTamil = '';
    let batticaloaTamil = '';
    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;
    let isMock = true;
    let isMeaningful = true;
    let rejectionReason: string | undefined;
    let dictionaryCorrections: Array<{ original: string; corrected: string; sinhala: string }> = [];

    try {
      if (isStaticGhPages) {
        const localResult = interpretSinglishOrSinhala(trimmed);
        isMeaningful = localResult.isMeaningful;
        rejectionReason = localResult.rejectionReason;
        dictionaryCorrections = localResult.dictionaryCorrections;
        resolvedSinhala =
          localResult.isMeaningful &&
          localResult.detectedScript === 'singlish' &&
          localResult.sinhalaText !== trimmed
            ? `${localResult.sinhalaText} (${trimmed})`
            : localResult.sinhalaText;
        literalTamil = localResult.literalTamilText;
        batticaloaTamil = localResult.batticaloaTamilText;
        isMock = true;
      } else {
        const result = await testTextPipeline({
          sinhalaText: trimmed,
          voiceId: activeVoiceId,
          speechSpeed: settingsRef.current.speechSpeed,
          synthesizeAudio: true,
        });
        isMeaningful = result.isMeaningful !== false;
        rejectionReason = result.rejectionReason;
        dictionaryCorrections = result.dictionaryCorrections ?? [];
        resolvedSinhala =
          isMeaningful && result.sinhalaText !== trimmed
            ? `${result.sinhalaText} (${trimmed})`
            : result.sinhalaText;
        literalTamil = result.literalTamilText;
        batticaloaTamil = result.batticaloaTamilText;
        audioBase64 = result.audioBase64;
        audioMimeType = result.audioMimeType;
        isMock = result.isMock;
      }
    } catch {
      // Fallback cleanly to local Singlish/Sinhala engine if backend API is unreachable
      const localResult = interpretSinglishOrSinhala(trimmed);
      isMeaningful = localResult.isMeaningful;
      rejectionReason = localResult.rejectionReason;
      dictionaryCorrections = localResult.dictionaryCorrections;
      resolvedSinhala =
        localResult.isMeaningful &&
        localResult.detectedScript === 'singlish' &&
        localResult.sinhalaText !== trimmed
          ? `${localResult.sinhalaText} (${trimmed})`
          : localResult.sinhalaText;
      literalTamil = localResult.literalTamilText;
      batticaloaTamil = localResult.batticaloaTamilText;
      isMock = true;
    }

    setSegments((prev) =>
      prev.map((s) =>
        s.id === segmentId
          ? {
              ...s,
              sinhalaText: resolvedSinhala,
              literalTamilText: literalTamil,
              batticaloaTamilText: batticaloaTamil,
              audioBase64,
              audioMimeType,
              voiceId: activeVoiceId,
              isMeaningful,
              rejectionReason,
              dictionaryCorrections,
              status: !isMeaningful
                ? 'unintelligible'
                : settingsRef.current.autoPlay
                  ? 'ready'
                  : 'completed',
              isMock,
            }
          : s
      )
    );

    if (isMeaningful && settingsRef.current.autoPlay && batticaloaTamil) {
      playbackRef.current?.enqueue({
        segmentId,
        sequenceNumber: seq,
        audioBase64,
        audioMimeType,
        fallbackText: batticaloaTamil,
        voiceId: activeVoiceId,
        voiceGender: getVoiceGender(activeVoiceId),
        speechSpeed: settingsRef.current.speechSpeed,
        volume: settingsRef.current.volume,
      });
    } else if (!isMeaningful) {
      playbackRef.current?.skipSequence(seq);
    }
  }, [getVoiceGender]);

  runQuickTextRef.current = runQuickTextInterpret;

  const saveCorrection = useCallback(
    async (payload: {
      segmentId: string;
      sinhalaText: string;
      literalTamilText: string;
      suggestedBatticaloaTamil: string;
      correctedBatticaloaTamil: string;
      notes?: string;
    }) => {
      setSegments((prev) =>
        prev.map((s) =>
          s.id === payload.segmentId
            ? { ...s, userCorrectedText: payload.correctedBatticaloaTamil }
            : s
        )
      );

      try {
        const saved = await submitCorrection(payload);
        setCorrections((prev) => [saved, ...prev]);
      } catch {
        // Optimistically store locally when backend is offline in pure UI mode
        setCorrections((prev) => [
          {
            id: `local-${Date.now()}`,
            ...payload,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    },
    []
  );

  const createGlossaryItem = useCallback(
    async (payload: {
      standardTamil: string;
      batticaloaTamil: string;
      sinhalaCue?: string;
      category: DialectGlossaryEntry['category'];
      usageNote: string;
    }) => {
      try {
        const entry = await addGlossaryEntry(payload);
        setGlossary((prev) => [entry, ...prev]);
      } catch {
        setGlossary((prev) => [
          {
            id: `local-gl-${Date.now()}`,
            ...payload,
            validationStatus: 'pending_native_review',
            source: 'Local session entry (pending native review)',
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    },
    []
  );

  return (
    <EdithContext.Provider
      value={{
        settings,
        updateSettings,
        listeningState,
        connectionStatus,
        providerHealth,
        mockMode,
        segments,
        interimTranscript,
        isSpeechActive,
        simulatedEnergy,
        analyserNode,
        playingSegmentId,
        queuedAudioCount,
        muted,
        toggleMute,
        elapsedSeconds,
        earphoneStatus,
        voices,
        glossary,
        examples,
        corrections,
        privacyAccepted,
        acceptPrivacy,
        errorBanner,
        dismissError: () => setErrorBanner(null),
        micPermissionError,
        startListening,
        pauseListening,
        resumeListening,
        stopListening,
        clearConversation,
        replaySegment,
        previewVoice,
        runSimulationScenario,
        runQuickTextInterpret,
        saveCorrection,
        createGlossaryItem,
      }}
    >
      {children}
    </EdithContext.Provider>
  );
};

export function useEdith(): EdithContextValue {
  const ctx = useContext(EdithContext);
  if (!ctx) throw new Error('useEdith must be used inside EdithProvider');
  return ctx;
}

export { SIMULATION_SCENARIOS };
