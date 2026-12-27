import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { load } from "@expo/env";
import { requiredVariables } from "./check-build-env.mjs";
load(process.cwd(), { silent: true });
const apk = await readFile(process.argv[2]);
let end = apk.length - 22;
while (
  end >= Math.max(0, apk.length - 65557) &&
  apk.readUInt32LE(end) !== 0x06054b50
)
  end--;
if (end < 0) throw new Error("APK ZIP directory missing");
let at = apk.readUInt32LE(end + 16),
  bundle, embeddedConfig;
const sentryNativeLibraries = [];
for (let i = 0; i < apk.readUInt16LE(end + 10); i++) {
  if (apk.readUInt32LE(at) !== 0x02014b50)
    throw new Error("Invalid APK ZIP directory");
  const nameLength = apk.readUInt16LE(at + 28),
    extra = apk.readUInt16LE(at + 30),
    comment = apk.readUInt16LE(at + 32);
  const name = apk.toString("utf8", at + 46, at + 46 + nameLength);
  if (/^lib\/[^/]+\/.*sentry.*\.so$/i.test(name)) sentryNativeLibraries.push(name);
  if (name === "assets/index.android.bundle" || name === "assets/app.config") {
    const local = apk.readUInt32LE(at + 42),
      size = apk.readUInt32LE(at + 20),
      compression = apk.readUInt16LE(at + 10);
    const start =
      local + 30 + apk.readUInt16LE(local + 26) + apk.readUInt16LE(local + 28);
    const data = apk.subarray(start, start + size);
    const contents =
      compression === 0
        ? data
        : compression === 8
          ? inflateRawSync(data)
          : undefined;
    if (name === "assets/index.android.bundle") bundle = contents;
    else if (contents) embeddedConfig = JSON.parse(contents.toString("utf8"));
  }
  at += 46 + nameLength + extra + comment;
}
if (!bundle) throw new Error("Android JavaScript bundle missing");
console.log(
  JSON.stringify(
    {
      apk: process.argv[2],
      embeddedVersion: embeddedConfig?.version,
      appEnvironment: embeddedConfig?.extra?.appEnvironment,
      configurationBundled: Object.fromEntries(
        [...requiredVariables, "EXPO_PUBLIC_SENTRY_DSN"].map((name) => [
          name,
          !!process.env[name] &&
            bundle.includes(Buffer.from(process.env[name])),
        ]),
      ),
      sentryNativeLibraries,
      privilegedSentryTokenMarkerFound: /sntry[su]_[A-Za-z0-9]{12,}/.test(bundle.toString("latin1")),
      privilegedUploadTokenBundled: process.env.SENTRY_AUTH_TOKEN
        ? bundle.includes(Buffer.from(process.env.SENTRY_AUTH_TOKEN)) : null,
      privilegedUploadTokenInEmbeddedConfig: process.env.SENTRY_AUTH_TOKEN
        ? JSON.stringify(embeddedConfig || {}).includes(process.env.SENTRY_AUTH_TOKEN) : null,
    },
    null,
    2,
  ),
);
