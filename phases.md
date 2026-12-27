# LockIn — Build Phases and Progress

Last updated: 16 October 2026

Status key: **Not started**, **In progress**, **Complete**, **Complete (local)**, **Implemented; device verification pending**. Phases 2–6 are implemented. The user authorized the additional features and Phase 7 on 16 October. Native device and live cloud release gates remain pending and are not claimed as complete.

| Phase | Status | Deliverable / completion gate | Suggested Codex setting |
| --- | --- | --- | --- |
| 1. Design and behavior spec | Complete | Canonical references and derived screens mapped; navigation confirmed; tokens, components, motion, and commitment rules specified. | GPT-6 Astra, High |
| 2. App foundation | Complete (local) | Expo/TypeScript, reusable UI, guarded navigation, auth integration code, local session, Supabase client/migration. Live auth and native installation pending external setup. | GPT-6.1 Sol, High (user-selected) |
| 3. Commitment creation | Complete (local) | All six steps, date/pace editors, validation, review, confirmation, and resumable draft. Persists locally; cloud repository/RPC prepared. | GPT-6.1 Sol, High |
| 4. Dashboard and daily tracking | Complete (local) | Dashboard, filters/lists, positive binary and numeric logs, catch-up access, details/calendar, History, reload persistence. Browser journeys and Android bundle verified; device testing pending. | GPT-6.1 Sol, High |
| 5. Commitment lifecycle | Complete (local) | Pause/resume with frozen dates, automatic/explicit failure, reflection, idempotent restart, completion/reward unlock, retained history and streaks. | GPT-6.1 Sol, High (user continued) |
| 6. Motion and reminders | Implemented; device verification pending | Selection/press, setup/screen/modal/list/state motion, reduced motion, haptic preferences, opt-in native reminders and date routing. Logic/browser/bundle verification passed; Android delivery and feel still need a device. | GPT-6.1 Sol, High (user continued) |
| 7. Release quality | In progress | Startup/build configuration fixes, accessibility/loading/error and account data checks, SQL integration tests, dependency review, replacement internal APK; device and live-cloud acceptance pending. | GPT-6.1 Sol, High |

The user authorized Phases 2–4 at **GPT-6.1 Sol / High**, then Phases 5–6 and Clerk/Supabase connection. On 16 October they authorized the new feature list and **Phase 7**, superseding the prior stop. No further model handoff is required within this scope.

## Phase 7 and additional features — 16 October 2026

- New authorized milestone: Supabase configuration → crash reporting → dependency security → final preview test, with production preparation afterward. User reports the follow-up migration and all readiness/Cron checks passed. Sentry's Expo-compatible SDK, early initialization, native handlers, source-map/native-symbol upload config, privacy filtering and preview diagnostic event are implemented for 0.2.2/code 4. Published decoder/UUID fixes plus pinned local braces/node-forge mitigations are in place; raw npm findings remain visible. Final verification/build/phone/Sentry receipt checks are in progress. See the new crash-reporting and security handoffs.
- 0.2.2 local gates pass: clean installation, TypeScript, 56 automated tests, 15 browser journeys, Expo compatibility, web and Android/Hermes/source-map exports, security audit treatment check and native config generation. Sentry credentials authenticate and the public config/bundle/map contain no upload token. All four public values are bundled; the two locally patched tooling dependencies are absent from the runtime map. Final EAS preview submission is underway; phone/service receipt remains open.
- Final EAS preview `fb0c0953-bb36-43eb-9ca4-5f954addb533` **finished successfully** (0.2.2/code 4). Build source maps and native symbols uploaded; native upload found 104 files and was not skipped. Downloaded APK inspection verifies version/preview environment, four public values, Sentry libraries for four ABIs, and no upload token in its bundle/app config. The APK link is in the release handoff. Implementation/build work for this milestone is complete; final phone/cloud/Sentry-event acceptance remains with the user before production preparation.

