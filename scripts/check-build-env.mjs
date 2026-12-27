import { load } from "@expo/env";
import { fileURLToPath } from "node:url";
import { applyDependencyPatches } from "./apply-dependency-patches.mjs";

export const requiredVariables = [
  "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "EXPO_PUBLIC_SUPABASE_URL",
  "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
];

export function validateBuildEnvironment(env) {
  const problems = requiredVariables
    .filter((name) => !env[name]?.trim())
    .map((name) => `${name} is missing`);
  if (env.EXPO_PUBLIC_SENTRY_AUTH_TOKEN)
    problems.push("SENTRY_AUTH_TOKEN must be build-only, never EXPO_PUBLIC_");
  const clerk = env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (clerk && !/^pk_(test|live)_[A-Za-z0-9_-]+$/.test(clerk))
    problems.push("The Clerk publishable key is invalid");
  if (env.EXPO_PUBLIC_SUPABASE_URL) {
    try {
      const url = new URL(env.EXPO_PUBLIC_SUPABASE_URL);
      if (url.protocol !== "https:" || url.username || url.password)
        throw new Error();
    } catch {
      problems.push("The Supabase project URL must be a valid HTTPS URL");
    }
  }
  const key = env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (key && !key.startsWith("sb_publishable_")) {
    try {
      const payload = JSON.parse(
        Buffer.from(key.split(".")[1], "base64url").toString(),
      );
      if (payload.role !== "anon") throw new Error();
    } catch {
      problems.push(
        "Use a Supabase public publishable key or legacy anon key, never a privileged key",
      );
    }
  }
  if (env.EAS_BUILD_PROFILE === "production" && clerk?.startsWith("pk_test_"))
    problems.push("Production requires a Clerk live publishable key");
  const sentry = env.EXPO_PUBLIC_SENTRY_DSN?.trim();
  if (sentry) {
    try {
      const parsed = new URL(sentry);
      if (
        parsed.protocol !== "https:" ||
        !parsed.username ||
        parsed.password ||
        !/^\/[0-9]+$/.test(parsed.pathname) ||
        parsed.search ||
        parsed.hash
      )
        throw new Error();
    } catch {
      problems.push("The Sentry DSN must be a valid public HTTPS DSN");
    }
  }
  if (["preview", "production"].includes(env.EAS_BUILD_PROFILE)) {
    if (!sentry) problems.push("EXPO_PUBLIC_SENTRY_DSN is missing");
    for (const name of ["SENTRY_ORG", "SENTRY_PROJECT"])
      if (!env[name]?.trim()) problems.push(`${name} is missing`);
      else if (!/^[a-zA-Z0-9_-]+$/.test(env[name]))
        problems.push(`${name} must be a valid slug`);
    if (env.EAS_BUILD && !env.SENTRY_AUTH_TOKEN?.trim())
      problems.push(
        "SENTRY_AUTH_TOKEN is missing from the EAS build environment",
      );
    if (
      env.SENTRY_DISABLE_AUTO_UPLOAD === "true" ||
      env.SENTRY_ALLOW_FAILURE === "true"
    )
      problems.push(
        "Sentry uploads must succeed for internal and production builds",
      );
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await applyDependencyPatches({ checkOnly: true });
  // Remote builds must validate the EAS environment, not a developer's local file.
  if (!process.env.EAS_BUILD) load(process.cwd(), { silent: true });
  const problems = validateBuildEnvironment(process.env);
  if (problems.length) {
    console.error(
      `LockIn build configuration is incomplete:\n${problems.map((p) => `- ${p}`).join("\n")}\nSet these public values in the matching EAS environment before building. Values are never printed.`,
    );
    process.exitCode = 1;
  } else console.log("LockIn public build configuration is valid.");
}
