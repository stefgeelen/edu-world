-- Twee nieuwe meetkunde-oefeningen voor het 2de leerjaar, naar het
-- klaswerkblad "Blok 4: Meetkunde":
--   Dichtbij of ver  (/exercises/near-far)   foto's van de eigen Buddy: van
--                                             dichtbij of van ver getrokken?
--   Wat zie je?      (/exercises/viewpoint)  een tafel van bovenaf met vier
--                                             genummerde plekken: wat zie je
--                                             als je op nummer … staat?
--
-- Geen instellingen (config leeg): de vragen worden in de app gemaakt
-- (src/lib/nearFarQuestions.ts, src/lib/viewpointQuestions.ts). Alle drie de
-- trimesters krijgen dezelfde oefening.
--
-- Start in Test (admin_only): alleen admins zien ze tot ze in
-- Admin → Oefeningen op Live gezet worden.
--
-- Herhaalbaar: een rij die al bestaat wordt bijgewerkt in plaats van verdubbeld.

WITH grade_2(route, stage, title, display_order) AS (
  VALUES
    ('/exercises/near-far/1', 'stage-1', 'Dichtbij of ver', 20),
    ('/exercises/near-far/2', 'stage-2', 'Dichtbij of ver', 20),
    ('/exercises/near-far/3', 'stage-3', 'Dichtbij of ver', 20),
    ('/exercises/viewpoint/1', 'stage-1', 'Wat zie je?', 30),
    ('/exercises/viewpoint/2', 'stage-2', 'Wat zie je?', 30),
    ('/exercises/viewpoint/3', 'stage-3', 'Wat zie je?', 30)
),
updated AS (
  UPDATE public.exercises e
     SET stage = g.stage,
         title = g.title,
         subject = 'geometry',
         display_order = g.display_order,
         is_active = true
    FROM grade_2 g
   WHERE e.route = g.route
     AND e.grade = 2
  RETURNING e.route
)
INSERT INTO public.exercises (route, grade, stage, title, subject, display_order, is_active, config, admin_only)
SELECT g.route, 2, g.stage, g.title, 'geometry', g.display_order, true, '{}'::jsonb, true
  FROM grade_2 g
 WHERE NOT EXISTS (
   SELECT 1 FROM public.exercises e WHERE e.route = g.route AND e.grade = 2
 );
