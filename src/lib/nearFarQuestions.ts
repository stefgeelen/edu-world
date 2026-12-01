/*
 * Dichtbij of ver? (ExerciseNearFar.tsx, Meetkunde, 2de leerjaar), after the
 * class worksheet "Blok 4: Meetkunde": "De foto is van dichtbij getrokken /
 * van ver getrokken."
 *
 * One small drawn scene (the child's Buddy on the grass, with a goal, a tree
 * or a house). A "photo" is a cut-out of that scene: the whole scene is a
 * photo from far away, a small cut-out around the Buddy a photo from close
 * by. So all photos in a question really show the same place.
 *
 * Flat shapes only, no painted scenes (design rule: no AI-looking imagery).
 */

export const SCENE_W = 360;
export const SCENE_H = 240;
/** Where the grass starts. */
export const GROUND_Y = 168;
export const BUDDY_SIZE = 80;
/** The Buddy stands with its feet here. */
export const BUDDY_FEET_Y = 212;

export type SceneProp = 'goal' | 'tree' | 'house';
export type Distance = 'close' | 'medium' | 'far';

export interface Scene {
  prop: SceneProp;
  /** Centre of the Buddy, left to right. */
  buddyX: number;
  /** Left edge of the goal, tree or house. */
  propX: number;
  clouds: [number, number][];
  flowers: number[];
}

export interface Crop { x: number; y: number; w: number; h: number }

const CROP_WIDTH: Record<Distance, number> = { close: 96, medium: 200, far: SCENE_W };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The part of the scene a photo from that distance shows (always 3 : 2, like the whole scene). */
export function cropFor(scene: Scene, distance: Distance): Crop {
  const w = CROP_WIDTH[distance];
  const h = (w * SCENE_H) / SCENE_W;
  if (distance === 'far') return { x: 0, y: 0, w, h };
  // Close: the head and body fill the photo and the feet fall off, as on the worksheet.
  const centreY = distance === 'close' ? BUDDY_FEET_Y - BUDDY_SIZE * 0.62 : BUDDY_FEET_Y - BUDDY_SIZE * 0.6;
  return {
    x: clamp(scene.buddyX - w / 2, 0, SCENE_W - w),
    y: clamp(centreY - h / 2, 0, SCENE_H - h),
    w,
    h,
  };
}

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Width of the goal, tree or house in the scene. */
export const PROP_WIDTH: Record<SceneProp, number> = { goal: 110, tree: 80, house: 100 };

export function makeScene(prop: SceneProp = pickOne(['goal', 'tree', 'house'] as const)): Scene {
  const onLeft = Math.random() < 0.5;
  // The Buddy on one half, the goal/tree/house on the other, so they never overlap.
  const buddyX = Math.round(onLeft ? rand(70, 130) : rand(230, 290));
  const propX = Math.round(onLeft ? rand(190, SCENE_W - PROP_WIDTH[prop] - 14) : rand(14, 160 - PROP_WIDTH[prop] + 30));
  return {
    prop,
    buddyX,
    propX,
    clouds: [[rand(30, 150), rand(26, 60)], [rand(200, 320), rand(20, 56)]].map(([x, y]) => [Math.round(x), Math.round(y)]),
    flowers: Array.from({ length: 5 }, () => Math.round(rand(10, SCENE_W - 10))),
  };
}

// ── Questions ──────────────────────────────────────────────────────────────

export type NearFarWord = 'van dichtbij' | 'van ver';
export const NEAR_FAR_WORDS: NearFarWord[] = ['van dichtbij', 'van ver'];

export type NearFarQuestion =
  /** One photo: from close by or from far away? */
  | { format: 'name'; prompt: string; scene: Scene; distance: 'close' | 'far'; options: NearFarWord[]; answer: NearFarWord }
  /** Two or three photos of the same scene: tap the one asked for. */
  | { format: 'pick'; prompt: string; scene: Scene; photos: Distance[]; answer: number };

export const NEAR_FAR_RUN_LENGTH = 6;

export function nameQuestion(scene: Scene, distance: 'close' | 'far' = pickOne(['close', 'far'] as const)): NearFarQuestion {
  return {
    format: 'name',
    prompt: 'Is deze foto van dichtbij of van ver getrokken?',
    scene,
    distance,
    options: NEAR_FAR_WORDS,
    answer: distance === 'close' ? 'van dichtbij' : 'van ver',
  };
}

/** Two photos (close and far), or three (close, a bit farther, far) for the harder ones. */
export function pickQuestion(scene: Scene, three: boolean, ask: 'close' | 'far' = pickOne(['close', 'far'] as const)): NearFarQuestion {
  const photos = shuffled<Distance>(three ? ['close', 'medium', 'far'] : ['close', 'far']);
  const prompt = three
    ? ask === 'close' ? 'Welke foto is het dichtst bij getrokken?' : 'Welke foto is van het verst getrokken?'
    : ask === 'close' ? 'Welke foto is van dichtbij getrokken?' : 'Welke foto is van ver getrokken?';
  return { format: 'pick', prompt, scene, photos, answer: photos.indexOf(ask) };
}

/** Six questions: two photos and one photo first, then three photos to compare. */
export function generateNearFarRun(): NearFarQuestion[] {
  const props = shuffled(['goal', 'tree', 'house'] as const);
  const scene = (i: number) => makeScene(props[i % props.length]);
  const closeFirst = Math.random() < 0.5;
  return [
    pickQuestion(scene(0), false, closeFirst ? 'close' : 'far'),
    nameQuestion(scene(1)),
    pickQuestion(scene(2), false, closeFirst ? 'far' : 'close'),
    nameQuestion(scene(3)),
    pickQuestion(scene(4), true, 'close'),
    pickQuestion(scene(5), true, 'far'),
  ];
}
