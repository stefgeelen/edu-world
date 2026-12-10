import { describe, it, expect, beforeEach } from 'vitest';
import { parentPinSession, pinReset, afterLoginPath, PIN_RESET_PATH, isPinLockedError } from '@/hooks/useParentPin';

// parentPinSession gates the entire parent portal behind a per-tab sessionStorage
// flag. If lock()/unlock() ever stop matching, a child could keep access to the
// parent portal after the app thinks it locked it (or vice versa).
describe('parentPinSession', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('is locked by default', () => {
    expect(parentPinSession.isUnlocked()).toBe(false);
  });

  it('unlock() sets the session flag', () => {
    parentPinSession.unlock();
    expect(parentPinSession.isUnlocked()).toBe(true);
    expect(sessionStorage.getItem('parent_pin_ok')).toBe('1');
  });

  it('lock() clears the session flag', () => {
    parentPinSession.unlock();
    parentPinSession.lock();
    expect(parentPinSession.isUnlocked()).toBe(false);
    expect(sessionStorage.getItem('parent_pin_ok')).toBeNull();
  });

  it('lock() is a no-op when already locked (does not throw)', () => {
    expect(() => parentPinSession.lock()).not.toThrow();
    expect(parentPinSession.isUnlocked()).toBe(false);
  });
});

// "Code vergeten?" logs the parent out and in again; this flag must send that
// login to the PIN screen, and only that login.
describe('pinReset / afterLoginPath', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('goes to the app after a normal login', () => {
    expect(afterLoginPath()).toBe('/app');
  });

  it('goes to the change-PIN screen after "Code vergeten?"', () => {
    pinReset.request();
    expect(afterLoginPath()).toBe(PIN_RESET_PATH);
    expect(PIN_RESET_PATH).toContain('change=1');
  });

  it('forgets the request once cleared', () => {
    pinReset.request();
    pinReset.clear();
    expect(afterLoginPath()).toBe('/app');
  });
});

describe('isPinLockedError', () => {
  it('recognises the server lock', () => {
    expect(isPinLockedError({ message: 'PIN locked' })).toBe(true);
    expect(isPinLockedError({ message: 'Niet ingelogd' })).toBe(false);
    expect(isPinLockedError(null)).toBe(false);
  });
});
