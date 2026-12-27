import { load } from "@expo/env";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import {
  requiredVariables,
  validateBuildEnvironment,
} from "./check-build-env.mjs";
load(process.cwd(), { silent: true });
const problems = validateBuildEnvironment(process.env);
if (problems.length) throw new Error(problems.join("\n"));
const eas =
  process.platform === "win32"
    ? join(process.env.APPDATA, "npm/node_modules/eas-cli/bin/run")
    : process.env.EAS_CLI_PATH;
if (!eas)
  throw new Error("Set EAS_CLI_PATH to the installed EAS CLI entry point.");
for (const name of [
  ...requiredVariables,
  "EXPO_PUBLIC_SENTRY_DSN",
  "SENTRY_ORG",
  "SENTRY_PROJECT",
].filter((name) => process.env[name]?.trim())) {
  const result = spawnSync(
    process.execPath,
    [
      eas,
      "env:create",
      "--environment",
      "preview",
      "--name",
      name,
      "--value",
      process.env[name],
      "--visibility",
      "sensitive",
      "--non-interactive",
      "--force",
    ],
    { encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error(
      `Could not configure ${name}. Check EAS authentication and retry. No values were logged.`,
    );
  console.log(`Configured ${name} in EAS preview.`);
}
