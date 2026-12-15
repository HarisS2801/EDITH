import type { ServerSessionErrorEvent } from '@edith/shared';

export class ProviderError extends Error {
  readonly code: ServerSessionErrorEvent['code'];
  readonly recoverable: boolean;

  constructor(
    code: ServerSessionErrorEvent['code'],
    message: string,
    recoverable = true
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.recoverable = recoverable;
  }
}

export function classifyExternalError(
  err: unknown,
  stageCode: 'STT_ERROR' | 'TRANSLATION_ERROR' | 'DIALECT_ERROR' | 'TTS_ERROR'
): ProviderError {
  if (err instanceof ProviderError) return err;

  const rawMsg = err instanceof Error ? err.message : String(err);
  const status = (err as { code?: number | string; status?: number })?.code ??
    (err as { status?: number })?.status;

  if (
    status === 16 ||
    status === 7 ||
    status === 401 ||
    status === 403 ||
    /unauthenticated|permission_denied|invalid_grant|api key not valid|credentials/i.test(rawMsg)
  ) {
    return new ProviderError(
      'AUTH_ERROR',
      'Authentication failed or credentials expired. Verify Google Cloud / Gemini API credentials on the server.',
      false
    );
  }

  if (
    status === 8 ||
    status === 429 ||
    /resource_exhausted|quota|rate limit|too many requests/i.test(rawMsg)
  ) {
    return new ProviderError(
      'QUOTA_EXCEEDED',
      'External AI service quota or rate limit exceeded. Pausing briefly before retry.',
      true
    );
  }

  if (/timeout|econnreset|enotfound|etimedout|unavailable|network/i.test(rawMsg)) {
    return new ProviderError(
      stageCode,
      `Temporary network interruption during ${stageCode.replace('_ERROR', '').toLowerCase()} step.`,
      true
    );
  }

  return new ProviderError(stageCode, rawMsg || `Failed during ${stageCode}`, true);
}
