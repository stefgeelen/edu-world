-- Security hardening (security check of 10 Dec 2026).
--
-- 1. Parent PIN: only the server functions can write parent_pins. Changing an
--    existing PIN needs the current PIN, or a password/Google login of at most
--    10 minutes ago ("Code vergeten?": log in again, then pick a new code).
--    Before this, the logged-in session alone could set a new PIN (via
--    /auth/setup-pin?change=1 or straight on the table), so a child at the
--    device could get past the lock.
-- 2. Parent PIN: wrong tries are counted on the server. After 5 wrong tries
--    the PIN is locked for 1 minute, then 2, 4 … at most 60 minutes per extra
--    wrong try. A correct PIN resets the count. The lock in ParentPinGate was
--    only in the browser.
-- 3. beta_signups: the public form may only fill email, full_name,
--    child_grade, source and user_agent, with length limits; created_at and the
--    mail timestamps are the server's. (The confirmation mail itself is in the
--    edge function beta-signup-confirmation.)
-- 4. api_usage + claim_api_call: a daily cap per account on the paid edge
--    functions (recognize-digit, synthesize-speech). Admins have no cap.

-- ---------------------------------------------------------------------------
-- 1 + 2. Parent PIN
-- ---------------------------------------------------------------------------

ALTER TABLE public.parent_pins
  ADD COLUMN IF NOT EXISTS failed_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until timestamptz;

DROP POLICY IF EXISTS "Users can insert own pin row" ON public.parent_pins;
DROP POLICY IF EXISTS "Users can update own pin row" ON public.parent_pins;
DROP POLICY IF EXISTS "Users can view own pin row" ON public.parent_pins;
-- RLS stays on with no policies: only the SECURITY DEFINER functions below
-- (and the service role) touch this table.
REVOKE ALL ON TABLE public.parent_pins FROM anon, authenticated;

