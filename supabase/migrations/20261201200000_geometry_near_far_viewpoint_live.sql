-- Dichtbij of ver en Wat zie je? (meetkunde, 2de leerjaar, zie
-- 20261201190000_geometry_near_far_viewpoint.sql) gaan Live: elk kind van het
-- 2de leerjaar ziet ze. Hetzelfde als "Live" in Admin → Oefeningen, dat ook
-- de hele familie (alle leerjaren en trimesters) tegelijk omzet.
--
-- Herhaalbaar: zet alleen admin_only uit, verder verandert niets.

UPDATE public.exercises
   SET admin_only = false
 WHERE route LIKE '/exercises/near-far/%'
    OR route LIKE '/exercises/viewpoint/%';
