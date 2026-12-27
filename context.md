# LockIn — Project Context

Last updated: 16 October 2026

## Product

LockIn is an Android app for making and tracking personal habit commitments. A person can **Build** a positive habit or **Quit** a negative one, define a target, choose a challenge duration and execution pace, set a motivating reward, then review and lock the commitment.

The daily experience centers on checking in, viewing progress and history, and managing commitments that are active, paused, or broken. When a commitment is broken, the app invites a private, nonjudgmental reflection and offers a restart path. History should be retained across pauses, breaks, and restarts.

## Agreed direction

- Platform: Android first. Keep a path open for iOS later.
- App stack: React Native with Expo and TypeScript; Expo Router for navigation.
- Authentication: **Clerk**, selected by the user after Phase 4. Backend: Supabase Postgres with Clerk-aware row-level security. Connect both after Phase 6.
- Motion: React Native Reanimated for microinteractions, screen content entry and exit, and state transitions; Expo Haptics for restrained touch feedback.
- Reminders: Expo Notifications, introduced after the core daily flow works.
- Design: Implement the supplied images faithfully. They are the visual specification, not loose inspiration. See [design.md](design.md).
- Development: Produce installable Android builds at major milestones. The first usable MVP is the end of Phase 4; the core product is complete after Phase 5.

## Core data concepts

- User account and profile.
- Commitment: Build or Quit, name, optional description, start/end dates, execution pace, reward, current status.
- Daily check-in or scheduled occurrence: completed, missed, or kept-consistent result as appropriate to the commitment.
- Dated lifecycle event: pause, resume, break, and restart.
- Private breach reflection: selected reason or custom note.

The behavior contract is defined in [docs/behavior-spec.md](docs/behavior-spec.md). Exact schema, migrations, and server implementation follow from Phase 2 onward. Progress and scheduling use the time zone captured for each attempt.

## Phase 1 decisions

Explicitly confirmed by the user on 15 October 2026:

- Bottom navigation: **Focus / History / Settings**.
- Unlogged scheduled work receives a **24-hour catch-up window** before breaking the attempt.
- Pausing freezes progress and extends the deadline by paused dates.

Implementation defaults selected during Phase 1:

- Dashboard reference 14; filtered empty state 25; first-account empty state 2.
- Image 27's modal shell for binary logs; image 26's counter for numeric logs.
- Presets use inclusive calendar duration. Example: 45 days from June 4 ends July 18.
- Pause stops reminders immediately; schedule freeze begins tomorrow, so today's obligation and logs remain. Resume uses the current date and extends the end by frozen dates.
- Weekly quotas count distinct successful dates in seven nonpaused dates anchored to the attempt start; prorate the final partial period upward.
- Restart creates a linked new attempt while preserving the failed attempt and its private reflection.
- The initial release supports cached reading but requires connectivity for saves. Full offline write syncing is deferred.
- The reference's Day/Week dropdown supports daily numeric targets such as hydration without adding a seventh setup step.
- Inter is a provisional font match. Sampled colors are exact PNG values; layout dimensions and font need comparison on Android.

See [design.md](design.md), [design-tokens.json](design-tokens.json), and [docs/screen-spec.md](docs/screen-spec.md) for implementation details. Choices described as defaults are not additional user-confirmed requirements.

## Current state

- Current authorized milestone is implemented and built: Supabase configuration, crash reporting, dependency fixes/mitigations and final 0.2.2 APK (Android code 4). User reports all Supabase readiness checks `true`; Sentry uploads, tests and downloaded APK inspection pass. The user will verify phone behavior and Sentry event receipt before production preparation. See [crash reporting](docs/crash-reporting.md) and [dependency security](docs/dependency-security.md).