- User reported an EAS preview APK closing immediately on launch. EAS preview had none of the three public configuration values; inspecting the original APK confirmed they were absent. Configured EAS preview, added a build environment gate, startup recovery/error handling, and a guarded notification listener. Final 0.2.0 preview build: `9412f0b4-dee5-42bd-98e3-17740e36aa7b`; the preceding preview was canceled after final filter/permission corrections.
- Implemented a basic profile with name editing, destructive red accents, native splash/icon, expanded haptics and motion, and History result/path/status filters with apply/reset/cancel/empty states.
- Added missing-token retry/denial handling and serialized private cache/draft cleanup that resists late writes after logout or account changes. Improved touch targets, secondary text contrast, busy semantics and unknown-page navigation.
- Added isolated PostgreSQL tests against both migrations. `202610160002_release_hardening.sql` adds validation, rest-date checks, owner transaction locks, explicit RPC grants and a restricted background sweep with pg_cron scheduling. The user now reports applying it and passing every readiness check.
- Constrained nested Expo Router to SDK 57, installed published decoder/UUID fixes and pinned local braces/node-forge mitigations. The original audit was 31 affected paths; the current raw audit is 20 high paths from the two locally mitigated upstream advisories. See `docs/dependency-security.md` for verification and maintenance requirements.
- TypeScript, 56 automated tests, 15 browser journeys, web export and Android/Hermes/source-map export pass. Isolated SQL tests include anonymous denial, two-owner RPC/table/RLS isolation and the restricted scheduled sweep. Separate unconfigured web export verifies startup recovery; the creation regression checks dialog dismissal before navigation and single-save persistence. Native acceptance is pending.
- Final EAS preview build `9412f0b4` finished successfully (0.2.0, Android version code 2). The APK link is in the release handoff, with a local ignored copy under `artifacts/phase-7/`. Phone launch/reminder/haptic checks still need the user's manual test.
- See [release handoff](docs/release-checklist.md) for evidence, migration steps and phone acceptance. The user chose to test the replacement APK manually. Do not mark Phase 7 complete until the remaining gates pass.
- Follow-up: 0.2.0 saves a new commitment but crashes during creation; reopening its details works. Version 0.2.1 (Android code 3) closes confirmation before navigating, retains the departing save state, stabilizes loading-button views, and skips exit animations during screen removal. The regression checks dialog dismissal, one save and reload persistence. Native crash reproduction/confirmation remains unavailable; replacement APK and phone retest are pending.

## Phases 5–6 implementation and verification

- Lifecycle: transactional local reconciliation on reads, foreground, 30-second foreground refresh, and writes; exact 24-hour catch-up; daily and weekly failure rules; paused schedule extension; terminal write protection; end-of-timeline completion and reward unlock.
- History: timestamped events, dated failed outcomes, frozen dates, streak units, private optional reflection, one replacement per failed attempt, previous/new attempt links, completed/broken archive. Old Phase 4 local snapshots remain compatible.
- UI: supplied active/paused/broken detail and reflection language; confirmation for failed daily outcomes; weekly unsuccessful dates stay active until the period deadline. Focus excludes completed and superseded attempts.
- Motion: live system/app reduced-motion preference; selection colors, pressed controls, directional wizard entry/exit, modal open/close, list entry/exit/layout, badge/count/check/reward state changes, saved-lock settle and native stack/tab transitions.
- Feedback: persisted independent haptic toggle; success only after saved writes; restrained failure/pause/resume feedback.
- Reminders: native opt-in permission, quiet Android channel, chosen wall-clock time per attempt zone, private content, cancellation/rescheduling, retry after native scheduling failure, tap routing to the logical date, test reminder, sign-out cleanup. Browser shows availability accurately.
- Verification: 34 domain/storage/reminder tests; 10 browser journeys covering original flows plus lifecycle/preferences/motion; TypeScript and web/Android Hermes exports pass. Screenshot evidence is in `artifacts/phase-6/`.
- Native notification delivery, actual vibration, Android animation feel, keyboard/back and installation remain device checks. The environment has no configured Android SDK/emulator; no native runtime result is claimed.
- Clerk/Supabase connection: all three public environment values are present; Clerk powers the custom sign-in, sign-up/verification, Google, reset, restoration, and sign-out flows. Supabase receives Clerk session tokens. The user reports successful execution of the Clerk-owner RLS/RPC migration and working phone sign-in plus cloud commitment creation on 16 October. Persistence, account isolation, and the full cloud lifecycle still need verification.
- Phone test fix (16 October): Expo Go reported missing native `ExpoTopicSubscriptionModule`, causing route-load warnings and an ErrorBoundary crash. Guarded notification package loading in Expo Go, disabled its reminder control there, and removed bare spacing strings that React Native rejected after startup. TypeScript, 34 logic tests and Android bundle export pass; phone rerun remains the practical confirmation.

