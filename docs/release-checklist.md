# LockIn 0.2.2 — Phase 7 handoff

Updated 16 October 2026. The user authorized the additional features and Phase 7. Implementation and local release checks are underway; final Android and live cloud acceptance remain open.

## Current milestone — Supabase, crash reporting and security

- The user reports applying the follow-up Supabase migration, enabling Cron and receiving `true` for every readiness check, including the latest scheduled run. Database setup is verified by user report; final app account/lifecycle tests remain.
- Sentry integration is implemented with native crash handling, early JS initialization, source-map/native-symbol uploads, a JavaScript event privacy allowlist and a preview-only test report. See [crash reporting](crash-reporting.md). Final APK/service receipt and symbolication still need verification.
- Published decoder/UUID fixes are installed. Two unpatched upstream build dependencies have pinned local mitigations and adversarial regression tests. The raw audit remains **20 high affected paths from two advisories**, with no unmitigated advisory in the current checked report. This is not a clean raw npm audit; see [dependency security](dependency-security.md).
- A clean `npm ci` successfully reapplies all six patched files. **56 automated tests**, **15 browser journeys**, TypeScript, Expo SDK dependency compatibility, web export and Android/Hermes export with source maps pass for **0.2.2 / Android code 4**. Sentry authentication succeeds. The public configuration, Android bundle and source map contain no upload token. All four public settings are bundled, and neither braces nor node-forge appears in the runtime source map.
- The previous 0.2.1 EAS build `c9d1e6a9` was canceled; it produced no APK. The next preview consolidates the creation hotfix and this milestone. The user will test that build before production preparation.

