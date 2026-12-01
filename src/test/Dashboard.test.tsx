import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createTestQueryClient, queryWrapper } from './testUtils';
import type { PracticeMenu, PracticeOption } from '@/hooks/usePracticeMenu';

// The dashboard tab: every exercise is one or two taps away, next to the
// Buddy's wishes, the trophy room and the parent's rewards.

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

let menuFixture: PracticeMenu | undefined;
vi.mock('@/hooks/usePracticeMenu', async () => {
  const actual = await vi.importActual<typeof import('@/hooks/usePracticeMenu')>('@/hooks/usePracticeMenu');
  return { ...actual, usePracticeMenu: () => ({ data: menuFixture }) };
});

let rewardsFixture: unknown[] = [];
vi.mock('@/hooks/useChildRewards', async () => {
  const actual = await vi.importActual<typeof import('@/hooks/useChildRewards')>('@/hooks/useChildRewards');
  return { ...actual, useChildRewards: () => ({ data: rewardsFixture }) };
});

let badgesFixture: unknown[] = [];
vi.mock('@/context/GameContext', () => ({
  useGame: () => ({ buddy: { name: 'Nootje', art: { happy: '' } }, badges: badgesFixture }),
}));
vi.mock('@/hooks/useChildGreeting', () => ({ useChildGreeting: () => ({ greeting: 'Hallo, Lien!', childName: 'Lien' }) }));
const kleuterSaysMock = vi.fn();
vi.mock('@/hooks/useKindergarten', () => ({ useKleuterSays: (...a: unknown[]) => kleuterSaysMock(...a) }));

let isAdminFixture = false;
vi.mock('@/hooks/useAdminRole', () => ({ useAdminRole: () => ({ isAdmin: isAdminFixture }) }));

let playersFixture: { id: string; name: string; species: string | null; paused: boolean }[] = [];
vi.mock('@/hooks/usePlayers', () => ({ usePlayers: () => ({ data: playersFixture }) }));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signOut: vi.fn() } } }));

let muntenFixture: number | undefined = 42;
vi.mock('@/hooks/useBuddy', () => ({ useBuddyRow: () => ({ data: muntenFixture == null ? undefined : { munten: muntenFixture } }) }));

import { Dashboard } from '@/screens/Dashboard';
import { APP_PATHS, exerciseExitPath, startExerciseFrom } from '@/routes/paths';

const option = (o: Partial<PracticeOption> & Pick<PracticeOption, 'type_key' | 'title'>): PracticeOption => ({
  exercise_id: o.type_key,
  subject: 'math',
  route: `${o.type_key}/1`,
  done_today: 0,
  next_munten: 8,
  wished: false,
  ...o,
});

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
    { wrapper: queryWrapper(createTestQueryClient()) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  isAdminFixture = false;
  muntenFixture = 42;
  rewardsFixture = [];
  playersFixture = [{ id: 'child-1', name: 'Lien', species: 'nootje', paused: false }];
  badgesFixture = [
    { id: 'first-steps', name: 'Eerste Stappen', icon: 'Sparkles', gradientFrom: '#fff', gradientTo: '#000', progress: 1, maxProgress: 1, isUnlocked: true },
    { id: 'goal-oriented', name: 'Doelgericht', icon: 'Target', gradientFrom: '#fff', gradientTo: '#000', progress: 12, maxProgress: 50, isUnlocked: false },
  ];
  menuFixture = {
    day: '2026-10-02',
    wish_bonus: 5,
    full_munten: 8,
    exercises: [
      option({ type_key: '/exercises/money', title: 'Geld rekenen', done_today: 3, next_munten: 2 }),
      option({ type_key: '/exercises/clock', title: 'Klokkijken', wished: true }),
      option({ type_key: '/exercises/dots', title: 'Stippen tellen' }),
    ],
    wishes: [
      { type_key: '/exercises/clock', title: 'Klokkijken', subject: 'math', route: '/exercises/clock/1', fulfilled: false },
      { type_key: '/exercises/money', title: 'Geld rekenen', subject: 'math', route: '/exercises/money/1', fulfilled: true },
    ],
  };
});