## Phases 2–4 implementation and verification

- Foundation: Expo SDK 57, React Native 0.86.3, React 19.2.3, TypeScript, protected Expo Router navigation, reusable reference-based UI, four Inter weights, local session, and cloud auth integration.
- Creation: Build/Quit, names/descriptions, inclusive presets/custom range, daily/weekly/custom-day pace, numeric daily targets, reward, review/lock, idempotent creation, and per-session draft recovery.
- Daily use: Focus dashboard, today/catch-up tracking, independent status filters, Build/Quit lists, positive daily logs, numeric counts, weekly quota progress, dated History, detail/calendar/reward preview, and persistence across reloads.
- Backend preparation: owner-scoped commitments/attempts/check-ins, RLS, and transactional create/log RPC migration. No cloud project or migration execution yet, per the user's choice.
- Verification: TypeScript pass; 14 domain/storage tests pass; 5 browser journeys pass at 390 and 360 widths; Expo package compatibility pass; web and Android/Hermes bundle exports pass.
- Visual review: auth, setup path selection, custom duration, detail and dashboard screenshots; adjusted path choices and timeline linework, and placed the custom calendar inline in step 3 as in reference 7. Original font identity and final Android calibration remain pending.
- Evidence: [manual testing guide](docs/testing.md), [README](README.md), and screenshots/QR/audit in `artifacts/phase-4/`.

### Pending checks (updated after Phase 6)

- No Android SDK/emulator is configured here; the Android bundle compiled, but an APK and actual Android runtime have not been verified. Expo Go server/QR are prepared for the user's device test.
- Basic Clerk/Supabase sign-in and creation work on the user's phone. Live cross-user access, persistence, and cloud lifecycle checks remain. The replacement migration was reported successful.
- Phase 5 is now implemented locally; server authority and scheduled cloud reconciliation belong to the upcoming connection milestone.
- Phase 6 native haptics/reminders require Android device verification. Phase 7 release checks are now underway; dependency advisories and native/live-cloud acceptance remain open.

## Phase 1 completed deliverables

- [Design specification](design.md): reference selection, 18 sampled semantic colors, typography, layout, component states, and motion timing.
- [Design tokens](design-tokens.json): reusable machine-readable values and provenance/confidence notes.
- [Screen specification](docs/screen-spec.md): authentication, tabs, wizard, dashboard, logging, details, history, settings, and reference coverage.
- [Behavior specification](docs/behavior-spec.md): duration, catch-up, pause/resume, quotas, failure, restart, completion, data boundaries, and acceptance examples.
- [Project context](context.md) and [skills ledger](skills.md) updated for the next phase.

### Decisions confirmed by the user

- Focus / History / Settings bottom navigation.
- 24-hour catch-up window before automatic failure for unlogged scheduled work.
- Freeze progress and extend the deadline by paused dates.

### Defaults chosen during specification

