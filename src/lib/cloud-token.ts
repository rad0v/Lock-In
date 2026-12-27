export class CloudSessionError extends Error {
  constructor() {
    super(
      "Your account connection is not ready. Sign out and sign in again, then retry.",
    );
  }
}

// Never let Supabase silently fall back to its anonymous key for account requests.
export async function requireCloudToken(
  getToken: () => Promise<string | null>,
  wait = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const token = await getToken();
    if (token) return token;
    if (attempt < 2) await wait(200);
  }
  throw new CloudSessionError();
}