Final preview: [0.2.2 / code 4 — fb0c0953](https://expo.dev/accounts/marshals-hanger/projects/lockin/builds/fb0c0953-bb36-43eb-9ca4-5f954addb533) — **FINISHED successfully**. [Download the final APK](https://expo.dev/artifacts/eas/HoF9ufMQ6xyMSieZhsMCYGIX5oMB_cBtHETQS-Zzx8E.apk). A local ignored copy is in `artifacts/phase-7/LockIn-0.2.2.apk` (113,656,143 bytes). Install over the existing app to retain its data.

A real Sentry upload of the locally exported Android bundle/source map succeeded with its debug ID, verifying upload permissions/project access. The final EAS build also completed its source-map and native-symbol upload tasks and reported `BUILD SUCCESSFUL`; the native task found 104 debug information files and was not skipped. Inspection of the downloaded APK confirms version 0.2.2, environment `preview`, all four configured public values, and Sentry native libraries for all four Android architectures. No Sentry upload token or modern privileged-token marker was found in the JavaScript bundle, and no upload token was found in embedded app config. Evidence: `final-apk-check.json` and `eas-build-verification.json` under `artifacts/phase-7/`. Installed-app diagnostic receipt remains a phone check.

## APK launch failure

The original EAS preview build was `f59cd0dc-51db-488f-860b-b217986489bd` (0.1.0, Android version code 1). The user reported immediate closure on launch. Its EAS preview environment contained none of the three public configuration values. Inspection of `assets/index.android.bundle` in the downloaded APK found none of the corresponding local values. Startup previously threw when the Clerk publishable key was absent.

The three public values have now been copied from the local configuration into this project's **EAS preview** environment with sensitive visibility. Preview builds explicitly select that environment. A post-install build check rejects missing/invalid values and privileged Supabase keys without printing values. Production builds additionally require a Clerk live key. Local `.env.local` remains ignored.

Startup now has a branded loading screen, a missing-configuration recovery screen, and an error boundary with retry. Notification listener setup failures no longer take down the whole app. These protections do not establish that every possible native crash is fixed; the replacement APK must be opened on the user's phone.

Replacement build: [EAS preview 9412f0b4](https://expo.dev/accounts/marshals-hanger/projects/lockin/builds/9412f0b4-dee5-42bd-98e3-17740e36aa7b), version 0.2.0, version code 2 — **FINISHED successfully**. [Download the replacement APK](https://expo.dev/artifacts/eas/Tcz6x6yT3oty2A5xew1YR23Nc94iygLKcXt6mRIUNFU.apk). A local copy is in `artifacts/phase-7/LockIn-0.2.0.apk` (ignored by Git). The earlier `9d2aadc0` build was canceled after final review corrected zero-count result filtering and removed unused Android permissions. The user chose manual phone testing rather than USB debugging.

Inspection of the downloaded replacement APK confirms **all three public configuration values are bundled**; the original APK check found none. Only presence booleans are recorded in `artifacts/phase-7/original-apk-check.json` and `replacement-apk-check.json`, with no key values in those reports.

## Crash immediately after locking a commitment — 0.2.1

The user reports that the installed 0.2.0 APK saves the commitment, then closes during creation. After reopening, the saved commitment's details work normally. This narrows the investigation to the creation handoff; no native device crash log is available.

The wizard previously replaced its native screen while its confirmation Modal remained open, then reset the loading button in the same turn. Version 0.2.1 closes the dialog first and navigates from its hidden callback, retaining the outgoing screen's busy state. iOS uses the native dismissal event; Android/web commit the hidden modal and yield two animation frames before navigation, because React Native's `onDismiss` is iOS-only. Buttons retain their native child structure while loading, animated wrappers disable view flattening, and whole-screen teardown skips descendant exit animations while keeping transitions within a screen.

These changes address a concrete overlapping-dialog/navigation bug and known Android view-lifecycle risks; they do not prove the phone's native crash cause without its log. Related upstream reports: [loading view replacement during screen replacement](https://github.com/software-mansion/react-native-screens/issues/4677) and [exit layout animations during navigation](https://github.com/software-mansion/react-native-reanimated/issues/8422). See also [React Native Modal](https://reactnative.dev/docs/modal) and [Reanimated layout animation configuration](https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/layout-animation-config/).

A browser regression exercises the normal-motion lock handoff, checks that the dialog is gone before navigation, verifies a single saved commitment, and reopens it after reload. Export commands now clear Metro's transform cache, including the separate missing-configuration test export, to prevent configuration inlining from carrying across those two environments. Android phone confirmation remains required.

Hotfix build: version **0.2.1**, Android version code **3** — [EAS preview c9d1e6a9](https://expo.dev/accounts/marshals-hanger/projects/lockin/builds/c9d1e6a9-c238-4724-b2d3-9cfc35c9506d) was canceled without an APK. Its code fix is included in the final 0.2.2 preview linked above; phone acceptance remains pending.

## Requested changes

- Profile via the header account icon or Settings: editable name, email, current time zone, and membership date when available. Clerk stores account names; device mode keeps its own name locally. Email changes are outside this basic profile flow.
- Red destructive styling: failed outcomes, end-attempt confirmation, replacing an existing draft, sign-out, and leaving a device session. Existing confirmation and retained-history rules remain in effect.
- Native splash and adaptive launcher icon: cream background, dark lock mark, mint accent; matching branded loading state.
- Haptics: button presses, icon actions, calendar navigation/selection, preference updates and validation errors, in addition to saved progress and lifecycle events. Feedback respects the persisted switch, ignores the browser, and throttles rapid light taps.
- Motion: animated icon presses, selection changes, short content entry, and new profile/filter states. System/app reduced motion remains active.
- History filters: daily Completed/Partial/Missed/Not logged results, Build/Quit path, and Completed/Broken attempt status; Apply, Reset, Cancel, Clear, result counts and empty states. Daily result filters affect the selected date; path and status also filter Past attempts.

## Release checks implemented

Verification: TypeScript passes; **56 automated tests** pass, including the real PostgreSQL migration checks, security regressions and crash privacy; **15 browser journeys** pass, including lock handoff order/persistence, a separate export without configuration, compact enlarged text, profile persistence and History filters. Web and Android/Hermes/source-map exports pass. Screenshots and build/audit evidence are under `artifacts/phase-7/`. These checks do not establish native device acceptance.

- Missing Clerk tokens wait briefly and then return an actionable session error; account RPCs no longer fall back silently to anonymous access. Persistent permission errors still require checking the provider and `role: authenticated` claim.
- Private cloud cache/draft writes are serialized with logout cleanup. Late queued writes cannot recreate cleared private storage. Account changes and session expiry clear the previous account's storage.
- Button busy states and larger icon/dialog touch targets, clearer secondary/placeholder text using the existing secondary ink token, compact-screen checks with enlarged text, and a friendly unknown-page route.
- The Android manifest blocks unused microphone and legacy external-storage permissions. Notifications are opt-in; vibration supports the haptic preference.
- Isolated PostgreSQL tests execute the real migration functions with an injected clock, testing RPC/table/RLS isolation, denied anonymous calls, validation, pause, expiry, completion, weekly quotas, restart history and the restricted background sweep. These do not verify live Clerk JWT signature/provider configuration.
- Expo Router is constrained to SDK 57. The original [audit evidence](../artifacts/phase-7/dependency-audit.json) had 31 affected paths. Published decoder/UUID fixes and verified local braces/node-forge mitigations now cover the reported cases; the preserved [current raw audit](../artifacts/phase-7/dependency-audit-after.json) retains 20 high paths from those two upstream advisories. See [security treatment](dependency-security.md) before future dependency updates. No forced SDK downgrade/major upgrade was applied.

## Apply the follow-up cloud migration

In Supabase, enable **pg_cron** through Integrations > Cron (or Database > Extensions), then run the entire file [202610160002_release_hardening.sql](../supabase/migrations/202610160002_release_hardening.sql) in the SQL editor. Run it after the already-applied `202610160001_clerk_cloud.sql`; do not rerun the original table-creation migration. See the official [Cron installation](https://supabase.com/docs/guides/cron/install) and [job scheduling](https://supabase.com/docs/guides/cron/quickstart) guides.

The follow-up preserves existing records, serializes each owner's transactions, rejects null/invalid inputs and custom rest-day failures, strips injected lifecycle fields from new definitions, reconciles completion immediately after logs, and explicitly keeps app RPC access restricted to authenticated users. It also creates a scheduler-only sweep. When pg_cron is enabled, it installs/updates the `lockin-expiry` job every five minutes. Without pg_cron, reads/writes still reconcile using server time; enable the extension and rerun this follow-up to install the job.

This file has been tested in isolated PostgreSQL. The user now reports applying it successfully and receiving `true` for all checks in `supabase/checks/release_readiness.sql`, including the most recent Cron run. Codex has not used live database-owner credentials. Continue monitoring successful runs in Supabase's Cron dashboard.

## Phone acceptance before marking Phase 7 complete

1. Install 0.2.2 over the existing app without clearing data. Open it several times, force-close/reopen it, and try launching without a network connection. Create a Build and a Quit commitment, then create another after returning to Focus; verify smooth dialog dismissal/details entry and one saved record each. Repeat creation with Reduce motion enabled. Record any closure or permanent loading screen.
2. Sign in with email and Google. Create/log a commitment, reopen the app, and sign out/back in. Confirm a second account cannot see the first account's commitments, reflections or drafts. Recheck `lockin_snapshot` loading.
3. Exercise pause/resume, missed outcome/reflection/restart, final completion and catch-up in cloud mode after applying the migration. Verify the server sweep's execution independently.
4. Check the profile and filters, large system text, Android Back, keyboard, safe areas and TalkBack focus/labels. The browser's enlarged-text check is only a partial accessibility check.
5. Feel the haptics and transitions, toggle haptics off, and enable system/app reduced motion. Test opt-in reminder delivery in foreground/background and notification-tap routing after a cold start; deny/revoke permission once.
6. Settings → Preview diagnostics → Send test report. Confirm the `diagnostic.test` event in Sentry's `preview` environment has the correct release, readable frames and no private account/commitment data. This sample report keeps the app open. After any real crash, reopen with a connection for cached native reports to upload.

Production Clerk configuration, the production EAS environment, review/maintenance of the documented local dependency mitigations, and the device/live-cloud checks above remain release gates. No Play Store submission or production rollout has been performed.
