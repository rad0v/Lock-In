# LockIn — Skills and Working Practices

Last updated: 16 October 2026

This file records the capabilities and project practices needed to build LockIn, plus any Codex skills actually used. Update it as work progresses.

## Implementation capabilities

| Area | Needed capability | Planned use |
| --- | --- | --- |
| Android app | React Native, Expo, TypeScript, Expo Router | Screens, navigation, Android builds. |
| Visual implementation | Responsive React Native layout and reusable design tokens | Faithful reproduction of the supplied references. |
| Motion | React Native Reanimated and Expo Haptics | Microinteractions, entry/exit, layout and state transitions, touch feedback. |
| Backend | Clerk authentication, Supabase Postgres, row-level security | Private accounts, commitments, check-ins, history, and reflections. |
| Device features | Expo Notifications | Local reminders and, if later needed, remote push. |
| Verification | Android emulator/device testing, accessibility checks | Validate layouts, behavior, reduced motion, and installable builds. |

## Codex skills used

- **openai-docs** — used to check current official OpenAI guidance for the phase-by-phase model and reasoning effort recommendations. It does not add a runtime dependency to the app.

## Phase 1 methods and handoff

- Inspected the original PNGs with image-viewing tools, including their palette and typography boards.
- Used Pillow to read RGB frequencies from the supplied PNGs; original references were not modified.
- Produced reusable design tokens, screen specifications, a state transition diagram, and behavior acceptance cases.
- No new Codex skill was installed or invoked during Phase 1. Image inspection and writing project specifications used the available file/image tools.
- Future UI work should consume `design-tokens.json` and the canonical references in `design.md`; consult `docs/behavior-spec.md` before implementing scheduling or state changes.
- Validate current official library documentation when implementation begins; Phase 1 did not choose or install package versions.

## Skill use guidelines for this project

- Read applicable `SKILL.md` instructions before using a Codex skill.
- Use the design references and this project's recorded decisions as the source of truth for UI work.
- Keep a dated record in `phases.md` when a phase or a meaningful part of it is completed.
- Use `design.md` to record resolved visual variants and design tokens.
- Add newly used skills here with their purpose; do not list unused skills as completed work.

## Phases 2–4 implementation ledger

- Built with Expo SDK 57 / React Native 0.86.3 / React 19.2.3 / TypeScript 6, Expo Router, Reanimated 4, AsyncStorage, Supabase JS, SecureStore, and locally bundled Inter fonts. Exact installed versions are in `package-lock.json`.
- Used official Expo/Supabase documentation for current protected routing, compatible native dependencies, auth persistence, and deep-link behavior.
- Used Node's test runner with `tsx` for 14 date/storage acceptance cases and Playwright with isolated Edge sessions for five browser journeys. Tested the web-rendered React Native app rather than automating the user's existing browser sessions.
- Exported web and Android/Hermes bundles; Android native runtime and cloud access verification remain pending.
- No additional Codex skill or plugin was installed for app implementation. Supabase is prepared through its SDK and migration, with live connection deferred by the user.
- The earlier Phase 5 boundary was superseded when the user approved Phases 5–6. The active boundary is before Phase 7.

## Phases 5–6 implementation ledger

- Read the stored behavior contract and revisited original broken/paused/reflection PNGs with image tools; originals remain unchanged.
- Implemented pure lifecycle and reminder-planning functions with injected clocks/storage, serialized atomic local changes, and retry-safe notification scheduling.
- Verified 34 domain/storage/reminder cases and 10 isolated Edge journeys, including normal/reduced motion. Reviewed screenshots and compiled web and Android/Hermes bundles.
- Used official [Expo Notifications SDK 57 documentation](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/) and installed native package source for compatible APIs, permission handling, and Android's inexact-alarm fallback. Phone testing showed this Expo Go binary lacks a required notifications submodule; the app now defers package loading and disables reminders in Expo Go. Reminder delivery needs a LockIn development build.
- Checked official Clerk/Supabase integration documentation and recorded a separate handoff. Live services and Clerk SDK setup are deferred until the next milestone.
- No new Codex skills/plugins or subagents were used. Android device verification is still pending; Phase 7 release checks were not implemented.

## Phase 7 methods

- The Supabase/Sentry/security milestone uses official Sentry/Expo/Supabase documentation, an Expo-compatible native SDK, a pure event privacy filter, and pinned dependency patches with source hashes and adversarial regression tests. Verified a clean `npm ci` reapplies the patches. The raw npm findings are retained alongside their treatment; no package versions or audit records are falsified. Supabase application/readiness is verified by the user's report. No new skill/plugin or subagent was used.

- The user authorized Phase 7 and the additional UI features on 16 October, superseding the previous stop.
- Used EAS CLI to inspect the existing preview build/environment, populate its three public app values without logging values, and build a replacement APK. Inspected APK ZIP/Hermes contents using built-in Node tools; stored only configuration-presence results.
- Added PGlite as a development-only PostgreSQL runtime for real SQL permission/lifecycle tests with injected time and two simulated JWT subjects. Live Clerk JWT validation still requires phone/service checks.
- Used isolated Playwright/Edge sessions for profile, History filters, compact enlarged-text checks, and a separate export without configuration to test startup recovery. Generated repo-native SVG/PNG splash/icon assets with an isolated headless browser.
- Reviewed dependency advisories and applied supported patch updates. No new skill/plugin or subagent was used for implementation. The OpenAI Docs skill was used earlier to check the model recommendation.
- For the 0.2.1 lock-in crash investigation, read installed React Native Modal and Reanimated layout configuration sources and related upstream Android view-lifecycle reports. Added a normal-motion dialog/navigation regression and separated configured/unconfigured exports with clean Metro transforms. The phone's crash log was not captured; successful bundling/browser tests do not establish native crash resolution.

