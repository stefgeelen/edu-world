import { useSyncExternalStore } from 'react';

/**
 * The admin panel asks for a login on every visit, also when the admin is
 * already logged in (e.g. in the app on the same device). A login from the
 * admin login window "unlocks" the panel for that user, in memory only: a
 * reload, a new tab or leaving /admin locks it again (AdminRoute locks on
 * unmount). Google sign-in leaves the page, so AuthCallback unlocks after it.
 *
 * This only guards the screen. The data is guarded server-side (user_roles,
 * RLS and the admin RPCs), whatever this says.
 */
let unlockedUserId: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(l => l());
}

export function unlockAdmin(userId: string) {
  unlockedUserId = userId;
  emit();
}

export function lockAdmin() {
  if (unlockedUserId === null) return;
  unlockedUserId = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The user the admin panel is unlocked for, or null. */
export function useAdminUnlockedUserId(): string | null {
  return useSyncExternalStore(subscribe, () => unlockedUserId, () => null);
}
