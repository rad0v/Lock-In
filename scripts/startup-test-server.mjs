import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const env = { ...process.env, EXPO_NO_DOTENV: "1" };
for (const key of Object.keys(env))
  if (key.startsWith("EXPO_PUBLIC_")) delete env[key];
// Metro folds public configuration into the bundle, so this must be a real export
// without variables; altering a completed bundle cannot restore eliminated branches.
const build = spawn(
  process.execPath,
  [
    require.resolve("expo/bin/cli"),
    "export",
    "--clear",
    "--platform",
    "web",
    "--output-dir",
    "dist-startup",
  ],
  { env, stdio: "inherit" },
);
build.on("exit", (code) => {
  if (code !== 0) process.exit(code || 1);
  const server = spawn(
    process.execPath,
    ["scripts/preview.mjs", "dist-startup", "4174"],
    { stdio: "inherit" },
  );
  server.on("exit", (result) => process.exit(result || 0));
  process.on("SIGTERM", () => server.kill());
});
