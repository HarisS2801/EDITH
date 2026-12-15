import type {
  DialectExampleSentence,
  DialectGlossaryEntry,
  ProviderHealth,
  UserCorrectionRecord,
  VoiceOption,
} from '../types';

export interface DialectDataResponse {
  glossary: DialectGlossaryEntry[];
  examples: DialectExampleSentence[];
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

export async function fetchHealth(): Promise<ProviderHealth> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error('Health endpoint unavailable');
  return res.json() as Promise<ProviderHealth>;
}

export async function fetchVoices(): Promise<{ voices: VoiceOption[]; isMock: boolean }> {
  const res = await fetch(`${API_BASE}/api/voices`);
  if (!res.ok) throw new Error('Failed to load voices');
  return res.json() as Promise<{ voices: VoiceOption[]; isMock: boolean }>;
}

export async function fetchDialectData(): Promise<DialectDataResponse> {
  const res = await fetch(`${API_BASE}/api/dialect/glossary`);
  if (!res.ok) throw new Error('Failed to load Batticaloa glossary');
  return res.json() as Promise<DialectDataResponse>;
}

export async function addGlossaryEntry(payload: {
  standardTamil: string;
  batticaloaTamil: string;
  sinhalaCue?: string;
  category: DialectGlossaryEntry['category'];
  usageNote: string;
  validationStatus?: DialectGlossaryEntry['validationStatus'];
}): Promise<DialectGlossaryEntry> {
  const res = await fetch(`${API_BASE}/api/dialect/glossary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? 'Failed to save glossary entry');
  }
  return res.json() as Promise<DialectGlossaryEntry>;
}

export async function fetchCorrections(): Promise<UserCorrectionRecord[]> {
  const res = await fetch(`${API_BASE}/api/dialect/corrections`);
  if (!res.ok) throw new Error('Failed to load corrections');
  const data = (await res.json()) as { corrections: UserCorrectionRecord[] };
  return data.corrections;
}

export async function submitCorrection(payload: {
  segmentId?: string;
  sinhalaText: string;
  literalTamilText: string;
  suggestedBatticaloaTamil: string;
  correctedBatticaloaTamil: string;
  notes?: string;
}): Promise<UserCorrectionRecord> {
  const res = await fetch(`${API_BASE}/api/dialect/corrections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? 'Failed to submit correction');
  }
  return res.json() as Promise<UserCorrectionRecord>;
}

export async function testTextPipeline(payload: {
  sinhalaText: string;
  voiceId: string;
  speechSpeed: number;
  synthesizeAudio?: boolean;
}): Promise<{
  isMeaningful?: boolean;
  rejectionReason?: string;
  dictionaryCorrections?: Array<{ original: string; corrected: string; sinhala: string }>;
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  audioBase64?: string;
  audioMimeType?: string;
  voiceId?: string;
  isMock: boolean;
}> {
  const res = await fetch(`${API_BASE}/api/translate/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? 'Translation test failed');
  }
  return res.json();
}
