import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Mail, Loader2, UserPlus, Trash2, Lock, Globe, Send } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { campaignOf } from '@/lib/signupSource';
import { cn } from '@/lib/utils';
import { mapDbError } from '@/lib/errorMessages';
import { REGISTRATION_SETTINGS_KEY, useRegistrationOpen } from '@/hooks/useRegistrationOpen';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

interface BetaSignup {
  id: string;
  email: string;
  full_name: string | null;
  child_grade: string | null;
  source: string | null;
  created_at: string;
  access_granted_at: string | null;
}

async function fetchBetaSignups(): Promise<BetaSignup[]> {
  const { data, error } = await supabase
    .from('beta_signups')
    .select('id, email, full_name, child_grade, source, created_at, access_granted_at')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return data || [];
}

// Zolang de registratie dicht is, mag alleen wie een admin toegang gaf een
// account maken; op de wachtlijst staan is niet genoeg
// (20261210160000_security_low_priority.sql). Een nieuw adres komt op de
// lijst met bron "admin · toegang" (campagne "admin").
export const ADMIN_GRANT_SOURCE = 'admin · toegang';

class AlreadyGrantedError extends Error {}

async function grantBetaAccess(email: string): Promise<void> {
  const { data, error } = await supabase.rpc('admin_grant_beta_access', { p_email: email.trim().toLowerCase() });
  if (error) throw error;
  if (data === 'already') throw new AlreadyGrantedError();
}

// Van de lijst halen: dit adres kan tijdens de beta geen nieuw account meer
// maken; een bestaand account blijft werken. RLS weigert stil, dus tellen we
// de verwijderde rij.
async function removeBetaSignup(id: string): Promise<void> {
  const { data, error } = await supabase.from('beta_signups').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Not deleted');
}

/**
 * Open beta (registration_settings.open). Open: anyone can create an account
 * and the website shows "Gratis starten". Closed: only the waiting list.
 */
function RegistrationSwitch() {
  const queryClient = useQueryClient();
  const { open, isLoading } = useRegistrationOpen();

  const setOpen = useMutation({
    mutationFn: async (next: boolean) => {
      const { error } = await supabase.rpc('admin_set_registration_open', { p_open: next });
      if (error) throw error;
    },
    onSuccess: (_data, next) => {
      queryClient.invalidateQueries({ queryKey: REGISTRATION_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: ['admin-beta-open-mail-pending'] });
      toast.success(next ? 'Registratie staat open: iedereen kan een account maken.' : 'Registratie is dicht: enkel de wachtlijst kan een account maken.');
    },
    onError: (e) => toast.error(mapDbError(e)),
  });

  const busy = isLoading || setOpen.isPending;
  return (
    <div className="bg-white rounded-2xl border-2 border-slate-100 p-4 space-y-3" aria-label="Registratie">
      <div>
        <h3 className="font-black text-slate-900">Registratie</h3>
        <p className="text-slate-500 text-sm">
          {open
            ? 'Iedereen kan een account maken. De website toont "Gratis starten" in plaats van het wachtlijstformulier.'
            : 'Enkel wie op de wachtlijst staat, kan een account maken. De website toont het wachtlijstformulier.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            if (open && !window.confirm('Registratie sluiten? Nieuwe ouders komen dan weer op de wachtlijst. Bestaande accounts blijven werken.')) return;
            setOpen.mutate(false);
          }}
          disabled={busy || !open}
          aria-pressed={!open}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border transition-colors',
            !open ? 'bg-slate-700 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
          )}
        >
          <Lock className="w-4 h-4" />
          Enkel wachtlijst
        </button>
        <button
          onClick={() => {
            if (!open && !window.confirm('Registratie openzetten? Iedereen kan dan een account maken, zonder dat jij toegang geeft.')) return;
            setOpen.mutate(true);
          }}
          disabled={busy || open}
          aria-pressed={open}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border transition-colors',
            open ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
          )}
        >
          <Globe className="w-4 h-4" />
          Open voor iedereen
        </button>
      </div>
    </div>
  );
}

const OPEN_MAIL_BATCH = 50;

interface OpenMailResult {
  sent: number;
  remaining: number;
}

/** Sends the open-beta mail in batches until nobody is left, or a batch fails. */
async function sendOpenBetaMail(onProgress: (sent: number) => void): Promise<OpenMailResult> {
  let sent = 0;
  for (;;) {
    const { data, error } = await supabase.functions.invoke('beta-open-announcement', {
      body: { limit: OPEN_MAIL_BATCH },
    });
    if (error) throw Object.assign(new Error('Mail failed'), { sent });
    const batchSent = typeof data?.sent === 'number' ? data.sent : 0;
    sent += batchSent;
    onProgress(sent);
    // The function answers 200 with `stopped` when Brevo refused a mail (e.g.
    // the daily limit): what was sent before that counts, the rest stays.
    if (data?.stopped) throw Object.assign(new Error('Mail stopped'), { sent });
    const remaining = typeof data?.remaining === 'number' ? data.remaining : 0;
    if (remaining === 0 || batchSent === 0) return { sent, remaining };
  }
}