- The workspace currently contains 27 PNG design references in `design-context/`.
- Phase 1 is complete. Phases 2–5 are complete locally; Phase 6 implementation and automated checks are complete, with native device verification pending. See [phases.md](phases.md) and [docs/testing.md](docs/testing.md).
- The user selected GPT-6.1 Sol / High. On 16 October they authorized the additional profile/design/feedback/filter changes **and Phase 7**, superseding the earlier stop before Phase 7.
- The user chose local testing first, with Supabase connected afterward. The app offers an explicit Continue on this device session and persists real local commitments/check-ins using AsyncStorage.
- Expo SDK 57 / React Native 0.86.3 / React 19.2.3, Expo Router, Inter fonts, Reanimated, auth screens, wizard, Focus, details, calendar, and History are implemented.
- Clerk authentication is wired into the existing custom screens using secure token caching, email/password verification, Google SSO, password reset, session restoration, and sign-out. Supabase accepts the active Clerk token through its access-token callback. The user reports that the Clerk-compatible migration ran successfully and that phone sign-in and cloud commitment creation now work after the callback and project-URL fixes. Broader account-isolation and lifecycle checks remain. See [cloud integration handoff](docs/cloud-integration.md).
- TypeScript, 56 automated tests (including real PostgreSQL migrations, security regressions and crash privacy), 15 browser journeys including the lock handoff regression, web export, and Android Hermes/source-map export pass. Clean installation, security patch checks, Expo compatibility, native config generation and Sentry authentication pass. Native notification delivery, haptic feel, the creation fix and Sentry receipt need the user's final APK test. No Android SDK/emulator is configured here.
- Browser preview: http://127.0.0.1:4173 while its process runs. Expo Go server: port 8081; the current LAN QR code is in `artifacts/phase-4/android-expo-go.png`. See [README.md](README.md) for running either again.
- Phase 5 includes pause/resume, exact catch-up expiry, confirmed daily failures, weekly quota evaluation, private reflection, idempotent linked restarts, completion/reward unlock, calendars/events/history, and streaks. Local storage reconciles on read/write/foreground.
- Phase 6 includes reduced-motion and separate haptic preferences, press/selection/setup/modal/list/state transitions, and optional native reminders at a chosen time. Reminder content is private, schedules stop before unresolved expiry, and pause/completion/break/sign-out cancel upcoming reminders.
- The phone's Expo Go binary reported a missing native notification submodule. Notification loading is guarded in Expo Go so local habit flows open; reminders require a LockIn development build for that phone. Native bare-text spacing errors found during the follow-up were removed. Android bundle checks pass; rerun on the phone is pending.
- Basic Clerk/Supabase phone integration is working by user report. Verify persistence, two-account isolation, and cloud lifecycle behavior before Phase 7 release work. Device data is not automatically migrated to cloud accounts.
- A later phone load returned Supabase `42501` (`permission denied for function lockin_snapshot`). The migration grants this RPC to `authenticated`, and an earlier anonymous probe returned the same denial. The request's Clerk token and role have not yet been verified, so the cause remains open. Check whether the error appears only during session restoration or persists on every load before changing permissions. Do not grant the RPC to `anon` as a workaround.
- Phase 7 is in progress. The 0.1.0 preview APK closed immediately on launch; the EAS environment and APK lacked the configured public values, while startup threw on the missing Clerk key. EAS preview now has all three public values, builds validate them, and startup has loading/recovery handling. Replacement 0.2.0 APK build `9412f0b4-dee5-42bd-98e3-17740e36aa7b` finished successfully and is ready for the user's manual test; see the release handoff for its link.
- Basic profile/name editing, destructive red buttons, native splash/icon, expanded haptics/motion and History result/path/status filters are implemented. Account cache/draft cleanup and missing-token handling are strengthened. The follow-up SQL migration adds server validation and a pg_cron sweep; the user reports live application and all readiness checks passed. See [Phase 7 handoff](docs/release-checklist.md).
- Follow-up phone report: the installed 0.2.0 APK saves commitments but crashes only during creation; saved details open normally after relaunch. The 0.2.1 hotfix closes the confirmation dialog before screen replacement, retains the outgoing busy state, stabilizes button native children and suppresses exit animations on whole-screen removal. No phone crash log is available; a replacement APK and manual retest are required before declaring the native crash resolved.
- The 0.2.1 EAS build was canceled. Final 0.2.2/code 4 preview `fb0c0953-bb36-43eb-9ca4-5f954addb533` **finished successfully** with the creation fix, Sentry and security changes; source-map/native-symbol uploads completed. The downloaded APK has all four public values, Sentry native libraries and environment `preview`; no upload token is in its bundle/app config. APK link/evidence are in the release handoff. The user will test this build, including Sentry receipt, before production preparation.
- Continue maintaining these notes as implementation changes or decisions are made.

## Remaining implementation checks

- Confirm the provisional font and inferred geometry against Android screenshots during Phase 2.
- History, Settings, auth support screens, and Completed state are derived from the existing design language because complete references were not supplied.
- Clerk/Supabase project access and configuration began after Phase 6. The applied migration and basic phone flow are reported working, but full cloud verification remains. Do not place privileged backend keys in the mobile app.
- Review the recorded dependency advisories against supported SDK updates before release; details are in the testing handoff.

