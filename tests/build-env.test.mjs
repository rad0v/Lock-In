import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBuildEnvironment } from "../scripts/check-build-env.mjs";
test("build guard rejects missing public values and privileged Supabase keys", () => {
  assert.equal(validateBuildEnvironment({}).length, 3);
  const env = {
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_example",
    EXPO_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  };
  assert.deepEqual(validateBuildEnvironment(env), []);
  assert.match(
    validateBuildEnvironment({
      ...env,
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example",
    }).join(),
    /privileged/,
  );
  assert.match(
    validateBuildEnvironment({
      ...env,
      EAS_BUILD_PROFILE: "production",
    }).join(),
    /live/,
  );
});

test("release builds require crash reporting and keep the upload token build-only", () => {
  const env = {
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_example",
    EXPO_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    EAS_BUILD_PROFILE: "preview",
    EAS_BUILD: "true",
  };
  assert.match(validateBuildEnvironment(env).join(), /SENTRY_AUTH_TOKEN/);
  const configured = {
    ...env,
    EXPO_PUBLIC_SENTRY_DSN: "https://publickey@o123.ingest.sentry.io/456",
    SENTRY_ORG: "example-org",
    SENTRY_PROJECT: "lockin",
    SENTRY_AUTH_TOKEN: "example-build-only-token",
  };
  assert.deepEqual(validateBuildEnvironment(configured), []);
  assert.match(
    validateBuildEnvironment({
      ...configured,
      EXPO_PUBLIC_SENTRY_AUTH_TOKEN: "example",
    }).join(),
    /build-only/,
  );
  assert.match(
    validateBuildEnvironment({
      ...configured,
      SENTRY_DISABLE_AUTO_UPLOAD: "true",
    }).join(),
    /uploads must succeed/,
  );
  assert.match(
    validateBuildEnvironment({
      ...configured,
      EXPO_PUBLIC_SENTRY_DSN: "https://public:secret@example.com/456",
    }).join(),
    /DSN/,
  );
});
