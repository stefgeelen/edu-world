import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createTestQueryClient, queryWrapper, fakeSupabaseChain } from './testUtils';

// AdminBetaSignups is the waiting list table + CSV export, plus "Toegang
// geven": the admin puts an email on the list so that address can sign up.

const fromMock = vi.fn();
const toastSuccess = vi.fn();
const toastInfo = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    info: (...a: unknown[]) => toastInfo(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

const rpcMock = vi.fn();
const invokeMock = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    rpc: (...args: unknown[]) => rpcMock(...args),
    functions: { invoke: (...args: unknown[]) => invokeMock(...args) },
  },
}));

// Open-beta switch (Admin → Beta). Closed by default: the waiting list.
const registration = { open: false, isLoading: false };
vi.mock('@/hooks/useRegistrationOpen', () => ({
  REGISTRATION_SETTINGS_KEY: ['registration-settings'],
  useRegistrationOpen: () => registration,
}));

import { AdminBetaSignups } from '@/screens/admin/AdminBetaSignups';

function renderScreen() {
  const queryClient = createTestQueryClient();
  const Wrapper = queryWrapper(queryClient);
  return render(<Wrapper><AdminBetaSignups /></Wrapper>);
}

const SIGNUP_1 = {
  id: 'signup-1',
  email: 'parent1@example.test',
  full_name: 'Test Parent One',
  child_grade: '3',
  source: 'social',
  created_at: '2026-01-05T10:00:00Z',
};
const SIGNUP_2 = {
  id: 'signup-2',
  email: 'parent2@example.test',
  full_name: null,
  child_grade: null,
  source: null,
  created_at: '2026-01-06T10:00:00Z',
};

