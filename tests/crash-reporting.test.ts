import { test } from "node:test";
import assert from "node:assert/strict";
import { scrubCrashEvent } from "../src/lib/crash-privacy";

test("crash reports retain actionable frames but strip private data and arbitrary error messages", () => {
  const privateText = "PRIVATE-HABIT-REFLECTION-EMAIL-TOKEN";
  const result = scrubCrashEvent({
    type: undefined,
    event_id: "test-event",
    release: "com.lockin.habits@0.2.2+4",
    environment: "preview",
    user: { id: privateText, email: privateText },
    message: privateText,
    request: {
      url: privateText,
      data: privateText,
      headers: { Authorization: privateText },
    },
    extra: { draft: privateText },
    breadcrumbs: [{ message: privateText }],
    tags: { "lockin.stage": "commitment.navigate", habit: privateText },
    contexts: {
      app: { app_version: "0.2.2", draft: privateText },
      arbitrary: { data: privateText },
    },
    exception: {
      values: [
        {
          type: "TypeError",
          value: privateText,
          mechanism: {
            type: "generic",
            handled: false,
            data: { secret: privateText },
          },
          stacktrace: {
            frames: [
              {
                filename: `index.android.bundle?token=${privateText}`,
                function: "openCommitted",
                lineno: 258,
                colno: 8,
                vars: { draft: privateText },
                context_line: privateText,
              },
            ],
          },
        },
      ],
    },
    threads: {
      values: [
        {
          crashed: true,
          id: 1,
          stacktrace: {
            frames: [
              {
                function: "nativeMount",
                instruction_addr: "0xabc",
                vars: { data: privateText },
              },
            ],
          },
        },
      ],
    },
  });
  assert.equal(JSON.stringify(result).includes(privateText), false);
  assert.equal(
    result.exception?.values?.[0].stacktrace?.frames?.[0].function,
    "openCommitted",
  );
  assert.equal(
    result.exception?.values?.[0].stacktrace?.frames?.[0].lineno,
    258,
  );
  assert.equal(result.tags?.["lockin.stage"], "commitment.navigate");
  assert.equal(result.contexts?.app?.app_version, "0.2.2");
  assert.equal(
    result.threads?.values?.[0].stacktrace?.frames?.[0].instruction_addr,
    "0xabc",
  );
});
