import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, ArrowRight, Lock } from 'lucide-react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import {
  useSetParentPin,
  useHasParentPin,
  useParentPinResetAllowed,
  useVerifyParentPin,
  WrongCurrentPinError,
  isPinLockedError,
  pinReset,
} from '@/hooks/useParentPin';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { NightSkyScreen, VitrineCard } from '@/components/auth/NightSky';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { mapDbError } from '@/lib/errorMessages';
import { LOGIN_PATH, safeInternalPath } from '@/routes/paths';

type Step = 'choose' | 'confirm';

/**
 * Mandatory setup screen shown right after registration (or any time a parent
 * lacks a PIN). Forces a 4-digit numeric code, then a confirmation entry.
 *
 * With ?change=1 it changes an existing PIN: first the current code, unless the
 * parent just logged in again ("Code vergeten?"). The server enforces the same
 * rule (set_parent_pin), so opening this URL alone gets no one past the lock.
 */
export function SetupParentPin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTo = safeInternalPath(params.get('redirect'), '/app/add-child');
  const isChange = params.get('change') === '1';

  const { user, loading: authLoading, signOut } = useAuth();
  const { data: hasPin, isLoading } = useHasParentPin();
  const resetAllowed = useParentPinResetAllowed(isChange);
  const setPin = useSetParentPin();
  const verify = useVerifyParentPin();

  // The current code, once checked; null while it is still needed.
  const [currentPin, setCurrentPin] = useState<string | null>(null);
  const [current, setCurrent] = useState('');
  const askCurrent = isChange && hasPin === true && resetAllowed.data === false && currentPin === null;

  // Arrived here from "Code vergeten?": that flag has done its job.
  useEffect(() => {
    if (isChange) pinReset.clear();
  }, [isChange]);

  // This route is public (the signup flow links straight into it), so it can be
  // reached with no session at all. set_parent_pin needs auth.uid() and raises
  // otherwise, which turned this screen into a dead end: the form resets on
  // every submit and there's no way forward. Bounce back to /auth instead.
  //
  // Asks Supabase rather than trusting `user`: with autoconfirm on, signUp
  // resolves with a session and navigates here in the same tick the SIGNED_IN
  // event is still propagating through context, so `user` can read null for a
  // render. Bouncing on that would throw out a perfectly good session.
  useEffect(() => {
    if (authLoading || user) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && !data.session) navigate(LOGIN_PATH, { replace: true });
    });
    return () => { cancelled = true; };
  }, [authLoading, user, navigate]);

  // Check the current code as soon as it has 4 digits, before the new one is
  // picked. Wrong tries count on the server (verify_parent_pin).
  useEffect(() => {
    if (!askCurrent || current.length !== 4 || verify.isPending) return;
    verify.mutate(current, {
      onSuccess: (ok) => {
        if (ok) {
          setCurrentPin(current);
        } else {
          toast.error('De huidige code klopt niet.');
          setCurrent('');
        }
      },
      onError: (e) => {
        toast.error(mapDbError(e) || 'Kon de code niet controleren');
        setCurrent('');
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, askCurrent]);

  const forgotPin = async () => {
    pinReset.request();
    await signOut();
    toast.info('Log opnieuw in. Daarna kies je een nieuwe toegangscode.', { duration: 8000 });
    navigate(LOGIN_PATH, { replace: true });
  };

  const [step, setStep] = useState<Step>('choose');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');

  // If parent already has a PIN AND we're not explicitly changing it, skip setup
  useEffect(() => {
    if (!isLoading && hasPin && !isChange) {
      navigate(redirectTo, { replace: true });
    }
  }, [hasPin, isLoading, navigate, redirectTo, isChange]);

  // Helper: weak PIN detection (all same digits or simple sequence)
  const isWeakPin = (pin: string) => {
    if (/^(\d)\1{3}$/.test(pin)) return true; // 0000, 1111, ...
    const seqs = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '9876', '8765', '7654', '6543', '5432', '4321', '3210'];
    return seqs.includes(pin);
  };

  // Move to confirm step automatically when first PIN is complete
  useEffect(() => {
    if (step === 'choose' && first.length === 4) {
      if (isWeakPin(first)) {
        toast.error('Kies een sterkere code (geen 1234, 0000, ...)');
        setFirst('');
        return;
      }
      setStep('confirm');
    }
  }, [first, step]);

  // Auto-submit when confirm matches length
  useEffect(() => {
    if (step !== 'confirm' || second.length !== 4 || setPin.isPending) return;

    if (second !== first) {
      toast.error('De codes komen niet overeen. Probeer opnieuw.');
      setSecond('');
      setFirst('');
      setStep('choose');
      return;
    }

    setPin.mutate({ pin: second, currentPin: currentPin ?? undefined }, {
      onSuccess: () => {
        toast.success(isChange ? 'Toegangscode gewijzigd' : 'Toegangscode ingesteld');
        // First time: ask about notifications before going on (it skips itself when there is nothing to ask).
        navigate(isChange ? redirectTo : `/auth/meldingen?redirect=${encodeURIComponent(redirectTo)}`, { replace: true });
      },
      onError: (e: unknown) => {
        if (e instanceof WrongCurrentPinError || isPinLockedError(e)) {
          // Back to the current-code step.
          toast.error(e instanceof WrongCurrentPinError ? e.message : mapDbError(e));
          setCurrentPin(null);
          setCurrent('');
          resetAllowed.refetch();
        } else {
          toast.error(mapDbError(e) || 'Kon code niet opslaan');
        }
        setSecond('');
        setFirst('');
        setStep('choose');
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [second]);

  if (authLoading || !user || isLoading || (isChange && resetAllowed.isLoading)) {
    return <LoadingSpinner tone="dark" />;
  }

  const isConfirm = !askCurrent && step === 'confirm';
  const value = askCurrent ? current : isConfirm ? second : first;
  const onChange = (v: string) => {
    const digits = v.replace(/\D/g, '');
    if (askCurrent) setCurrent(digits);
    else if (isConfirm) setSecond(digits);
    else setFirst(digits);
  };

  const slotClass = 'w-14 h-16 text-2xl font-black text-white bg-[#0f0828]/70 border-[#3b2d71] ring-amber-400 ring-offset-[#1a103c] [&_.animate-caret-blink]:bg-amber-300';

  return (
    <NightSkyScreen className="justify-center px-6 py-10">
      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', bounce: 0.5 }}
        className="relative z-10 w-20 h-20 bg-amber-400 rounded-3xl shadow-xl shadow-amber-400/25 border-b-4 border-amber-600 flex items-center justify-center mb-6"
      >
        <Lock className="w-10 h-10 text-[#1a103c]" strokeWidth={2.5} />
      </motion.div>

      <motion.h1
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 text-2xl md:text-3xl font-black text-white mb-2 text-center"
      >
        {askCurrent
          ? 'Voer je huidige code in'
          : isConfirm ? 'Bevestig je nieuwe code' : (isChange ? 'Wijzig je toegangscode' : 'Maak je toegangscode')}
      </motion.h1>
      <motion.p
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="relative z-10 text-[#c9bdf0] font-bold mb-8 text-center max-w-sm"
      >
        {askCurrent
          ? 'Om je toegangscode te wijzigen, voer je eerst je huidige code in.'
          : isConfirm
          ? 'Voer dezelfde 4 cijfers nogmaals in.'
          : (isChange
              ? 'Kies een nieuwe 4-cijferige code voor het ouderportaal.'
              : 'Kies een 4-cijferige code om het ouderportaal te beschermen tegen je kinderen.')}
      </motion.p>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 w-full max-w-sm"
      >
        <VitrineCard className="p-6 md:p-8 flex flex-col items-center gap-5">
          {!askCurrent && (
            <div className="flex items-center gap-2 w-full">
              <div className={cn('flex-1 h-1.5 rounded-full', step === 'choose' ? 'bg-amber-400' : 'bg-emerald-400')} />
              <div className={cn('flex-1 h-1.5 rounded-full', step === 'confirm' ? 'bg-amber-400' : 'bg-[#3b2d71]')} />
            </div>
          )}

          <InputOTP
            key={askCurrent ? 'current' : step}
            maxLength={4}
            value={value}
            onChange={onChange}
            disabled={setPin.isPending || verify.isPending}
            autoFocus
            inputMode="numeric"
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} className={slotClass} />
              <InputOTPSlot index={1} className={slotClass} />
              <InputOTPSlot index={2} className={slotClass} />
              <InputOTPSlot index={3} className={slotClass} />
            </InputOTPGroup>
          </InputOTP>

          {(setPin.isPending || verify.isPending) && (
            <p className="text-xs font-bold text-[#c9bdf0]">{verify.isPending ? 'Controleren…' : 'Opslaan…'}</p>
          )}

          <div className="flex items-center gap-2 text-[11px] font-bold text-[#9d8bce] uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" />
            Versleuteld opgeslagen
          </div>

          {askCurrent && (
            <button
              type="button"
              onClick={forgotPin}
              className="text-xs font-bold text-amber-300 hover:text-amber-200 transition-colors"
            >
              Code vergeten?
            </button>
          )}

          {isConfirm && (
            <button
              type="button"
              onClick={() => { setSecond(''); setFirst(''); setStep('choose'); }}
              className="text-xs font-bold text-amber-300 hover:text-amber-200 transition-colors"
            >
              Andere code kiezen
            </button>
          )}
        </VitrineCard>
      </motion.div>

      <p className="relative z-10 text-xs font-bold text-[#9d8bce] mt-6 flex items-center gap-1.5">
        <ArrowRight className="w-3.5 h-3.5" />
        Je kunt deze code later wijzigen in het ouderportaal.
      </p>
    </NightSkyScreen>
  );
}