describe('AdminBetaSignups', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registration.open = false;
    registration.isLoading = false;
    // admin_beta_open_mail_pending: nobody left by default.
    rpcMock.mockResolvedValue({ data: 0, error: null });
  });

  it('shows a loading spinner while the signups are being fetched', () => {
    fromMock.mockReturnValue(fakeSupabaseChain({ data: null, error: null }));
    const { container } = renderScreen();
    expect(container.querySelector('.animate-spin')).toBeTruthy();
  });

  it('shows an error message when the query fails', async () => {
    fromMock.mockReturnValue(fakeSupabaseChain({ data: null, error: new Error('db down') }));
    renderScreen();
    await waitFor(() => expect(screen.getByText('Fout bij laden van beta-aanmeldingen.')).toBeInTheDocument());
  });

  it('renders signup rows, falling back to "—" for null optional fields', async () => {
    fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1, SIGNUP_2], error: null }));
    renderScreen();

    await waitFor(() => expect(screen.getByText('2 aanmeldingen')).toBeInTheDocument());
    expect(screen.getByText('parent1@example.test')).toBeInTheDocument();
    expect(screen.getByText('Test Parent One')).toBeInTheDocument();

    const row2 = screen.getByText('parent2@example.test').closest('tr') as HTMLElement;
    expect(row2.textContent).toMatch(/—/);
  });

  it('counts signups per campaign, older ones without a campaign as "website"', async () => {
    const fromInstagram = { ...SIGNUP_1, id: 'signup-3', email: 'parent3@example.test', source: 'instagram · hero' };
    const fromInstagram2 = { ...SIGNUP_1, id: 'signup-4', email: 'parent4@example.test', source: 'instagram · footer' };
    fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1, SIGNUP_2, fromInstagram, fromInstagram2], error: null }));
    renderScreen();

    const summary = await screen.findByLabelText('Aanmeldingen per bron');
    expect(summary.textContent).toBe('website2instagram2');
  });

  it('shows the empty state and disables export when there are no signups', async () => {
    fromMock.mockReturnValue(fakeSupabaseChain({ data: [], error: null }));
    renderScreen();

    await waitFor(() => expect(screen.getByText('Nog geen aanmeldingen.')).toBeInTheDocument());
    expect(screen.getByText('Export CSV').closest('button')).toBeDisabled();
  });

  describe('CSV export', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createObjectURLMock = vi.fn((_blob: Blob) => 'blob:mock-url');
    const revokeObjectURLMock = vi.fn();

    beforeEach(() => {
      window.URL.createObjectURL = createObjectURLMock;
      window.URL.revokeObjectURL = revokeObjectURLMock;
    });

    afterEach(() => {
      clickSpy.mockClear();
      createObjectURLMock.mockClear();
      revokeObjectURLMock.mockClear();
    });

    it('builds a CSV blob and triggers a download when "Export CSV" is clicked', async () => {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      renderScreen();
      await waitFor(() => expect(screen.getByText('1 aanmelding')).toBeInTheDocument());

      fireEvent.click(screen.getByText('Export CSV'));

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      const blob = createObjectURLMock.mock.calls[0][0] as Blob;
      expect(blob.type).toBe('text/csv;charset=utf-8;');
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  describe('Toegang geven', () => {
    // admin_grant_beta_access answers 'granted' or 'already'; the other RPCs
    // on this screen (pending open-beta mails) get 0.
    function grantRpc(result: { data: unknown; error: unknown }) {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1, { ...SIGNUP_2, access_granted_at: '2026-01-07T10:00:00Z' }], error: null }));
      rpcMock.mockImplementation((fn: string) =>
        Promise.resolve(fn === 'admin_grant_beta_access' ? result : { data: 0, error: null }));
    }

    it('keeps the button disabled until a valid email is typed', async () => {
      grantRpc({ data: 'granted', error: null });
      renderScreen();
      await screen.findByText('2 aanmeldingen');

      const button = screen.getByRole('button', { name: /^Toegang geven$/ });
      expect(button).toBeDisabled();
      fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: 'geen-adres' } });
      expect(button).toBeDisabled();
      fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: 'nieuw@example.test' } });
      expect(button).toBeEnabled();
    });

    it('grants the email (lowercased) through the server function', async () => {
      grantRpc({ data: 'granted', error: null });
      renderScreen();
      await screen.findByText('2 aanmeldingen');

      fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: '  Nieuw@Example.test ' } });
      fireEvent.click(screen.getByRole('button', { name: /^Toegang geven$/ }));

      await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
      expect(rpcMock).toHaveBeenCalledWith('admin_grant_beta_access', { p_email: 'nieuw@example.test' });
      expect(screen.getByLabelText('E-mailadres')).toHaveValue('');
    });

    it('shows who has access, and grants a waiting-list row with one tap', async () => {
      grantRpc({ data: 'granted', error: null });
      renderScreen();
      await screen.findByText('2 aanmeldingen');

      const granted = screen.getByText('parent2@example.test').closest('tr') as HTMLElement;
      expect(granted.textContent).toContain('Ja');
      expect(screen.queryByRole('button', { name: 'parent2@example.test toegang geven' })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'parent1@example.test toegang geven' }));
      await waitFor(() => expect(rpcMock).toHaveBeenCalledWith('admin_grant_beta_access', { p_email: 'parent1@example.test' }));
      await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
    });

    it('says the address already has access', async () => {
      grantRpc({ data: 'already', error: null });
      renderScreen();
      await screen.findByText('2 aanmeldingen');

      fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: 'parent2@example.test' } });
      fireEvent.click(screen.getByRole('button', { name: /^Toegang geven$/ }));

      await waitFor(() => expect(toastInfo).toHaveBeenCalled());
      expect(toastError).not.toHaveBeenCalled();
    });

    it('shows an error toast when saving fails', async () => {
      grantRpc({ data: null, error: { code: '42501', message: 'denied' } });
      renderScreen();
      await screen.findByText('2 aanmeldingen');

      fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: 'nieuw@example.test' } });
      fireEvent.click(screen.getByRole('button', { name: /^Toegang geven$/ }));

      await waitFor(() => expect(toastError).toHaveBeenCalled());
    });
  });

  describe('Verwijderen', () => {
    function chainWithDelete(deleteResult: { data: unknown; error: unknown }) {
      const deleteSpy = vi.fn();
      fromMock.mockImplementation(() => {
        const chain = fakeSupabaseChain({ data: [SIGNUP_1, SIGNUP_2], error: null });
        chain.delete = () => {
          const del = fakeSupabaseChain(deleteResult);
          del.eq = (col: unknown, val: unknown) => {
            deleteSpy(col, val);
            return del;
          };
          return del;
        };
        return chain;
      });
      return deleteSpy;
    }

    async function openDialogFor(email: string) {
      renderScreen();
      await screen.findByText('2 aanmeldingen');
      fireEvent.click(screen.getByRole('button', { name: `${email} verwijderen` }));
      return screen.findByRole('alertdialog');
    }

    it('asks for confirmation before deleting anything', async () => {
      const deleteSpy = chainWithDelete({ data: [{ id: 'signup-1' }], error: null });
      const dialog = await openDialogFor('parent1@example.test');

      expect(dialog.textContent).toContain('parent1@example.test');
      fireEvent.click(screen.getByRole('button', { name: 'Annuleren' }));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it('deletes the chosen row after confirming', async () => {
      const deleteSpy = chainWithDelete({ data: [{ id: 'signup-2' }], error: null });
      await openDialogFor('parent2@example.test');

      fireEvent.click(screen.getByRole('button', { name: 'Verwijderen' }));

      await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Van de wachtlijst gehaald.'));
      expect(deleteSpy).toHaveBeenCalledWith('id', 'signup-2');
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    });

    it('shows an error when nothing was deleted (silent RLS denial)', async () => {
      chainWithDelete({ data: [], error: null });
      await openDialogFor('parent1@example.test');

      fireEvent.click(screen.getByRole('button', { name: 'Verwijderen' }));

      await waitFor(() => expect(toastError).toHaveBeenCalled());
      expect(toastSuccess).not.toHaveBeenCalled();
    });
  });

  describe('open beta', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('opens registration after the admin confirms', async () => {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      renderScreen();
      await screen.findByText('1 aanmelding');

      fireEvent.click(screen.getByRole('button', { name: /Open voor iedereen/ }));

      await waitFor(() => expect(rpcMock).toHaveBeenCalledWith('admin_set_registration_open', { p_open: true }));
      await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
    });

    it('changes nothing when the admin cancels', async () => {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      renderScreen();
      await screen.findByText('1 aanmelding');

      fireEvent.click(screen.getByRole('button', { name: /Open voor iedereen/ }));

      expect(rpcMock).not.toHaveBeenCalledWith('admin_set_registration_open', expect.anything());
    });

    it('cannot send the open-beta mail while registration is closed', async () => {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      rpcMock.mockResolvedValue({ data: 3, error: null });
      renderScreen();
      await screen.findByText('Zet eerst de registratie open.');

      expect(screen.getByRole('button', { name: 'Mail versturen' })).toBeDisabled();
    });

    it('sends the mail in batches until nobody is left', async () => {
      registration.open = true;
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      rpcMock.mockResolvedValue({ data: 70, error: null });
      invokeMock
        .mockResolvedValueOnce({ data: { sent: 50, remaining: 20, stopped: null }, error: null })
        .mockResolvedValueOnce({ data: { sent: 20, remaining: 0, stopped: null }, error: null });
      renderScreen();
      await screen.findByText('70 adressen krijgen deze mail.');

      fireEvent.click(screen.getByRole('button', { name: 'Mail versturen' }));
      await screen.findByRole('alertdialog');
      fireEvent.click(screen.getByRole('button', { name: 'Versturen' }));

      await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('70 mails verstuurd.'));
      expect(invokeMock).toHaveBeenCalledTimes(2);
      expect(invokeMock).toHaveBeenCalledWith('beta-open-announcement', { body: { limit: 50 } });
    });

    it('stops and says how many went out when Brevo refuses', async () => {
      registration.open = true;
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      rpcMock.mockResolvedValue({ data: 70, error: null });
      invokeMock.mockResolvedValueOnce({ data: { sent: 12, remaining: 58, stopped: 'brevo' }, error: null });
      renderScreen();
      await screen.findByText('70 adressen krijgen deze mail.');

      fireEvent.click(screen.getByRole('button', { name: 'Mail versturen' }));
      await screen.findByRole('alertdialog');
      fireEvent.click(screen.getByRole('button', { name: 'Versturen' }));

      await waitFor(() => expect(toastError).toHaveBeenCalledWith(expect.stringContaining('na 12 mails')));
      expect(invokeMock).toHaveBeenCalledTimes(1);
    });

    it('sends a test mail to one address only', async () => {
      fromMock.mockReturnValue(fakeSupabaseChain({ data: [SIGNUP_1], error: null }));
      invokeMock.mockResolvedValueOnce({ data: { sent: 1, test: true }, error: null });
      renderScreen();
      await screen.findByText('1 aanmelding');

      fireEvent.change(screen.getByLabelText('Adres voor de testmail'), { target: { value: ' Ik@Example.TEST ' } });
      fireEvent.click(screen.getByRole('button', { name: 'Stuur testmail' }));

      await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Testmail verstuurd naar ik@example.test.'));
      expect(invokeMock).toHaveBeenCalledTimes(1);
      expect(invokeMock).toHaveBeenCalledWith('beta-open-announcement', { body: { testEmail: 'ik@example.test' } });
    });
  });
});
