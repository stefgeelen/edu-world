import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';

// Only the admin part of the callback: a Google sign-in started from the
// admin login (/admin) comes back to /admin, never into onboarding.

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});

const useAuthMock = vi.fn();
vi.mock('@/context/AuthContext', () => ({ useAuth: () => useAuthMock() }));

const rpcMock = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...a: unknown[]) => rpcMock(...a) },
}));

const toastErrorMock = vi.fn();
vi.mock('sonner', () => ({ toast: { error: (...a: unknown[]) => toastErrorMock(...a) } }));

import { AuthCallback } from '@/screens/AuthCallback';
import { lockAdmin, useAdminUnlockedUserId } from '@/lib/adminUnlock';
import { renderHook } from '@testing-library/react';

describe('AuthCallback, started from the admin login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    rpcMock.mockResolvedValue({ data: true, error: null });
    lockAdmin();
  });

  it('goes back to /admin, unlocked for this user, and forgets the flag', async () => {
    sessionStorage.setItem('leapio.admin-return', '1');
    useAuthMock.mockReturnValue({ user: { id: 'admin-1' }, loading: false });
    render(<AuthCallback />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/admin', { replace: true }));
    expect(rpcMock).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('leapio.admin-return')).toBeNull();
    expect(renderHook(() => useAdminUnlockedUserId()).result.current).toBe('admin-1');
  });

  it('goes back to /admin with an error when the sign-in failed', async () => {
    sessionStorage.setItem('leapio.admin-return', '1');
    useAuthMock.mockReturnValue({ user: null, loading: false });
    render(<AuthCallback />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/admin', { replace: true }));
    expect(toastErrorMock).toHaveBeenCalled();
    expect(renderHook(() => useAdminUnlockedUserId()).result.current).toBeNull();
  });

  it('goes on into the app as usual without the flag', async () => {
    useAuthMock.mockReturnValue({ user: { id: 'parent-1' }, loading: false });
    render(<AuthCallback />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/app', { replace: true }));
  });
});
