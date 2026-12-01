import React, { useState } from 'react';
import { Shield, ShieldAlert, Mail, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { mapAuthError } from '@/lib/errorMessages';
import { supabase } from '@/integrations/supabase/client';
import { GoogleIcon } from '@/components/GoogleIcon';
import { unlockAdmin } from '@/lib/adminUnlock';
import { APP_PATHS, rememberAdminReturn } from '@/routes/paths';

/*
 * The admin panel's own door. The app links nowhere to /admin: the admin types
 * the URL, and AdminRoute shows one of these instead of the panel —
 * AdminLogin when nobody is logged in, AdminNoAccess when the account is not
 * an admin. The login window shows on every visit, also when someone is
 * already logged in (`adminUnlock`). Light slate/indigo, like the rest of the
 * admin. Logging in only: no registration, no PIN. The real protection stays
 * server-side (user_roles and the admin RPCs).
 */

function AdminCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] w-full bg-slate-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        {children}
      </div>
    </div>
  );
}

const FIELD = 'flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 h-12 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition';
const INPUT = 'flex-1 min-w-0 bg-transparent text-slate-900 font-semibold placeholder:text-slate-400 placeholder:font-medium outline-none text-sm';

export function AdminLogin() {
  const { user, signInWithOAuth } = useAuth();
  // Already logged in (e.g. in the app): same account filled in, password asked again.
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    // Straight to Supabase (not useAuth().signIn): the unlock needs the user id
    // of this login, before AuthContext has caught up.
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError || !data.user) {
      setError(mapAuthError(signInError ?? new Error('Inloggen mislukt.')));
      setLoading(false);
      return;
    }
    // AdminRoute now shows the panel (or AdminNoAccess) once AuthContext has
    // this user; this screen goes away by itself.
    unlockAdmin(data.user.id);
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    rememberAdminReturn();
    const { error: oauthError } = await signInWithOAuth('google');
    if (oauthError) setError(mapAuthError(oauthError));
    setLoading(false);
  };

  return (
    <AdminCard>
      <div className="flex items-center gap-2 mb-1">
        <Shield className="w-6 h-6 text-indigo-600" />
        <h1 className="text-xl font-black text-slate-900">Leapio Admin</h1>
      </div>
      <p className="text-sm text-slate-500 mb-6">
        {user ? 'Log opnieuw in om het admin paneel te openen.' : 'Log in met een account met admin rechten.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <label className={FIELD}>
          <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input
            type="email"
            autoComplete="username"
            placeholder="E-mailadres"
            aria-label="E-mailadres"
            className={INPUT}
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </label>
        <label className={FIELD}>
          <Lock className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Wachtwoord"
            aria-label="Wachtwoord"
            className={INPUT}
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoFocus={!!user}
            required
          />
        </label>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Inloggen'}
        </button>
      </form>

      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-slate-200" />
        <span className="text-xs font-semibold text-slate-400">of</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="w-full h-12 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-sm text-slate-700 flex items-center justify-center gap-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <GoogleIcon />
        Doorgaan met Google
      </button>
    </AdminCard>
  );
}

export function AdminNoAccess() {
  const { user, signOut } = useAuth();

  return (
    <AdminCard>
      <div role="alert">
        <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6 text-red-600" />
        </div>
        <h1 className="text-xl font-black text-slate-900 mb-2">Geen toegang</h1>
        <p className="text-sm text-slate-600 mb-6">
          {user?.email ? (
            <>Het account <span className="font-bold text-slate-900">{user.email}</span> heeft geen admin rechten.</>
          ) : (
            'Dit account heeft geen admin rechten.'
          )}
        </p>
      </div>
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => { void signOut(); }}
          className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors"
        >
          Uitloggen en ander account gebruiken
        </button>
        <a
          href={APP_PATHS.start}
          className="w-full h-12 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-sm text-slate-700 flex items-center justify-center transition-colors"
        >
          Naar Leapio
        </a>
      </div>
    </AdminCard>
  );
}
