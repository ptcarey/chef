import { describe, expect, it } from 'vitest';
import { RETRY_AFTER_MS, shouldReload } from '../src/logic/update';

describe('shouldReload', () => {
  const now = 1_000_000_000;

  it('stays put when the server has the same build', () => {
    expect(shouldReload('a', 'a', null, now)).toBe(false);
  });

  it('stays put when the version check failed', () => {
    expect(shouldReload('a', null, null, now)).toBe(false);
    expect(shouldReload('a', undefined, null, now)).toBe(false);
  });

  it('reloads when the server has a newer build', () => {
    expect(shouldReload('a', 'b', null, now)).toBe(true);
  });

  it('does not loop if a reload for that build just happened and the old page came back', () => {
    expect(shouldReload('a', 'b', { build: 'b', at: now - 1000 }, now)).toBe(false);
  });

  it('tries the same build again after the retry window', () => {
    expect(shouldReload('a', 'b', { build: 'b', at: now - RETRY_AFTER_MS - 1 }, now)).toBe(true);
  });

  it('reloads straight away for a different, even newer build', () => {
    expect(shouldReload('a', 'c', { build: 'b', at: now - 1000 }, now)).toBe(true);
  });
});
