import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AdminRoute } from '@/components/AdminRoute';
import { lockAdmin, unlockAdmin } from '@/lib/adminUnlock';

// /admin is only reached by typing the URL. AdminRoute is its door: its own
// login window on every visit (also when already logged in), then an error for
// an account without the admin role or the panel for an admin. It never sends
// anyone elsewhere.

const useAuthMock = vi.fn();
const useAdminRoleMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const signInWithOAuthMock = vi.fn();
const signOutMock = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    signInWithOAuth: signInWithOAuthMock,
    signOut: signOutMock,
    ...useAuthMock(),
  }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { signInWithPassword: (...a: unknown[]) => signInWithPasswordMock(...a) } },
}));
vi.mock('@/hooks/useAdminRole', () => ({
  useAdminRole: () => useAdminRoleMock(),
}));

function renderAdminRoute() {
  const tree = () => (
    <MemoryRouter initialEntries={['/admin/users']}>
      <Routes>
        <Route path="/toegang" element={<div>Auth screen</div>} />
        <Route path="/app/home" element={<div>Regular dashboard</div>} />
        <Route
          path="/admin/users"
          element={
            <AdminRoute>
              <div>Admin panel</div>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
  const view = render(tree());
  return { ...view, rerender: () => view.rerender(tree()) };
}

describe('AdminRoute', () => {
  afterEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    lockAdmin();
  });

  it('shows a loading state while auth is resolving', () => {
    useAuthMock.mockReturnValue({ user: null, loading: true });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: false });
    renderAdminRoute();

    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inloggen' })).not.toBeInTheDocument();
  });

  it('shows a loading state while the role check is resolving after the login', () => {
    unlockAdmin('user-1');
    useAuthMock.mockReturnValue({ user: { id: 'user-1' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: true });
    renderAdminRoute();

    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.queryByText('Geen toegang')).not.toBeInTheDocument();
  });

  it('shows its own login window when nobody is logged in, on /admin itself', () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: false });
    renderAdminRoute();

    expect(screen.getByText('Leapio Admin')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mailadres')).toBeInTheDocument();
    expect(screen.getByLabelText('Wachtwoord')).toBeInTheDocument();
    expect(screen.queryByText('Auth screen')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    // Logging in only: no way to register here.
    expect(screen.queryByText(/Registreren/)).not.toBeInTheDocument();
  });

  it('logs in with e-mail and password from the login window, and unlocks the panel for that user', async () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: true, isLoading: false });
    signInWithPasswordMock.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    const view = renderAdminRoute();

    fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: ' admin@example.com ' } });
    fireEvent.change(screen.getByLabelText('Wachtwoord'), { target: { value: 'geheim123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Inloggen' }));

    await waitFor(() => expect(signInWithPasswordMock).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'geheim123' }));
    // AuthContext catches up with the new user: the panel opens.
    useAuthMock.mockReturnValue({ user: { id: 'admin-1' }, loading: false });
    view.rerender();
    expect(await screen.findByText('Admin panel')).toBeInTheDocument();
  });

  it('asks for the login again when an admin is already logged in (e.g. in the app)', () => {
    useAuthMock.mockReturnValue({ user: { id: 'admin-1', email: 'admin@example.com' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: true, isLoading: false });
    renderAdminRoute();

    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.getByText('Log opnieuw in om het admin paneel te openen.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mailadres')).toHaveValue('admin@example.com');
    expect(screen.getByLabelText('Wachtwoord')).toHaveValue('');
  });

  it('does not count an unlock for another account', () => {
    unlockAdmin('someone-else');
    useAuthMock.mockReturnValue({ user: { id: 'admin-1' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: true, isLoading: false });
    renderAdminRoute();

    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inloggen' })).toBeInTheDocument();
  });

  it('locks again after leaving /admin', async () => {
    unlockAdmin('admin-1');
    useAuthMock.mockReturnValue({ user: { id: 'admin-1' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: true, isLoading: false });
    const first = renderAdminRoute();
    expect(screen.getByText('Admin panel')).toBeInTheDocument();

    first.unmount();
    await new Promise(r => setTimeout(r, 0));
    renderAdminRoute();
    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inloggen' })).toBeInTheDocument();
  });

  it('shows a wrong password as an error in the login window', async () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: false });
    signInWithPasswordMock.mockResolvedValue({ data: { user: null }, error: { message: 'Invalid login credentials', code: 'invalid_credentials' } });
    renderAdminRoute();

    fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: 'admin@example.com' } });
    fireEvent.change(screen.getByLabelText('Wachtwoord'), { target: { value: 'fout' } });
    fireEvent.click(screen.getByRole('button', { name: 'Inloggen' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Verkeerd e-mailadres of wachtwoord.');
  });

  it('remembers to come back to /admin when logging in with Google', async () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: false });
    signInWithOAuthMock.mockResolvedValue({ error: null });
    renderAdminRoute();

    fireEvent.click(screen.getByRole('button', { name: /Doorgaan met Google/ }));

    await waitFor(() => expect(signInWithOAuthMock).toHaveBeenCalledWith('google'));
    expect(sessionStorage.getItem('leapio.admin-return')).toBe('1');
  });

  it('shows an error after logging in with an account without admin rights, and lets them log out', () => {
    unlockAdmin('user-1');
    useAuthMock.mockReturnValue({ user: { id: 'user-1', email: 'ouder@example.com' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: false, isLoading: false });
    renderAdminRoute();

    expect(screen.getByText('Geen toegang')).toBeInTheDocument();
    expect(screen.getByText('ouder@example.com')).toBeInTheDocument();
    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument();
    expect(screen.queryByText('Regular dashboard')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Uitloggen/ }));
    expect(signOutMock).toHaveBeenCalled();
  });

  it('renders the admin panel for an admin after the login', () => {
    unlockAdmin('user-1');
    useAuthMock.mockReturnValue({ user: { id: 'user-1' }, loading: false });
    useAdminRoleMock.mockReturnValue({ isAdmin: true, isLoading: false });
    renderAdminRoute();

    expect(screen.getByText('Admin panel')).toBeInTheDocument();
  });
});
