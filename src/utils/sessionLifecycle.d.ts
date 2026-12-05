export const SESSION_HEARTBEAT_EXPIRY_MS: number;

export function isSessionExpired(
  lastActiveMs: number | undefined,
  nowMs?: number,
): boolean;
