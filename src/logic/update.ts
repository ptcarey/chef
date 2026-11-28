/** Record of the last time the game reloaded to pick up a version. */
export interface ReloadAttempt {
  build: string;
  at: number;
}

/** Wait this long before trying the same version again (stops reload loops while a deploy spreads). */
export const RETRY_AFTER_MS = 10 * 60 * 1000;

/**
 * Should the game reload to pick up a newer build?
 * Yes when the server has a different build, unless we already reloaded for
 * that exact build very recently and still got the old one.
 */
export function shouldReload(
  current: string,
  latest: string | null | undefined,
  lastAttempt: ReloadAttempt | null,
  now: number,
): boolean {
  if (!latest || latest === current) return false;
  if (lastAttempt && lastAttempt.build === latest && now - lastAttempt.at < RETRY_AFTER_MS) return false;
  return true;
}
