import assert from "node:assert/strict";
import test from "node:test";
import {
  isSessionExpired,
  SESSION_HEARTBEAT_EXPIRY_MS,
} from "../src/utils/sessionLifecycle.js";

test("keeps a recently refreshed session active", () => {
  assert.equal(isSessionExpired(1_000, 1_001), false);
});

test("expires a session after the heartbeat expiry window", () => {
  assert.equal(
    isSessionExpired(1_000, 1_000 + SESSION_HEARTBEAT_EXPIRY_MS + 1),
    true,
  );
});

test("does not expire exactly at the timeout boundary", () => {
  assert.equal(
    isSessionExpired(1_000, 1_000 + SESSION_HEARTBEAT_EXPIRY_MS),
    false,
  );
});

test("fails closed for missing or invalid activity timestamps", () => {
  assert.equal(isSessionExpired(undefined, 10_000), true);
  assert.equal(isSessionExpired(Number.NaN, 10_000), true);
  assert.equal(isSessionExpired(Number.POSITIVE_INFINITY, 10_000), true);
});

test("does not expire a timestamp that is ahead of the supplied clock", () => {
  assert.equal(isSessionExpired(10_001, 10_000), false);
});
