# LockIn

LockIn is an Android-first habit and commitment tracker built with Expo, React Native, and TypeScript. Create a commitment, track daily progress, and review your history. Data can stay on the device or sync through Clerk and Supabase.

## Run locally

You need Node.js 24 and npm.

```powershell
npm ci
npm start
```

Open the app in Expo Go or an Android development build. To run the web version:

```powershell
npm run web
```

For cloud sign-in and sync, copy `.env.example` to `.env.local` and fill in the Clerk and Supabase public values. Local device mode can be used without cloud credentials.

## Useful commands

```powershell
npm run typecheck
npm test
npm run export:web
npm run preview
```

## Project folders

- `app/` — Expo Router screens and routes
- `src/` — app components, data, and business logic
- `supabase/` — database migrations and checks
- `tests/` — automated tests
- `docs/` — setup and project documentation
