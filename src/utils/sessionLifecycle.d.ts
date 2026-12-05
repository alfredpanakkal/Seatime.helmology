export const SESSION_IDLE_TIMEOUT_MS: number;

export function isSessionExpired(
  lastActiveMs: number | undefined,
  nowMs?: number,
): boolean;