- Preserve separate setup and dashboard cream palettes; use 14 for dashboard, 25 for filtered empty state, 27 for binary log shell, and 26 for numeric logging.
- Preserve today's obligations when pausing; schedule freeze starts the next local date. Stop reminders immediately.
- Use inclusive duration, attempt-local time zones, distinct-date weekly quotas, and new linked attempts on restart.
- Use cached reading with online saves for the first release; full offline syncing remains deferred.
- Use Inter provisionally. Original font identity and exact raster-to-layout measurements remain device-validation checks, not verified source facts.

### Verification

- Parsed `design-tokens.json` successfully and verified all 18 sampled semantic colors against their stated original PNGs.
- Checked local Markdown links: none broken. All 27 original PNGs remain present.
- Reviewed navigation, states, and timing examples for agreement across the specifications.
- No app tests or Android build yet: Phase 1 produced specifications; app implementation begins in Phase 2.

### Earlier Phase 2 handoff from Phase 1 (completed locally)

Read `context.md`, `design.md`, `design-tokens.json`, and both files under `docs/` first. Establish the app and shared visual primitives, then navigation/auth and Supabase foundation. Verify the provisional font and geometry against the references during this work. Backend account access/provider configuration may be needed to finish live authentication; keep service keys out of the app.

## Progress log

### 15 October 2026

- Reviewed all 27 images in `design-context/` and summarized the product and visual language.
- Agreed on the proposed React Native/Expo, Supabase, and Reanimated direction.
- Established the seven-phase plan, completion gates, and model/effort recommendations.
- Created project context documents. No app implementation has begun.
- Completed Phase 1 with the user's three behavior/navigation choices and the documented implementation defaults.
- Verified specification artifacts and stopped before Phase 2 at the user's requested model-change boundary.
- User changed to GPT-6.1 Sol / High and authorized coding through Phase 4, with a stop before Phase 5.
- User chose local testing first and Supabase connection afterward; supplied an explicit persisted local session rather than simulated cloud authentication.
- Implemented Phases 2–4 and verified the recorded local test gates. Prepared a live browser preview and Expo Go testing address/QR.
- Stopped before Phase 5 for the user's progress test. Native Android runtime/APK and live Supabase checks are pending.
- User liked the result and authorized Phases 5–6, with a stop before Phase 7; selected Clerk for sign-in and Supabase connection after Phase 6.
- Implemented and verified local lifecycle, motion/preferences, and notification planning/adapters. Updated all four context files and the testing/cloud handoffs. Stopped at the Phase 7 boundary.
- User supplied the three public Clerk/Supabase environment values. Installed Clerk Expo, connected its custom auth flows and secure token cache, added Clerk-token Supabase access, prepared the replacement Clerk RLS/RPC migration, and passed 34 tests, TypeScript, and an Android Hermes export. The user reported successful migration execution on 16 October; provider setup and live data checks remain.
- Phone testing found an unmatched `/sso-callback` route after Google authentication and a generic cloud create failure for both email and Google accounts. Added the OAuth return route and explicit redirect. The save failure was traced to a Supabase URL ending in `/rest/v1/`, which produced a doubled REST path; the app now normalizes it to the project origin. A direct request reached the deployed RPC and received the expected anonymous-access denial. Authenticated phone saving still needs retesting.
- The user confirmed the corrected app, Google login, and cloud commitment creation now work on the phone. The basic connection milestone is working; do not infer cross-account isolation or lifecycle parity from this test.
- A subsequent cloud load produced Supabase `42501`, `permission denied for function lockin_snapshot`. This RPC is granted to `authenticated` in the applied migration; an anonymous request was previously observed to receive the same error. Whether the failing phone request lacked a Clerk token during session restoration or had a token without the required role is unverified. Keep this as an open connection check; do not broaden the RPC grant to `anon`.
- The user asked to discuss the remaining work before Phase 7 later. Documentation was updated; implementation is paused at the existing Phase 7 boundary pending their direction.

Add dated entries here as each phase advances. Record meaningful scope or design changes and the Android build or test used to verify completion.

