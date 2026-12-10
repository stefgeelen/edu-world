import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { SetupParentPin } from '@/screens/SetupParentPin';
import { createTestQueryClient } from '@/test/testUtils';

// Changing an existing PIN (/auth/setup-pin?change=1) used to need nothing but
// the logged-in session, so a child could open the URL and pick a new code.
// Now the current code comes first, unless the parent just logged in again
// ("Code vergeten?"). The server enforces the same; these cover the screen.

// input-otp needs browser APIs jsdom lacks.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= NoopResizeObserver as unknown as typeof ResizeObserver;
document.elementFromPoint ??= () => null;

const navigateMock = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});

const signOut = vi.fn(async () => {});
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'parent-1' }, loading: false, signOut }),
}));

let resetAllowed = false;
let verifyResult = true;
const rpc = vi.fn(async (name: string, _args?: unknown) => {
  switch (name) {
    case 'has_parent_pin':
      return { data: true, error: null };
    case 'parent_pin_reset_allowed':
      return { data: resetAllowed, error: null };
    case 'verify_parent_pin':
      return { data: verifyResult, error: null };
    case 'set_parent_pin':
      return { data: 'ok', error: null };
    default:
      return { data: null, error: null };
  }
});
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: 't' } } }) },
    rpc: (name: string, args?: unknown) => rpc(name, args),
  },
}));

function renderScreen(url = '/auth/setup-pin?change=1&redirect=/app/parent') {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <SetupParentPin />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const typePin = (pin: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value: pin } });

describe('SetupParentPin, changing an existing PIN', () => {
  // input-otp starts 2 s and 5 s timers that touch window; with real timers
  // they could fire after this file's environment is gone (an unhandled
  // "window is not defined" in CI). Fake ones are simply dropped.
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    resetAllowed = false;
    verifyResult = true;
  });

  it('asks for the current code first', async () => {
    renderScreen();
    expect(await screen.findByText('Voer je huidige code in')).toBeInTheDocument();
    expect(screen.getByText('Code vergeten?')).toBeInTheDocument();
  });

  it('stays on the current-code step when the code is wrong', async () => {
    verifyResult = false;
    renderScreen();
    await screen.findByText('Voer je huidige code in');

    typePin('1357');

    await waitFor(() => expect(rpc).toHaveBeenCalledWith('verify_parent_pin', { p_pin: '1357' }));
    expect(screen.getByText('Voer je huidige code in')).toBeInTheDocument();
  });

  it('sends the checked current code along with the new one', async () => {
    renderScreen();
    await screen.findByText('Voer je huidige code in');

    typePin('1357');
    expect(await screen.findByText('Wijzig je toegangscode')).toBeInTheDocument();
    typePin('2468');
    expect(await screen.findByText('Bevestig je nieuwe code')).toBeInTheDocument();
    typePin('2468');

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('set_parent_pin', { p_pin: '2468', p_current_pin: '1357' })
    );
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/app/parent', { replace: true }));
  });

  it('skips the current code right after a fresh login', async () => {
    resetAllowed = true;
    renderScreen();
    expect(await screen.findByText('Wijzig je toegangscode')).toBeInTheDocument();
    expect(screen.queryByText('Voer je huidige code in')).toBeNull();
  });

  it('"Code vergeten?" logs out and remembers to come back here', async () => {
    renderScreen();
    fireEvent.click(await screen.findByText('Code vergeten?'));

    await waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(sessionStorage.getItem('parent_pin_reset_after_login')).toBe('1');
    expect(navigateMock).toHaveBeenCalledWith('/toegang', { replace: true });
  });

  it('never follows a ?redirect= to another site', async () => {
    resetAllowed = true;
    renderScreen('/auth/setup-pin?change=1&redirect=//evil.example');
    await screen.findByText('Wijzig je toegangscode');

    typePin('2468');
    await screen.findByText('Bevestig je nieuwe code');
    typePin('2468');

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/app/add-child', { replace: true }));
    expect(navigateMock).not.toHaveBeenCalledWith('//evil.example', expect.anything());
  });
});