-- Checks p_pin against the caller's PIN and keeps the count of wrong tries.
-- 'ok' | 'wrong' | 'locked' | 'none'. Never raises after writing, so the
-- count is never rolled back.
CREATE OR REPLACE FUNCTION public._parent_pin_check(p_pin text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_row parent_pins%ROWTYPE;
  v_failed integer;
BEGIN
  SELECT * INTO v_row FROM parent_pins WHERE user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RETURN 'none'; END IF;

  IF v_row.locked_until IS NOT NULL AND v_row.locked_until > now() THEN
    RETURN 'locked';
  END IF;

  IF p_pin ~ '^[0-9]{4}$' AND v_row.pin_hash = extensions.crypt(p_pin, v_row.pin_hash) THEN
    UPDATE parent_pins SET failed_attempts = 0, locked_until = NULL WHERE user_id = v_row.user_id;
    RETURN 'ok';
  END IF;

  v_failed := v_row.failed_attempts + 1;
  UPDATE parent_pins
     SET failed_attempts = v_failed,
         locked_until = CASE
           WHEN v_failed >= 5
             THEN now() + LEAST(interval '1 minute' * power(2, v_failed - 5), interval '60 minutes')
           ELSE NULL
         END
   WHERE user_id = v_row.user_id;
  RETURN 'wrong';
END;
$$;

REVOKE ALL ON FUNCTION public._parent_pin_check(text) FROM PUBLIC, anon, authenticated;

-- True when the caller logged in with a password or Google at most 10 minutes
-- ago. The amr claim keeps the time of the real login across token refreshes.
CREATE OR REPLACE FUNCTION public._parent_recent_login()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT COALESCE(
    (SELECT max((e->>'timestamp')::bigint)
       FROM jsonb_array_elements(COALESCE(auth.jwt()->'amr', '[]'::jsonb)) e
      WHERE e->>'timestamp' ~ '^[0-9]+$')
      >= extract(epoch FROM now()) - 600,
    false
  );
$$;

REVOKE ALL ON FUNCTION public._parent_recent_login() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_parent_pin(p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_result text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  v_result := public._parent_pin_check(p_pin);
  IF v_result = 'locked' THEN
    RAISE EXCEPTION 'PIN locked' USING ERRCODE = 'P0001';
  END IF;
  RETURN v_result = 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.verify_parent_pin(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_parent_pin(text) TO authenticated;

-- May the caller pick a new PIN without typing the current one? (No PIN yet,
-- or a fresh login.) The PIN screen uses this to skip the "huidige code" step.
CREATE OR REPLACE FUNCTION public.parent_pin_reset_allowed()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL
     AND (NOT EXISTS (SELECT 1 FROM parent_pins WHERE user_id = auth.uid())
          OR public._parent_recent_login());
$$;

REVOKE ALL ON FUNCTION public.parent_pin_reset_allowed() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_pin_reset_allowed() TO authenticated;

-- The old one-argument version let any logged-in session overwrite the PIN.
DROP FUNCTION IF EXISTS public.set_parent_pin(text);

-- 'ok', or 'wrong_pin' when the current PIN is needed and wrong (returned, not
-- raised, so the wrong try stays counted). Raises when locked or invalid.
CREATE OR REPLACE FUNCTION public.set_parent_pin(p_pin text, p_current_pin text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_check text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Niet ingelogd' USING ERRCODE = '28000';
  END IF;
  IF p_pin IS NULL OR p_pin !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'PIN moet exact 4 cijfers zijn' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (SELECT 1 FROM parent_pins WHERE user_id = v_uid)
     AND NOT public._parent_recent_login() THEN
    v_check := public._parent_pin_check(COALESCE(p_current_pin, ''));
    IF v_check = 'locked' THEN
      RAISE EXCEPTION 'PIN locked' USING ERRCODE = 'P0001';
    END IF;
    IF v_check <> 'ok' THEN
      RETURN 'wrong_pin';
    END IF;
  END IF;

  INSERT INTO parent_pins (user_id, pin_hash)
  VALUES (v_uid, extensions.crypt(p_pin, extensions.gen_salt('bf', 10)))
  ON CONFLICT (user_id) DO UPDATE SET
    pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 10)),
    failed_attempts = 0,
    locked_until = NULL,
    updated_at = now();
  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.set_parent_pin(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_parent_pin(text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.has_parent_pin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_parent_pin() TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. beta_signups: what the public form may write
-- ---------------------------------------------------------------------------

-- NOT VALID: old rows are left alone, every new or changed row is checked.
ALTER TABLE public.beta_signups
  ADD CONSTRAINT beta_signups_email_len CHECK (length(email) BETWEEN 3 AND 255) NOT VALID,
  ADD CONSTRAINT beta_signups_full_name_len CHECK (full_name IS NULL OR length(full_name) <= 100) NOT VALID,
  ADD CONSTRAINT beta_signups_child_grade_len CHECK (child_grade IS NULL OR length(child_grade) <= 40) NOT VALID,
  ADD CONSTRAINT beta_signups_source_len CHECK (source IS NULL OR length(source) <= 200) NOT VALID,
  ADD CONSTRAINT beta_signups_user_agent_len CHECK (user_agent IS NULL OR length(user_agent) <= 500) NOT VALID;

-- Only these columns; id, created_at, confirmation_sent_at and
-- open_mail_sent_at keep their defaults (NULL / now()).
REVOKE INSERT ON TABLE public.beta_signups FROM anon, authenticated;
GRANT INSERT (email, full_name, child_grade, source, user_agent)
  ON TABLE public.beta_signups TO anon, authenticated;
REVOKE UPDATE ON TABLE public.beta_signups FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Daily cap on the paid edge functions
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.api_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  fn text NOT NULL,
  day date NOT NULL,
  calls integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, fn, day)
);

ALTER TABLE public.api_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.api_usage FROM anon, authenticated;

-- Counts one call of p_fn for the caller today (Brussels) and says whether it
-- is still within the cap. The caps live here, so a caller cannot pick its own.
CREATE OR REPLACE FUNCTION public.claim_api_call(p_fn text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_limit integer;
  v_calls integer;
BEGIN
  IF v_uid IS NULL THEN RETURN false; END IF;

  v_limit := CASE p_fn
    WHEN 'synthesize-speech' THEN 600
    WHEN 'recognize-digit' THEN 400
  END;
  IF v_limit IS NULL THEN RETURN false; END IF;

  IF public.has_role(v_uid, 'admin') THEN RETURN true; END IF;

  INSERT INTO api_usage (user_id, fn, day, calls)
  VALUES (v_uid, p_fn, (now() AT TIME ZONE 'Europe/Brussels')::date, 1)
  ON CONFLICT (user_id, fn, day) DO UPDATE SET calls = api_usage.calls + 1
  RETURNING calls INTO v_calls;

  RETURN v_calls <= v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_api_call(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_api_call(text) TO authenticated;
