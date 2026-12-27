import { test } from "node:test";
import assert from "node:assert/strict";
import { requireCloudToken, CloudSessionError } from "../src/lib/cloud-token";
import { historyResult } from "../src/domain/history";
import type { Commitment } from "../src/domain/commitments";
import { createPrivateStorage } from "../src/data/private-storage";
test("account requests wait briefly for Clerk and never fall back to anonymous access", async () => {
  let calls = 0;
  const token = await requireCloudToken(
    async () => (++calls === 3 ? "session-token" : null),
    async () => {},
  );
  assert.equal(token, "session-token");
  assert.equal(calls, 3);
  await assert.rejects(
    requireCloudToken(
      async () => null,
      async () => {},
    ),
    CloudSessionError,
  );
});
test("late account writes cannot recreate private cache or drafts after logout", async () => {
  const saved = new Map<string, string>();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const store = createPrivateStorage({
    getItem: async (key) => saved.get(key) || null,
    setItem: async (key, value) => {
      await pending;
      saved.set(key, value);
    },
    multiRemove: async (keys) => {
      keys.forEach((key) => saved.delete(key));
    },
  });
  store.activate("alice");
  const write = store.write("alice", "cache", "private");
  await Promise.resolve();
  await Promise.resolve();
  const clear = store.clear("alice");
  const late = store.write("alice", "draft", "must not return");
  release();
  await Promise.all([write, clear, late]);
  assert.equal(saved.size, 0);
  assert.equal(await store.read("alice", "cache"), null);
  store.activate("bob");
  await store.write("bob", "cache", "bob only");
  store.activate("alice");
  assert.equal(await store.read("alice", "cache"), null);
});
test("History distinguishes partial, missed, successful, and unlogged dates", () => {
  const c = { attemptId: "a", pace: { kind: "daily", count: 3 } } as Commitment;
  const log = (count: number) => [
    { attemptId: "a", date: "2026-10-16", count, updatedAt: "" },
  ];
  assert.equal(historyResult(c, [], "2026-10-16"), "unlogged");
  assert.equal(historyResult(c, log(1), "2026-10-16"), "partial");
  assert.equal(historyResult(c, log(0), "2026-10-16"), "partial");
  assert.equal(historyResult(c, log(3), "2026-10-16"), "success");
  assert.equal(
    historyResult({ ...c, failureDate: "2026-10-16" }, [], "2026-10-16"),
    "missed",
  );
});
