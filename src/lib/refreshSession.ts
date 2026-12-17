// Renews the login cookies when the 1-hour access token has expired.
//
// - A restarting server or a dropped connection is not a logout: those are retried.
// - Refresh tokens are single-use, so only one tab may refresh at a time. A tab that
//   waited for another tab's refresh just reuses its result.

const LOCK_NAME = "ep-token-refresh";
const REFRESHED_AT_KEY = "ep_token_refreshed_at";
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];

/** True only when the server answered and said this session is no longer valid. */
export function isSessionOver(error: any): boolean {
  const status = error?.response?.status;
  return status === 400 || status === 401 || status === 403;
}

function lastRefreshedAt(): number {
  try {
    return Number(localStorage.getItem(REFRESHED_AT_KEY)) || 0;
  } catch {
    return 0;
  }
}

function markRefreshed() {
  try {
    localStorage.setItem(REFRESHED_AT_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: other tabs will simply do their own refresh.
  }
}

/**
 * @param doRefresh   performs the POST to the refresh endpoint
 * @param requestSentAt   when the request that got the 401 was sent
 */
export async function refreshSession(
  doRefresh: () => Promise<unknown>,
  requestSentAt: number = Date.now(),
): Promise<void> {
  const run = async () => {
    for (let attempt = 0; ; attempt++) {
      if (lastRefreshedAt() > requestSentAt) return;
      try {
        await doRefresh();
        markRefreshed();
        return;
      } catch (error) {
        if (isSessionOver(error) || attempt >= RETRY_DELAYS_MS.length) throw error;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      }
    }
  };

  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request(LOCK_NAME, run);
  } else {
    await run();
  }
}
