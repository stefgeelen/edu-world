/*
 * Wat zie je? (ExerciseViewpoint.tsx, Meetkunde, 2de leerjaar), after the
 * class worksheet "Blok 4: Meetkunde": a table seen from above with a few
 * things on it and four numbered spots around it. What do you see from a spot?
 *
 *        2
 *     ┌─────┐
 *   1 │  ·  │ 3        x runs left → right, y top → bottom on the plan,
 *     └─────┘          each thing stands on one of 3 × 3 places (-1, 0, 1).
 *        4
 *
 * From a spot you look at the table. Every thing then has a column (-1 on
 * your left, 1 on your right) and a distance (-1 nearest, 1 farthest). A
 * nearer thing can hide a farther one in the same column. Everything the
 * screen draws comes from here, so a question always has one right answer.
 */

export type Spot = 1 | 2 | 3 | 4;
export const SPOTS: Spot[] = [1, 2, 3, 4];

export type ThingKind = 'bottle' | 'box' | 'apple' | 'cup';
export const THING_KINDS: ThingKind[] = ['bottle', 'box', 'apple', 'cup'];

/** Dutch name, always a de-word: "de fles". */
export const THING_NAMES: Record<ThingKind, string> = {
  bottle: 'fles',
  box: 'doos',
  apple: 'appel',
  cup: 'beker',
};

/** Size in the side view: width and height on the table, in drawing units. */
export const THING_SIZE: Record<ThingKind, { w: number; h: number }> = {
  bottle: { w: 22, h: 64 },
  box: { w: 46, h: 30 },
  apple: { w: 26, h: 26 },
  cup: { w: 30, h: 40 },
};

/** How much higher a thing stands per step farther away (we look a little from above). */
export const RAISE_PER_STEP = 14;

export interface Thing {
  kind: ThingKind;
  /** Place on the plan, each -1, 0 or 1. */
  x: number;
  y: number;
}
export type Layout = Thing[];

export interface SeenThing {
  kind: ThingKind;
  /** -1 left, 0 middle, 1 right, as seen from the spot. */
  col: number;
  /** -1 nearest, 1 farthest. */
  dist: number;
  /** False when a nearer thing in the same column covers it completely. */
  visible: boolean;
}

/** Where a thing on the plan ends up when you stand on a spot and look at the table. */
export function seenFrom(spot: Spot, t: Thing): { col: number; dist: number } {
  switch (spot) {
    case 1: return { col: t.y, dist: t.x }; // left of the table, looking right: north is on your left
    case 2: return { col: -t.x, dist: t.y }; // above, looking down: east is on your left
    case 3: return { col: -t.y, dist: -t.x }; // right, looking left: south is on your left
    case 4: return { col: t.x, dist: -t.y }; // below, looking up: west is on your left
  }
}

const topOf = (kind: ThingKind, dist: number) => (dist + 1) * RAISE_PER_STEP + THING_SIZE[kind].h;

/** Is the farther thing still to be seen behind the nearer one (sticking out above or beside it)? */
function peeksOut(back: SeenThing, front: SeenThing): boolean {
  return topOf(back.kind, back.dist) > topOf(front.kind, front.dist) + 8
    || THING_SIZE[back.kind].w > THING_SIZE[front.kind].w + 8;
}

/** The side view from a spot: every thing with its column, distance and whether you can see it. */
export function sideView(layout: Layout, spot: Spot): SeenThing[] {
  const seen = layout.map((t) => ({ kind: t.kind, ...seenFrom(spot, t), visible: true }));
  for (const back of seen) {
    back.visible = seen.every((front) => front === back || front.col !== back.col || front.dist >= back.dist || peeksOut(back, front));
  }
  return seen;
}

/**
 * What a side view looks like, as text: per column from left to right the
 * things you can see, nearest first. Two spots with the same text would give
 * two pictures a child cannot tell apart.
 */
export function viewSignature(layout: Layout, spot: Spot): string {
  const seen = sideView(layout, spot).filter((s) => s.visible);
  return [-1, 0, 1]
    .map((col) => seen.filter((s) => s.col === col).sort((a, b) => a.dist - b.dist).map((s) => s.kind).join('+'))
    .join('|');
}

