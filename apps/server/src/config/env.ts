import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { z } from 'zod';

// Load .env from workspace root or server directory if present
const candidateEnvPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];
for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  EDITH_MOCK_MODE: z
    .string()
    .default('true')
    .transform((v) => v.toLowerCase() === 'true'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(10).default(120),
  WS_MAX_CONNECTIONS_PER_IP: z.coerce.number().int().min(1).default(10),
  WS_MAX_AUDIO_CHUNK_BYTES: z.coerce.number().int().min(1024).default(262_144),
  WS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),

  GOOGLE_CLOUD_PROJECT_ID: z.string().optional().default(''),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional().default(''),
  GOOGLE_STT_LOCATION: z.string().default('asia-southeast1'),
  GOOGLE_STT_MODEL: z.string().default('chirp_2'),
  GOOGLE_STT_MODE: z.enum(['auto', 'segment', 'streaming']).default('auto'),
  GOOGLE_STT_LANGUAGE_CODE: z.string().default('si-LK'),

  GOOGLE_TRANSLATION_PROJECT_ID: z.string().optional().default(''),
  GOOGLE_TRANSLATION_LOCATION: z.string().default('global'),

  GOOGLE_TTS_LANGUAGE_CODE: z.string().default('ta-IN'),
  GOOGLE_TTS_DEFAULT_VOICE: z.string().default('ta-IN-Wavenet-C'),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export const env: AppEnv = EnvSchema.parse(process.env);

export function hasGoogleCloudCredentials(): boolean {
  const projectId = env.GOOGLE_CLOUD_PROJECT_ID.trim();
  const credPath = env.GOOGLE_APPLICATION_CREDENTIALS.trim();
  if (!projectId || projectId === 'your-gcp-project-id') return false;
  if (!credPath) return false;
  return fs.existsSync(credPath);
}

export function hasTranslationCredentials(): boolean {
  const projectId = (env.GOOGLE_TRANSLATION_PROJECT_ID || env.GOOGLE_CLOUD_PROJECT_ID).trim();
  const credPath = env.GOOGLE_APPLICATION_CREDENTIALS.trim();
  if (!projectId || projectId === 'your-gcp-project-id') return false;
  if (!credPath) return false;
  return fs.existsSync(credPath);
}

export function hasGeminiCredentials(): boolean {
  const key = env.GEMINI_API_KEY.trim();
  return Boolean(key && key !== 'your-gemini-api-key');
}
