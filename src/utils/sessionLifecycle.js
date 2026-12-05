export const SESSION_HEARTBEAT_EXPIRY_MS = 30 * 60 * 1000;

/**
 * A session expires when its last server-confirmed heartbeat is older than
 * the heartbeat expiry window. Missing or invalid timestamps fail closed.
 */
export function isSessionExpired(lastActiveMs, nowMs = Date.now()) {
  return (
    typeof lastActiveMs !== "number" ||
    !Number.isFinite(lastActiveMs) ||
    !Number.isFinite(nowMs) ||
    nowMs - lastActiveMs > SESSION_HEARTBEAT_EXPIRY_MS
  );
}