/** True when all four spots give a different picture. */
export function viewsDiffer(layout: Layout): boolean {
  return new Set(SPOTS.map((s) => viewSignature(layout, s))).size === SPOTS.length;
}

// ── Making a layout ────────────────────────────────────────────────────────

function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

const CELLS: [number, number][] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y] as [number, number]));

/** The worksheet's own table: fles, doos and appel one behind the other. Used if chance finds nothing. */
const WORKSHEET_LAYOUT: Layout = [
  { kind: 'bottle', x: 0, y: -1 },
  { kind: 'box', x: 0, y: 0 },
  { kind: 'apple', x: 0, y: 1 },
];
const FALLBACK_2: Layout = [
  { kind: 'bottle', x: -1, y: -1 },
  { kind: 'apple', x: 1, y: 0 },
];

/** 2 or 3 different things on different places, such that every spot shows a different picture. */
export function makeLayout(count: 2 | 3): Layout {
  for (let attempt = 0; attempt < 300; attempt++) {
    const kinds = shuffled(THING_KINDS).slice(0, count);
    const cells = shuffled(CELLS).slice(0, count);
    const layout = kinds.map((kind, i) => ({ kind, x: cells[i][0], y: cells[i][1] }));
    if (viewsDiffer(layout)) return layout;
  }
  return count === 3 ? WORKSHEET_LAYOUT : FALLBACK_2;
}

// ── Questions ──────────────────────────────────────────────────────────────

export type ViewpointQuestion =
  /** Stand on a spot (the Buddy shows where): which of the four side views do you see? */
  | { format: 'what'; prompt: string; layout: Layout; spot: Spot; options: Spot[]; answer: number }
  /** One side view: on which spot do you stand? Tap the number on the plan. */
  | { format: 'where'; prompt: string; layout: Layout; spot: Spot; answer: Spot }
  /** Stand on a spot, no picture: is this thing left or right of that one? `things` = the two named, in that order. */
  | { format: 'side'; prompt: string; layout: Layout; spot: Spot; things: [ThingKind, ThingKind]; options: SideWord[]; answer: SideWord };

export type SideWord = 'links' | 'rechts';
export const SIDE_WORDS: SideWord[] = ['links', 'rechts'];

export const VIEWPOINT_RUN_LENGTH = 6;

export function whatQuestion(layout: Layout, spot: Spot = pickOne(SPOTS)): ViewpointQuestion {
  const options = shuffled(SPOTS);
  return { format: 'what', prompt: `Je staat op ${spot}. Wat zie je?`, layout, spot, options, answer: options.indexOf(spot) };
}

export function whereQuestion(layout: Layout, spot: Spot = pickOne(SPOTS)): ViewpointQuestion {
  return { format: 'where', prompt: 'Op welk nummer sta je als je dit ziet?', layout, spot, answer: spot };
}

/**
 * Two things you can both see from the spot, next to each other (not one
 * behind the other). Null when the layout has no such pair from any spot.
 */
export function sideQuestion(layout: Layout): ViewpointQuestion | null {
  const options = shuffled(SPOTS).flatMap((spot) => {
    const seen = sideView(layout, spot);
    return seen.flatMap((a) => seen
      .filter((b) => b !== a && a.visible && b.visible && a.col !== b.col)
      .map((b) => ({ spot, a, b })));
  });
  if (!options.length) return null;
  const { spot, a, b } = pickOne(options);
  return {
    format: 'side',
    prompt: `Je staat op ${spot}. Staat de ${THING_NAMES[a.kind]} links of rechts van de ${THING_NAMES[b.kind]}?`,
    layout,
    spot,
    things: [a.kind, b.kind],
    options: SIDE_WORDS,
    answer: a.col < b.col ? 'links' : 'rechts',
  };
}

/**
 * Six questions, easy to hard: first two things on the table, then three.
 * Each half: left or right, then "what do you see", then "where do you stand".
 */
export function generateViewpointRun(): ViewpointQuestion[] {
  return ([2, 3] as const).flatMap((count) => {
    const firstLayout = makeLayout(count);
    const side = sideQuestion(firstLayout) ?? whatQuestion(firstLayout);
    return [side, whatQuestion(makeLayout(count)), whereQuestion(makeLayout(count))];
  });
}
