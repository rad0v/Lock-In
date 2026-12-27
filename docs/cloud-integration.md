# Clerk + Supabase connection handoff

Updated 16 October 2026. The user selected **Clerk for sign-in** and **Supabase for app data**. Basic integration is working by user report; Phase 7 is now authorized. See [release handoff](release-checklist.md) for the latest migration and acceptance steps.

**Latest:** the user reports applying `202610160002_release_hardening.sql` after enabling Cron and receiving `true` for all checks in `supabase/checks/release_readiness.sql`, including the most recent scheduled run. The database configuration step is complete by user verification. Keep account/session/isolation/lifecycle acceptance for the final installed build; the SQL checks do not simulate real Clerk sign-in.

## Current boundary

The three public environment values are present. Clerk is integrated into the custom auth UI and supplies its active session token to Supabase. Existing device data stays intact and there is no automatic device-to-cloud migration.

The old `202610150001_phase_2_to_4.sql` file remains an **undeployed legacy prototype** and must not be applied. The replacement is `supabase/migrations/202610160001_clerk_cloud.sql`; it uses Clerk text subjects and `auth.jwt()->>'sub'` ownership checks.

The user reported `Success. No rows returned.` after running the replacement migration in Supabase on 16 October 2026. This confirms query execution but not yet authenticated app access or user isolation.

Phone testing then showed that Clerk Google OAuth created a user but returned to a missing `/sso-callback` route. The app now contains that route and supplies the redirect explicitly. Cloud commitment creation still returned a generic error for both email and Google accounts. The development build now displays and logs the Supabase error code/message so the failing auth or RPC condition can be identified on the next test; no credentials are logged.

The first cloud save failure was traced to `EXPO_PUBLIC_SUPABASE_URL` containing `/rest/v1/`. Supabase JS adds this path itself, so requests went to a doubled path and returned 404. The app now normalizes the configured URL to the HTTPS project origin. A direct check against the corrected endpoint reached the deployed RPC and returned the expected `42501` denial for an anonymous request.

The user then confirmed that phone login and commitment creation work after these fixes. A later `Load commitments` request returned `42501` (`permission denied for function lockin_snapshot`). The migration grants this function to `authenticated` only, and the same denial occurred in an earlier anonymous probe. The role and token of the failing phone request are not yet known. If the error happens only as the session starts, investigate token readiness; if it persists, verify Clerk's Supabase integration, Supabase's Clerk third-party provider, and the token's `role: authenticated` claim. Do not grant the function to `anon` to hide the problem.

Remaining acceptance checks are reliable cloud loading after sign-in/session restoration, sign-out/sign-in persistence, a second account seeing none of the first account's data, check-ins, pause/resume, failure/restart, and expiry/completion behavior in cloud mode. Phase 7 now prevents null-token requests from falling back to anonymous access and provides an actionable permission error. Live provider/role verification remains necessary if that error persists.

The original preview APK did not contain the three public app values and its EAS preview environment was empty. Preview is now populated, and remote builds validate configuration before producing an APK. Production has a separate environment and requires a Clerk live key.

## Dashboard configuration to verify if cloud loading keeps failing

1. In Clerk, enable the Native API, email/password sign-in, email verification, and Google social connection.
2. In Clerk, activate the Supabase integration and copy the Clerk domain it displays.
3. In Supabase, open Authentication > Sign In / Providers > Third-Party Auth, add Clerk, and paste that domain.
4. Restart Expo so `.env.local` is bundled, then create one test account and one commitment.
5. Sign out and back in, then confirm the commitment reappears. Repeat with a second account to confirm account isolation.

## Connection work

1. Configure the Clerk and Supabase dashboard settings listed above.
2. Verify the applied Clerk-compatible migration with a live account and data test. Never ship a service-role key.
3. Apply `202610160002_release_hardening.sql` after enabling pg_cron in Supabase. Server lifecycle functions are implemented and tested locally; this follow-up strengthens validation, permissions, transaction serialization and background reconciliation. Verify successful Cron runs after application. Do not rerun the initial table-creation migration.
4. Verify the Clerk-scoped repository/cache in live sessions. Device data stays separate; queued cloud cache/draft writes are now blocked after logout and account changes.
5. Verify native redirects in an installed app, two-user data isolation, expired sessions, denied writes, rollback/retry behavior, and parity with local lifecycle tests.

## Official references checked

- [Clerk's Supabase integration](https://clerk.com/docs/guides/development/integrations/databases/supabase)
- [Supabase's Clerk third-party authentication](https://supabase.com/docs/guides/auth/third-party/clerk)
- [Clerk Expo quickstart](https://clerk.com/docs/expo/getting-started/quickstart)

The integration scopes database access; it does not automatically synchronize Clerk user records into Supabase. Add profile synchronization only if the app needs persisted profile records.
