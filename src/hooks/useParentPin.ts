import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

const SESSION_KEY = 'parent_pin_ok';

/**
 * Check if the current authenticated parent already has a PIN configured.
 */
export function useHasParentPin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['has-parent-pin', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('has_parent_pin');
      if (error) throw error;
      return Boolean(data);
    },
  });
}

/** set_parent_pin answered that the current PIN was needed and wrong. */
export class WrongCurrentPinError extends Error {
  constructor() {
    super('De huidige code klopt niet.');
  }
}

/**
 * May this parent pick a new PIN without typing the current one? True when no
 * PIN exists yet, or after a password/Google login of at most 10 minutes ago
 * (the "Code vergeten?" route). The server checks the same rule again.
 */
export function useParentPinResetAllowed(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['parent-pin-reset-allowed', user?.id],
    enabled: !!user && enabled,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('parent_pin_reset_allowed');
      if (error) throw error;
      return Boolean(data);
    },
  });
}

/**
 * Mutation to set/update the parent's 4-digit PIN.
 * Server-side validates 4-digit numeric format and bcrypt-hashes the value.
 * Changing an existing PIN needs `currentPin`, unless the parent just logged in.
 */
export function useSetParentPin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ pin, currentPin }: { pin: string; currentPin?: string }) => {
      const { data, error } = await supabase.rpc('set_parent_pin', {
        p_pin: pin,
        p_current_pin: currentPin,
      });
      if (error) throw error;
      if (data === 'wrong_pin') throw new WrongCurrentPinError();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['has-parent-pin'] });
      qc.invalidateQueries({ queryKey: ['parent-pin-reset-allowed'] });
      pinReset.clear();
      sessionStorage.setItem(SESSION_KEY, '1');
    },
  });
}

/**
 * Mutation to verify a PIN attempt. On success, marks the session unlocked.
 */
export function useVerifyParentPin() {
  return useMutation({
    mutationFn: async (pin: string) => {
      const { data, error } = await supabase.rpc('verify_parent_pin', { p_pin: pin });
      if (error) throw error;
      return Boolean(data);
    },
    onSuccess: (ok) => {
      if (ok) sessionStorage.setItem(SESSION_KEY, '1');
    },
  });
}

/** verify_parent_pin / set_parent_pin refuse: too many wrong tries for now. */
export function isPinLockedError(e: unknown): boolean {
  return /pin locked/i.test((e as { message?: string } | null)?.message ?? '');
}

/** Where "Code vergeten?" sends the parent after logging in again. */
export const PIN_RESET_PATH = '/auth/setup-pin?change=1&redirect=/app/parent';
const RESET_KEY = 'parent_pin_reset_after_login';

/**
 * "Code vergeten?": the parent logs out and in again; a fresh login may pick a
 * new PIN without the old one (server rule, 10 minutes). This flag remembers,
 * across that login in the same tab, to go to the PIN screen afterwards.
 */
export const pinReset = {
  request: () => sessionStorage.setItem(RESET_KEY, '1'),
  pending: () => sessionStorage.getItem(RESET_KEY) === '1',
  clear: () => sessionStorage.removeItem(RESET_KEY),
};

/** Where to go right after a parent logs in. */
export function afterLoginPath(): string {
  return pinReset.pending() ? PIN_RESET_PATH : '/app';
}

export const parentPinSession = {
  isUnlocked: () => sessionStorage.getItem(SESSION_KEY) === '1',
  unlock: () => sessionStorage.setItem(SESSION_KEY, '1'),
  lock: () => sessionStorage.removeItem(SESSION_KEY),
};
