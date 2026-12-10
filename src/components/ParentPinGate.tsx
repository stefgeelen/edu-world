import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { useHasParentPin, useVerifyParentPin, parentPinSession, isPinLockedError, pinReset } from '@/hooks/useParentPin';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { toast } from 'sonner';
import { APP_PATHS, LOGIN_PATH } from '@/routes/paths';

// Mirrors the server (verify_parent_pin), which really enforces it: 5 wrong
// tries, then a lock of at least a minute.
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;

interface ParentPinGateProps {
  children: React.ReactNode;
}

/**
 * Gate that blocks access to parent portal until a 4-digit PIN is verified.
 * - If the parent has no PIN yet → redirects to /auth/setup-pin.
 * - If unlocked in this session → renders children.
 * - Otherwise shows the PIN entry screen.
 */
export function ParentPinGate({ children }: ParentPinGateProps) {
  const navigate = useNavigate();
  const { data: hasPin, isLoading } = useHasParentPin();
  const verify = useVerifyParentPin();
  const { signOut } = useAuth();

  const [unlocked, setUnlocked] = useState<boolean>(parentPinSession.isUnlocked());
  const [pin, setPin] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  // Tick for lockout countdown + auto-clear when expired
  useEffect(() => {
    if (!lockedUntil) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= lockedUntil) {
        setLockedUntil(null);
        setAttempts(0);
      }
    }, 500);
    return () => clearInterval(t);
  }, [lockedUntil]);

  // Auto-redirect to setup if no pin exists
  useEffect(() => {
    if (!isLoading && hasPin === false) {
      navigate('/auth/setup-pin?redirect=/app/parent', { replace: true });
    }
  }, [hasPin, isLoading, navigate]);

  // Auto-submit when 4 digits entered
  useEffect(() => {
    if (pin.length !== 4 || verify.isPending || lockedUntil) return;
    handleVerify(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const handleVerify = async (value: string) => {
    try {
      const ok = await verify.mutateAsync(value);
      if (ok) {
        setUnlocked(true);
        toast.success('Welkom in het ouderportaal');
      } else {
        const next = attempts + 1;
        setAttempts(next);
        setPin('');
        if (next >= MAX_ATTEMPTS) {
          setLockedUntil(Date.now() + LOCK_MS);
          toast.error(`Te veel pogingen. Wacht ${Math.ceil(LOCK_MS / 1000)} seconden.`);
        }
        // Geen toast bij gewone foutpoging — inline banner toont dit al.
      }
    } catch (e: unknown) {
      setPin('');
      if (isPinLockedError(e)) {
        setAttempts(MAX_ATTEMPTS);
        setLockedUntil(Date.now() + LOCK_MS);
        toast.error('Te veel verkeerde pogingen. Probeer het over een paar minuten opnieuw.');
        return;
      }
      toast.error((e as Error | null)?.message ?? 'Kon PIN niet controleren');
    }
  };

  // "Code vergeten?": log in again with the password (or Google); a fresh
  // login may set a new code without the old one.
  const forgotPin = async () => {
    pinReset.request();
    await signOut();
    toast.info('Log opnieuw in. Daarna kies je een nieuwe toegangscode.', { duration: 8000 });
    navigate(LOGIN_PATH, { replace: true });
  };

  if (isLoading) return <LoadingSpinner />;
  if (unlocked) return <>{children}</>;
  if (hasPin === false) return <LoadingSpinner />; // redirecting

  const isLocked = lockedUntil !== null && now < lockedUntil;
  const secondsLeft = isLocked ? Math.ceil((lockedUntil! - now) / 1000) : 0;

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 flex flex-col items-center justify-center px-6 py-10 relative">
      <button
        onClick={() => navigate(APP_PATHS.home)}
        className="absolute top-[max(1.5rem,calc(env(safe-area-inset-top)+0.5rem))] left-6 flex items-center gap-2 text-slate-500 hover:text-slate-700 font-bold text-sm transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Terug
      </button>

      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', bounce: 0.5 }}
        className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl shadow-xl shadow-blue-500/30 flex items-center justify-center mb-6"
      >
        <Lock className="w-10 h-10 text-white" strokeWidth={2.5} />
      </motion.div>

      <motion.h1
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-2xl md:text-3xl font-black text-slate-900 mb-2 text-center"
      >
        Ouderportaal vergrendeld
      </motion.h1>
      <motion.p
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="text-slate-500 font-medium mb-8 text-center max-w-sm"
      >
        Voer je 4-cijferige toegangscode in om verder te gaan.
      </motion.p>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-3xl border-2 border-slate-200 p-6 md:p-8 shadow-lg w-full max-w-sm flex flex-col items-center gap-5"
      >
        <motion.div
          key={attempts}
          animate={attempts > 0 && !isLocked ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : {}}
          transition={{ duration: 0.4 }}
        >
          <InputOTP
            maxLength={4}
            value={pin}
            onChange={(v) => setPin(v.replace(/\D/g, ''))}
            disabled={isLocked || verify.isPending}
            autoFocus
            inputMode="numeric"
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} className={`w-14 h-16 text-2xl font-black ${attempts > 0 && !isLocked ? 'border-red-300' : ''}`} />
              <InputOTPSlot index={1} className={`w-14 h-16 text-2xl font-black ${attempts > 0 && !isLocked ? 'border-red-300' : ''}`} />
              <InputOTPSlot index={2} className={`w-14 h-16 text-2xl font-black ${attempts > 0 && !isLocked ? 'border-red-300' : ''}`} />
              <InputOTPSlot index={3} className={`w-14 h-16 text-2xl font-black ${attempts > 0 && !isLocked ? 'border-red-300' : ''}`} />
            </InputOTPGroup>
          </InputOTP>
        </motion.div>

        {verify.isPending && (
          <p className="text-xs font-bold text-slate-500">Controleren…</p>
        )}

        {attempts > 0 && !isLocked && !verify.isPending && (
          <div className="w-full bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center">
            <p className="text-xs font-bold text-red-700">
              Verkeerde code ({attempts}/{MAX_ATTEMPTS})
            </p>
          </div>
        )}

        {isLocked && (
          <div className="w-full bg-red-50 border-2 border-red-300 rounded-xl px-3 py-3 text-center">
            <p className="text-sm font-black text-red-700">
              Geblokkeerd
            </p>
            <p className="text-xs font-bold text-red-600 mt-0.5">
              Probeer opnieuw over {secondsLeft}s
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
          <ShieldCheck className="w-3.5 h-3.5" />
          Versleuteld opgeslagen
        </div>

        <button
          type="button"
          onClick={forgotPin}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
        >
          Code vergeten?
        </button>
      </motion.div>
    </div>
  );
}