/**
 * One mail "De beta is open" to everyone on the waiting list who has no
 * account yet. Each address gets it at most once (beta_signups.open_mail_sent_at).
 */
function OpenBetaMail() {
  const queryClient = useQueryClient();
  const { open } = useRegistrationOpen();
  const { data: pending, isLoading } = useQuery({
    queryKey: ['admin-beta-open-mail-pending'],
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase.rpc('admin_beta_open_mail_pending');
      if (error) throw error;
      return data ?? 0;
    },
  });
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState(0);
  const [testEmail, setTestEmail] = useState('');

  // One mail to one address, "[Test]" in the subject; records nothing.
  const sendTest = useMutation({
    mutationFn: async (address: string) => {
      const { error } = await supabase.functions.invoke('beta-open-announcement', {
        body: { testEmail: address.trim().toLowerCase() },
      });
      if (error) throw error;
    },
    onSuccess: (_data, address) => {
      toast.success(`Testmail verstuurd naar ${address.trim().toLowerCase()}.`);
    },
    onError: () => toast.error('De testmail kon niet verstuurd worden.'),
  });
  const testEmailValid = EMAIL_PATTERN.test(testEmail.trim());

  const send = useMutation({
    mutationFn: () => {
      setProgress(0);
      return sendOpenBetaMail(setProgress);
    },
    onSuccess: ({ sent, remaining }) => {
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ['admin-beta-open-mail-pending'] });
      toast.success(
        remaining > 0
          ? `${sent} mails verstuurd. Nog ${remaining} te gaan: probeer later opnieuw.`
          : `${sent} ${sent === 1 ? 'mail' : 'mails'} verstuurd.`
      );
    },
    onError: (e: Error & { sent?: number }) => {
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ['admin-beta-open-mail-pending'] });
      toast.error(
        `Versturen is gestopt na ${e.sent ?? 0} mails. Probeer later opnieuw; wie al een mail kreeg, krijgt geen tweede.`
      );
    },
  });

  const count = pending ?? 0;
  return (
    <div className="bg-white rounded-2xl border-2 border-slate-100 p-4 space-y-3" aria-label="Mail: de beta is open">
      <div>
        <h3 className="font-black text-slate-900">Mail: de beta is open</h3>
        <p className="text-slate-500 text-sm">
          Eén mail aan iedereen op de wachtlijst die nog geen account heeft, met een link om een account te maken.
          Elk adres krijgt hem hoogstens één keer.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          onClick={() => setConfirming(true)}
          disabled={!open || isLoading || count === 0 || send.isPending}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
        >
          {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {send.isPending ? `Versturen... (${progress})` : 'Mail versturen'}
        </button>
        <p className="text-sm text-slate-600">
          {isLoading
            ? 'Tellen...'
            : !open
              ? 'Zet eerst de registratie open.'
              : count === 0
                ? 'Iedereen op de lijst kreeg de mail al of heeft een account.'
                : `${count} ${count === 1 ? 'adres krijgt' : 'adressen krijgen'} deze mail.`}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (testEmailValid && !sendTest.isPending) sendTest.mutate(testEmail);
        }}
        className="flex flex-col sm:flex-row gap-2 pt-1"
        aria-label="Testmail"
      >
        <input
          type="email"
          value={testEmail}
          onChange={e => setTestEmail(e.target.value)}
          placeholder="Testmail naar…"
          aria-label="Adres voor de testmail"
          className="flex-1 px-4 py-2 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-400"
        />
        <button
          type="submit"
          disabled={!testEmailValid || sendTest.isPending}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 border-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50 rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
        >
          {sendTest.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
          Stuur testmail
        </button>
      </form>
      <p className="text-xs text-slate-500 -mt-1">
        De testmail gaat enkel naar dat adres, met "[Test]" in het onderwerp. Er wordt niets bijgehouden.
      </p>

      <AlertDialog open={confirming} onOpenChange={(o) => { if (!o && !send.isPending) setConfirming(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mail naar de wachtlijst sturen?</AlertDialogTitle>
            <AlertDialogDescription>
              {count} {count === 1 ? 'adres krijgt' : 'adressen krijgen'} de mail "De beta van Leapio is open". Je kan dit niet terugdraaien.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={send.isPending}>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              disabled={send.isPending}
              onClick={(e) => {
                e.preventDefault();
                send.mutate();
              }}
            >
              {send.isPending ? (
                <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Versturen... ({progress})</>
              ) : (
                <><Send className="w-4 h-4 mr-1.5" /> Versturen</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toCSV(rows: BetaSignup[]): string {
  const header = ['email', 'full_name', 'child_grade', 'source', 'created_at', 'access_granted_at'];
  const escape = (v: string | null) => {
    if (v == null) return '';
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const lines = rows.map(r =>
    [r.email, r.full_name, r.child_grade, r.source, r.created_at, r.access_granted_at].map(escape).join(',')
  );
  return [header.join(','), ...lines].join('\n');
}

export function AdminBetaSignups() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-beta-signups'],
    queryFn: fetchBetaSignups,
  });
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const grant = useMutation({
    mutationFn: grantBetaAccess,
    onSuccess: () => {
      toast.success('Toegang gegeven. Dit adres kan nu een account maken.');
      setEmail('');
      queryClient.invalidateQueries({ queryKey: ['admin-beta-signups'] });
    },
    onError: (e: Error) => {
      if (e instanceof AlreadyGrantedError) {
        toast.info('Dit adres had al toegang en kan een account maken.');
        return;
      }
      toast.error('Toegang geven is mislukt. Probeer het opnieuw.');
    },
  });
  const [toRemove, setToRemove] = useState<BetaSignup | null>(null);
  const remove = useMutation({
    mutationFn: removeBetaSignup,
    onSuccess: () => {
      toast.success('Van de wachtlijst gehaald.');
      setToRemove(null);
      queryClient.invalidateQueries({ queryKey: ['admin-beta-signups'] });
    },
    onError: () => {
      toast.error('Verwijderen is mislukt. Probeer het opnieuw.');
    },
  });
  const emailValid = EMAIL_PATTERN.test(email.trim());

  const handleGrant = (e: FormEvent) => {
    e.preventDefault();
    if (!emailValid || grant.isPending) return;
    grant.mutate(email);
  };

  const handleExport = () => {
    if (!data) return;
    const csv = toCSV(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beta-signups-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  }

  if (error) {
    return <div className="text-red-600 font-semibold">Fout bij laden van beta-aanmeldingen.</div>;
  }

  const rows = data || [];
  const perCampaign = Object.entries(
    rows.reduce<Record<string, number>>((acc, r) => {
      const campaign = campaignOf(r.source);
      acc[campaign] = (acc[campaign] ?? 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Beta-aanmeldingen</h2>
          <p className="text-slate-500 text-sm mt-1">{rows.length} {rows.length === 1 ? 'aanmelding' : 'aanmeldingen'}</p>
        </div>
        <button
          onClick={handleExport}
          disabled={rows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <RegistrationSwitch />
      <OpenBetaMail />

      <form
        onSubmit={handleGrant}
        className="bg-white rounded-2xl border-2 border-slate-100 p-4 space-y-3"
        aria-label="Toegang geven"
      >
        <div>
          <h3 className="font-black text-slate-900">Toegang geven</h3>
          <p className="text-slate-500 text-sm">
            Zolang de registratie dicht is, kan enkel wie jij toegang gaf een account maken. Op de wachtlijst staan is niet genoeg.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="naam@voorbeeld.be"
            aria-label="E-mailadres"
            className="flex-1 px-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={!emailValid || grant.isPending}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
          >
            {grant.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Toegang geven
          </button>
        </div>
      </form>

      {perCampaign.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Aanmeldingen per bron">
          {perCampaign.map(([campaign, count]) => (
            <span
              key={campaign}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border-2 border-slate-100 rounded-xl text-sm"
            >
              <span className="font-bold text-slate-700">{campaign}</span>
              <span className="font-black text-indigo-600">{count}</span>
            </span>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border-2 border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-bold text-slate-700">E-mail</th>
                <th className="text-left px-4 py-3 font-bold text-slate-700">Naam</th>
                <th className="text-left px-4 py-3 font-bold text-slate-700">Leerjaar</th>
                <th className="text-left px-4 py-3 font-bold text-slate-700">Bron</th>
                <th className="text-left px-4 py-3 font-bold text-slate-700">Datum</th>
                <th className="text-left px-4 py-3 font-bold text-slate-700">Toegang</th>
                <th className="px-4 py-3"><span className="sr-only">Acties</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    Nog geen aanmeldingen.
                  </td>
                </tr>
              ) : rows.map(r => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1.5 hover:text-indigo-600">
                      <Mail className="w-3.5 h-3.5" />
                      {r.email}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{r.full_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{r.child_grade || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{r.source || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(r.created_at).toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="px-4 py-3">
                    {r.access_granted_at ? (
                      <span className="text-emerald-700 font-bold">Ja</span>
                    ) : (
                      <button
                        onClick={() => grant.mutate(r.email)}
                        disabled={grant.isPending}
                        aria-label={`${r.email} toegang geven`}
                        className="text-indigo-600 hover:text-indigo-800 font-bold disabled:opacity-50"
                      >
                        Geef toegang
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setToRemove(r)}
                      aria-label={`${r.email} verwijderen`}
                      title="Van de wachtlijst halen"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Verwijder
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AlertDialog open={!!toRemove} onOpenChange={(open) => { if (!open && !remove.isPending) setToRemove(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Van de wachtlijst halen?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <span className="font-bold text-slate-900">{toRemove?.email}</span> wordt van de wachtlijst verwijderd.
                  Dit kan je niet ongedaan maken.
                </p>
                <p>
                  Dit adres kan tijdens de beta geen nieuw account meer maken. Heeft het al een account, dan blijft dat gewoon werken.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (toRemove) remove.mutate(toRemove.id);
              }}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
            >
              {remove.isPending ? (
                <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Verwijderen...</>
              ) : (
                <><Trash2 className="w-4 h-4 mr-1.5" /> Verwijderen</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
