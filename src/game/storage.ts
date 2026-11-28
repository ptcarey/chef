/** Progress lives on this device only. No accounts, nothing sent anywhere. */
export interface Save {
  unlocked: number;
  best: Record<string, number>;
  muted: boolean;
}

const KEY = 'chef.save.v1';
const fresh = (): Save => ({ unlocked: 1, best: {}, muted: false });

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw) as Partial<Save>;
    return { ...fresh(), ...s, best: { ...(s.best ?? {}) } };
  } catch {
    return fresh();
  }
}

export function save(s: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private mode or storage blocked: the game still works, it just forgets.
  }
}

export function update(fn: (s: Save) => void): Save {
  const s = load();
  fn(s);
  save(s);
  return s;
}
