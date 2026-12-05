export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

/**
 * A session expires when its last server-confirmed heartbeat is older than
 * the idle timeout. Missing or invalid timestamps fail closed.
 */
export function isSessionExpired(
  lastActiveMs: number | undefined,
  nowMs: number = Date.now(),
): boolean {
  return (
    typeof lastActiveMs !== "number" ||
    !Number.isFinite(lastActiveMs) ||
    !Number.isFinite(nowMs) ||
    nowMs - lastActiveMs > SESSION_IDLE_TIMEOUT_MS
  );
}
