# Crash reporting — 0.2.2

Updated 16 October 2026. Sentry is installed through Expo's SDK 57 compatible range (`@sentry/react-native ~7.11.0`). This is error reporting, with performance tracing, session replay, screenshots, view hierarchies, console collection and UI breadcrumbs disabled.

Configuration status: the DSN and organization/project settings are present locally and synced to EAS preview. The preview upload token is present and Sentry CLI authentication succeeds. A real upload of the exported Android bundle/source map to the configured project succeeded, verifying project access and debug-ID mapping. The final 0.2.2 EAS build finished, including its source-map upload and native-symbol upload (104 debug information files found; task not skipped). Generated native hooks and symbol settings were checked. The public config, exported Android bundle/map and downloaded APK bundle/app config contain no upload token. APK inspection confirms Sentry native libraries and the `preview` environment. Diagnostic-event receipt/readable frames and actual native crash reports remain phone/service acceptance checks.

## Configuration

Create a React Native project in Sentry. Add these to the ignored `.env.local`:

```dotenv
EXPO_PUBLIC_SENTRY_DSN=your_public_dsn
SENTRY_ORG=your_organization_slug
SENTRY_PROJECT=your_project_slug
```

Find the DSN in Project Settings → Client Keys (DSN). Organization and project slugs are available in their settings/URLs. Create an Organization Auth Token in Sentry Developer Settings → Auth Tokens for source-map uploads. In the **LockIn EAS project's preview environment**, add `SENTRY_AUTH_TOKEN` with **Secret** visibility. It is build-only; never put it in `EXPO_PUBLIC_` variables, app config, or Git.

For an Organization/CI token use `org:ci`. If creating a personal token with individual scope checkboxes, choose `project:releases` and `org:read`. See [Sentry permissions](https://docs.sentry.io/api/permissions/).

`node scripts/sync-preview-env.mjs` copies the public app settings and Sentry DSN/project identifiers to EAS preview without logging their values. It does not copy or print the upload token. Preview/production remote builds require the reporting configuration and token; disabled/allowed-to-fail uploads are rejected by the build guard.

Official setup: [Expo + Sentry](https://docs.expo.dev/guides/using-sentry/).

## Implementation

- `index.js` initializes reporting before Expo Router imports screens/providers. Development, browser and Expo Go sessions do not send reports. Preview and production installed apps do.
- Native Java/NDK crash handling is enabled once the SDK initializes. Native crashes earlier than SDK initialization are outside this coverage.
- Metro adds debug IDs to bundles/maps. The Expo config plugin wires source-map uploads and the Android Gradle plugin uploads native symbols and ProGuard mappings when applicable. Native source files and source-context uploads are disabled.
- `StartupBoundary` reports caught React rendering/startup errors; global Sentry handlers cover uncaught JavaScript errors/rejections. Cloud failures attach only an operation/error code, without server details or request payloads.
- Static `lockin.stage` tags mark save, saved, dialog close, navigation and details entry. They do not include commitment IDs, names or account IDs.
- JavaScript events are reconstructed from an allowlist: stack locations, symbol metadata, release, environment and selected system/device metadata. User/request/extra data, arbitrary exception messages, frame variables, application contexts and attachments are removed. This sanitizer is regression-tested with private payloads. Native events also use `sendDefaultPii: false` and no breadcrumbs/screenshots/replay; native reports sent directly by the SDK do not run the JavaScript sanitizer. Review the first native event in Sentry before production acceptance.
- Default SDK release/dist identify the application version and Android version code. The environment is taken from the EAS build profile through public app metadata.

## Verify on the final preview APK

1. Open Settings → Preview diagnostics → **Send test report**. This records a handled sample error and keeps the app open. The result means the SDK processed the report; confirm actual receipt in Sentry.
2. In Sentry Issues, filter environment `preview` and tag `lockin.operation:diagnostic.test`. Verify release `com.lockin.habits@0.2.2+4` (or the SDK's equivalent version/build format), readable source frames, and absence of account/habit/reflection/request data.
3. If an actual crash occurs, reopen the app with a connection so cached native reports can upload. Inspect `lockin.stage`, exception type, Java/native stack, and release. Do not deliberately crash the user's app as part of routine verification.

Preview diagnostics are absent from production and disabled environments. Local tests/bundling do not establish Sentry receipt or correct native symbolication; the installed APK and service must be checked together.
