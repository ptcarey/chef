import { shouldReload, type ReloadAttempt } from '../logic/update';

/**
 * Keeps the game on the latest version.
 *
 * - Checks /version.json (never cached) when the game opens, every minute,
 *   and whenever the app comes back to the foreground.
 * - When a newer build is live, it waits for a safe moment (the menu, or a
 *   button tap on the results screen) and reloads. It never interrupts a round.
 * - No service worker: nothing can pin an old copy on the device. Any service
 *   worker left on this domain is removed.
 */
const CHECK_EVERY_MS = 60_000;
const TRIED_KEY = 'chef.update.tried';

let pending: string | null = null;
let atSafePoint = false;
let started = false;

export function startUpdateWatcher(): void {
  if (started || import.meta.env.DEV) return;
  started = true;

  try {
    navigator.serviceWorker?.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
  } catch {
    // Not supported: nothing to clean up.
  }

  void check();
  setInterval(() => void check(), CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
  // Coming back via the back button or from the app switcher can restore an old page.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) void check();
  });
}

/** Scenes call this: true on the menu (safe to reload), false during play and results. */
export function setSafePoint(safe: boolean): void {
  atSafePoint = safe;
  if (safe) applyUpdateIfPending();
}

/** Reloads now if an update is waiting. Returns true if the page is reloading. */
export function applyUpdateIfPending(): boolean {
  if (!pending) return false;
  const build = pending;
  pending = null;
  try {
    sessionStorage.setItem(TRIED_KEY, JSON.stringify({ build, at: Date.now() } satisfies ReloadAttempt));
  } catch {
    // Storage blocked: the retry guard just will not apply.
  }
  // A changed query string also gets past any cache that kept the old page.
  const url = new URL(location.href);
  url.searchParams.set('v', build);
  location.replace(url.toString());
  return true;
}

async function check(): Promise<void> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { build } = (await res.json()) as { build?: string };
    if (shouldReload(__BUILD_ID__, build, lastAttempt(), Date.now())) {
      pending = build!;
      if (atSafePoint) applyUpdateIfPending();
    }
  } catch {
    // Offline or a blip: try again next time.
  }
}

function lastAttempt(): ReloadAttempt | null {
  try {
    const raw = sessionStorage.getItem(TRIED_KEY);
    return raw ? (JSON.parse(raw) as ReloadAttempt) : null;
  } catch {
    return null;
  }
}