describe('Dashboard', () => {
  it('hands its greeting to the Buddy, who says it aloud to a kleuter', () => {
    renderDashboard();
    expect(kleuterSaysMock).toHaveBeenCalledWith('dashboard', 'Hallo, Lien!');
  });

  it('opens the full exercise list', () => {
    renderDashboard();
    fireEvent.click(screen.getByRole('button', { name: /Alle oefeningen/ }));
    expect(navigateMock).toHaveBeenCalledWith('/app/oefenen');
  });

  it('offers quick starts with the open wish first and the repeated type last', () => {
    renderDashboard();
    const quick = within(screen.getByRole('region', { name: 'Snel starten' })).getAllByRole('button');
    expect(quick.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Start Klokkijken, 13 Munten, een wens van je Buddy',
      'Start Stippen tellen, 8 Munten',
      'Start Geld rekenen, 2 Munten',
    ]);
    fireEvent.click(quick[1]);
    expect(navigateMock).toHaveBeenCalledWith('/app/exercises/dots/1');
  });

  it('lets a quick start return to the dashboard afterwards', () => {
    startExerciseFrom(APP_PATHS.practice); // the previous exercise came from "Alle oefeningen"
    renderDashboard();
    fireEvent.click(within(screen.getByRole('region', { name: 'Snel starten' })).getAllByRole('button')[0]);
    expect(exerciseExitPath()).toBe('/app/dashboard');
  });

  it('puts the open wish on the big play button', () => {
    renderDashboard();
    const play = within(screen.getByRole('region', { name: 'Snel starten' })).getAllByRole('button')[0];
    expect(play).toHaveTextContent('Speel!');
    expect(play).toHaveTextContent('Wens: Klokkijken');
    fireEvent.click(play);
    expect(navigateMock).toHaveBeenCalledWith('/app/exercises/clock/1');
  });

  it('lets the Buddy count its wishes in its speech bubble, without listing them twice', () => {
    renderDashboard();
    expect(screen.getByText('Help je mij met nog 1 wens?')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Wensen van Nootje: 1 / 2 vervuld' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Wensen/ })).not.toBeInTheDocument();
  });

  it('shows the child’s Munten, once they are known', () => {
    renderDashboard();
    expect(screen.getByLabelText('42 Munten')).toHaveTextContent('42');
  });

  it('shows no Munten counter before the Buddy is loaded', () => {
    muntenFixture = undefined;
    renderDashboard();
    expect(screen.queryByLabelText(/^\d+ Munten$/)).not.toBeInTheDocument();
  });

  it('opens the Buddy’s room from the Buddy', () => {
    renderDashboard();
    fireEvent.click(screen.getByRole('button', { name: 'Naar je Buddy' }));
    expect(navigateMock).toHaveBeenCalledWith('/app/home');
  });

  it('cheers when every wish is fulfilled', () => {
    menuFixture = { ...menuFixture!, wishes: menuFixture!.wishes.map(w => ({ ...w, fulfilled: true })) };
    renderDashboard();
    expect(screen.getByRole('status', { name: 'Alle wensen vervuld!' })).toBeInTheDocument();
  });

  it('shows the trophy room and opens the Prijzenkast', () => {
    renderDashboard();
    const room = screen.getByRole('button', { name: 'Trofeeënkamer' });
    expect(room).toHaveTextContent('1 / 2 verdiend');
    expect(room).toHaveTextContent('Doelgericht');
    fireEvent.click(room);
    expect(navigateMock).toHaveBeenCalledWith('/app/badges');
  });

  it('counts down to the parent’s rewards', () => {
    rewardsFixture = [{ id: 'r1', title: 'IJsje', subject: 'math', required_exercises: 10, current_progress: 3 }];
    renderDashboard();
    expect(screen.getByText('Nog 7 rekenoefeningen tot: IJsje')).toBeInTheDocument();
  });

  it('hides wishes, quick starts and rewards it has nothing for', () => {
    menuFixture = undefined;
    renderDashboard();
    expect(screen.queryByRole('region', { name: 'Snel starten' })).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: /Wensen/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Mijn beloningen' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Alle oefeningen/ })).toBeInTheDocument();
  });

  it('shows no XP, level or streak', () => {
    renderDashboard();
    expect(screen.queryByText(/XP|Niveau|streak/i)).not.toBeInTheDocument();
  });

  it('reaches the parent portal, and never links the admin panel (also not for admins)', () => {
    isAdminFixture = true;
    renderDashboard();
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ouderportaal' }));
    expect(navigateMock).toHaveBeenCalledWith('/app/parent');
  });

  it('has no logout button: logging out lives in the parent portal, behind the PIN', () => {
    renderDashboard();
    expect(screen.queryByRole('button', { name: 'Uitloggen' })).not.toBeInTheDocument();
  });

  it('offers no switch for an only child', () => {
    renderDashboard();
    expect(screen.queryByRole('button', { name: 'Wissel van speler' })).not.toBeInTheDocument();
  });

  it('goes back to "Wie speelt er?" from the switch button when there are several children', () => {
    playersFixture = [
      { id: 'child-1', name: 'Lien', species: 'nootje', paused: false },
      { id: 'child-2', name: 'Bram', species: null, paused: false },
    ];
    renderDashboard();
    fireEvent.click(screen.getByRole('button', { name: 'Wissel van speler' }));
    expect(navigateMock).toHaveBeenCalledWith('/app/wie-speelt-er');
  });
});
