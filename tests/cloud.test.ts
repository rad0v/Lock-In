import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import type { Commitment, Snapshot } from "../src/domain/commitments";

test("real PostgreSQL migrations enforce account isolation and lifecycle rules", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth; grant usage on schema auth to anon, authenticated;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb$$;
      create function public.test_now() returns timestamptz language sql stable as $$select current_setting('lockin.test_now')::timestamptz$$;`);
    for (const file of [
      "202610160001_clerk_cloud.sql",
      "202610160002_release_hardening.sql",
    ]) {
      const sql = await readFile(`supabase/migrations/${file}`, "utf8");
      // The production migration is used unchanged apart from the injected clock.
      await db.exec(sql.replaceAll("clock_timestamp()", "public.test_now()"));
    }
    const clock = async (at = "2026-10-16T06:00:00Z") => {
      await db.query("select set_config('lockin.test_now', $1, false)", [at]);
    };
    const account = async (owner = "user_alice") => {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claims', $1, false)", [
        JSON.stringify({ sub: owner, role: "authenticated" }),
      ]);
      await db.exec("set role authenticated");
    };
    const snapshot = async () =>
      (
        await db.query<{ value: Snapshot }>(
          "select public.lockin_snapshot() as value",
        )
      ).rows[0].value;
    const definition = (extra = {}) => ({
      path: "build",
      name: "Daily walk",
      description: "",
      startDate: "2026-10-16",
      duration: 7,
      pace: { kind: "daily", count: 1 },
      reward: "A coffee",
      timeZone: "UTC",
      ...extra,
    });
    const create = async (extra = {}, id: string = randomUUID()) =>
      (
        await db.query<{ value: Commitment }>(
          "select public.lockin_create($1, $2::jsonb) as value",
          [id, JSON.stringify(definition(extra))],
        )
      ).rows[0].value;
    const clean = async () => {
      await db.exec("reset role; truncate public.commitments cascade");
      await clock();
      await account();
    };
    await clock();

    await t.test(
      "anonymous and missing-subject calls cannot access private data",
      async () => {
        await db.exec("set role anon");
        await assert.rejects(snapshot, /permission denied/);
        await account("");
        await assert.rejects(snapshot, /Sign in required/);
      },
    );
    await t.test(
      "two owners are isolated through RPCs, table permissions, and RLS",
      async () => {
        await clean();
        const a = await create();
        assert.equal((await create({}, a.id)).id, a.id);
        assert.equal((await snapshot()).commitments.length, 1);
        await account("user_bob");
        assert.equal((await snapshot()).commitments.length, 0);
        await assert.rejects(
          db.query("select public.lockin_log($1,$2,1)", [a.id, a.startDate]),
          /Attempt unavailable/,
        );
        await assert.rejects(
          db.query("select * from public.commitments"),
          /permission denied/,
        );
        await assert.rejects(
          db.query("select public.lockin_reconcile()"),
          /permission denied/,
        );
        await db.exec(
          "reset role; grant select on public.commitments to authenticated",
        );
        await account("user_bob");
        assert.equal(
          (await db.query("select * from public.commitments")).rows.length,
          0,
        );
        await account();
        assert.equal(
          (await db.query("select * from public.commitments")).rows.length,
          1,
        );
        await db.exec(
          "reset role; revoke select on public.commitments from authenticated",
        );
      },
    );
    await t.test(
      "server rejects missing and invalid fields and strips injected lifecycle state",
      async () => {
        await clean();
        for (const extra of [
          { path: null },
          { duration: null },
          { startDate: null },
          { pace: {} },
          { pace: { kind: "daily", count: null } },
          { pace: { kind: "custom", days: [7] } },
          { pace: { kind: "weekly", count: 8 } },
          { path: "quit", pace: { kind: "daily", count: 2 } },
          { pace: { kind: "custom", days: [0, 0] } },
          { duration: 1, pace: { kind: "custom", days: [0] } },
        ])
          await assert.rejects(create(extra));
        const c = await create({
          reflection: { note: "injected" },
          status: "completed",
        });
        assert.equal(c.status, "active");
        assert.equal(c.reflection, undefined);
      },
    );
    await t.test(
      "custom rest dates and future dates reject both failure and progress writes",
      async () => {
        await clean();
        const c = await create({ pace: { kind: "custom", days: [0] } }); // Friday is a rest date.
        await assert.rejects(
          db.query("select public.lockin_fail($1,$2)", [c.id, "2026-10-16"]),
          /Rest date/,
        );
        await assert.rejects(
          db.query("select public.lockin_log($1,$2,1)", [c.id, "2026-10-16"]),
          /Rest date/,
        );
        await assert.rejects(
          db.query("select public.lockin_log($1,$2,1)", [c.id, "2026-10-19"]),
          /Check-in unavailable/,
        );
        await assert.rejects(
          db.query("select public.lockin_log($1,null,1)", [c.id]),
          /Check-in unavailable/,
        );
      },
    );
    await t.test(
      "pause retains today and resume extends by frozen dates",
      async () => {
        await clean();
        const c = await create();
        await db.query("select public.lockin_log($1,$2,1)", [
          c.id,
          c.startDate,
        ]);
        await db.query("select public.lockin_pause($1)", [c.id]);
        assert.equal((await snapshot()).commitments[0].status, "paused");
        await clock("2026-10-19T06:00:00Z");
        await db.query("select public.lockin_resume($1)", [c.id]);
        const resumed = (await snapshot()).commitments[0];
        assert.deepEqual(resumed.pauses, [
          { start: "2026-10-17", end: "2026-10-19" },
        ]);
        assert.equal(resumed.status, "active");
      },
    );
    await t.test(
      "catch-up expires at exactly 24 elapsed hours after the due date ends",
      async () => {
        await clean();
        await create();
        await clock("2026-10-17T23:59:59Z");
        assert.equal((await snapshot()).commitments[0].status, "active");
        await clock("2026-10-18T00:00:00Z");
        const expired = (await snapshot()).commitments[0];
        assert.equal(expired.status, "broken");
        assert.equal(expired.failureDate, "2026-10-16");
      },
    );
    await t.test(
      "final catch-up completes atomically and terminal attempts reject edits",
      async () => {
        await clean();
        const c = await create({ duration: 1 });
        await clock("2026-10-17T06:00:00Z");
        await db.query("select public.lockin_log($1,$2,1)", [
          c.id,
          c.startDate,
        ]);
        assert.equal((await snapshot()).commitments[0].status, "completed");
        await assert.rejects(
          db.query("select public.lockin_log($1,$2,0)", [c.id, c.startDate]),
          /Attempt unavailable/,
        );
      },
    );
    await t.test(
      "partial weekly period uses a rounded-up quota and explicit misses retain the attempt",
      async () => {
        await clean();
        const c = await create({
          duration: 3,
          pace: { kind: "weekly", count: 3 },
        });
        await db.query("select public.lockin_fail($1,$2)", [c.id, c.startDate]);
        assert.equal((await snapshot()).commitments[0].status, "active");
        await clock("2026-10-17T06:00:00Z");
        await db.query("select public.lockin_log($1,$2,1)", [
          c.id,
          "2026-10-17",
        ]);
        await clock("2026-10-18T06:00:00Z");
        await db.query("select public.lockin_log($1,$2,1)", [
          c.id,
          "2026-10-18",
        ]);
        await clock("2026-10-19T00:00:00Z");
        assert.equal((await snapshot()).commitments[0].status, "completed");
      },
    );
    await t.test(
      "restarting preserves reflection and returns the existing replacement on retry",
      async () => {
        await clean();
        const c = await create();
        await db.query("select public.lockin_fail($1,$2)", [c.id, c.startDate]);
        const restart = async (id: string) =>
          (
            await db.query<{ value: Commitment }>(
              "select public.lockin_restart($1,$2,$3,$4) as value",
              [c.id, id, "Low energy", "Private reflection"],
            )
          ).rows[0].value;
        const next = await restart(randomUUID());
        assert.equal((await restart(randomUUID())).id, next.id);
        const s = await snapshot();
        assert.equal(s.commitments.length, 2);
        assert.equal(
          s.commitments.find((a) => a.id === c.id)?.reflection?.note,
          "Private reflection",
        );
        await account("user_bob");
        assert.equal((await snapshot()).commitments.length, 0);
      },
    );
    await t.test(
      "scheduled sweep reconciles multiple accounts and stays inaccessible to app users",
      async () => {
        await clean();
        await create();
        await account("user_bob");
        await create();
        await assert.rejects(
          db.query("select public.lockin_sweep()"),
          /permission denied/,
        );
        await clock("2026-10-18T00:00:00Z");
        await db.exec("reset role");
        await db.query("select public.lockin_sweep()");
        const all = await db.query<{ status: string }>(
          "select state->>'status' as status from public.attempts",
        );
        assert.deepEqual(
          all.rows.map((r) => r.status),
          ["broken", "broken"],
        );
        const claims = await db.query<{ sub: string }>(
          "select auth.jwt()->>'sub' as sub",
        );
        assert.equal(claims.rows[0].sub, "user_bob");
      },
    );
  } finally {
    await db.close();
  }
});
