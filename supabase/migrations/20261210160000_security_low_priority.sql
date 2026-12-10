-- Beveiliging, de kleinere punten uit de audit van 10 dec 2026.
--
-- 1. Gesloten beta: op de wachtlijst staan is niet meer genoeg om een account
--    te maken. Alleen een adres waaraan een admin toegang gaf
--    (beta_signups.access_granted_at, alleen te zetten via
--    admin_grant_beta_access) mag registreren zolang de registratie dicht is.
-- 2. Ouders schrijven niet meer rechtstreeks in exercise_attempts en
--    child_badges (dat doet alleen complete_exercise), kunnen de school van een
--    kind (children.organization_id) niet zelf kiezen en de voortgang van een
--    beloning (rewards.current_progress/is_completed/completed_at) niet zelf
--    zetten.
-- 3. Een verwijderd account neemt zijn feedback, beloningen en
--    wachtlijstregel mee.

-- =============================================
-- 1. Toegang tijdens de gesloten beta
-- =============================================
ALTER TABLE public.beta_signups
  ADD COLUMN IF NOT EXISTS access_granted_at timestamptz;

-- Wie een admin al toegang gaf (vóór deze kolom bestond), houdt die.
UPDATE public.beta_signups
   SET access_granted_at = created_at
 WHERE source = 'admin · toegang'
   AND access_granted_at IS NULL;

-- De kolom staat niet in de kolom-INSERT van 20261210120000 en UPDATE is daar
-- ingetrokken: een bezoeker kan zichzelf geen toegang geven.

CREATE OR REPLACE FUNCTION public.enforce_beta_signup_list()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF public.registration_is_open() THEN
    RETURN NEW;
  END IF;
  IF NEW.email IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.beta_signups b
     WHERE lower(b.email) = lower(NEW.email)
       AND b.access_granted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'not on beta list' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_beta_signup_list() FROM PUBLIC, anon, authenticated;

-- Admin → Beta, "Toegang geven". 'granted' of 'already' (had al toegang).
-- Staat het adres al op de wachtlijst, dan krijgt die regel toegang.
CREATE OR REPLACE FUNCTION public.admin_grant_beta_access(p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_rows int;
  v_granted int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  IF length(v_email) > 255 OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RAISE EXCEPTION 'invalid email' USING ERRCODE = '22023';
  END IF;

  SELECT count(*), count(access_granted_at)
    INTO v_rows, v_granted
    FROM public.beta_signups
   WHERE lower(email) = v_email;

  IF v_granted > 0 THEN
    RETURN 'already';
  END IF;
  IF v_rows > 0 THEN
    UPDATE public.beta_signups SET access_granted_at = now() WHERE lower(email) = v_email;
  ELSE
    INSERT INTO public.beta_signups (email, source, access_granted_at)
    VALUES (v_email, 'admin · toegang', now());
  END IF;
  RETURN 'granted';
END;
$$;

REVOKE ALL ON FUNCTION public.admin_grant_beta_access(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_grant_beta_access(text) TO authenticated;

-- =============================================
-- 2. Geen rechtstreekse schrijfacties meer voor wat de server bepaalt
-- =============================================
-- Pogingen en badges komen alleen uit complete_exercise (SECURITY DEFINER).
DROP POLICY IF EXISTS "Parents can insert child attempts" ON public.exercise_attempts;
DROP POLICY IF EXISTS "Parents can upsert child badges" ON public.child_badges;
DROP POLICY IF EXISTS "Parents can update child badges" ON public.child_badges;

-- Een rechtstreekse schrijfactie van de app draait als 'authenticated' (of
-- 'anon'); een SECURITY DEFINER-functie draait als haar eigenaar en mag wel.
CREATE OR REPLACE FUNCTION public.guard_children_client_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.organization_id := NULL;
    ELSE
      NEW.organization_id := OLD.organization_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_children_client_columns_trigger ON public.children;
CREATE TRIGGER guard_children_client_columns_trigger
  BEFORE INSERT OR UPDATE ON public.children
  FOR EACH ROW EXECUTE FUNCTION public.guard_children_client_columns();

CREATE OR REPLACE FUNCTION public.guard_rewards_client_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.current_progress := 0;
      NEW.is_completed := false;
      NEW.completed_at := NULL;
    ELSE
      NEW.current_progress := OLD.current_progress;
      NEW.is_completed := OLD.is_completed;
      NEW.completed_at := OLD.completed_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_rewards_client_columns_trigger ON public.rewards;
CREATE TRIGGER guard_rewards_client_columns_trigger
  BEFORE INSERT OR UPDATE ON public.rewards
  FOR EACH ROW EXECUTE FUNCTION public.guard_rewards_client_columns();

-- =============================================
-- 3. Opruimen bij het verwijderen van een account
-- =============================================
-- feedback en rewards hangen niet met een foreign key aan auth.users en
-- beta_signups alleen via het e-mailadres. Dit vangt elke manier van
-- verwijderen (delete-account, admin-delete-user, het Supabase-dashboard).
CREATE OR REPLACE FUNCTION public.cleanup_deleted_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.feedback WHERE user_id = OLD.id;
  DELETE FROM public.rewards WHERE parent_id = OLD.id;
  IF OLD.email IS NOT NULL THEN
    DELETE FROM public.beta_signups WHERE lower(email) = lower(OLD.email);
  END IF;
  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_deleted_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS cleanup_deleted_user_trigger ON auth.users;
CREATE TRIGGER cleanup_deleted_user_trigger
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.cleanup_deleted_user();

-- Wat al achterbleef van eerder verwijderde accounts.
DELETE FROM public.feedback f
 WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = f.user_id);
DELETE FROM public.rewards r
 WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = r.parent_id);
