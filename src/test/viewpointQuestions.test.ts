import { describe, it, expect } from 'vitest';
import {
  generateViewpointRun,
  makeLayout,
  seenFrom,
  sideQuestion,
  sideView,
  SPOTS,
  viewSignature,
  viewsDiffer,
  whatQuestion,
  whereQuestion,
  VIEWPOINT_RUN_LENGTH,
  type Layout,
} from '@/lib/viewpointQuestions';

// The worksheet: from top to bottom on the plan a fles, a doos and an appel.
const WORKSHEET: Layout = [
  { kind: 'bottle', x: 0, y: -1 },
  { kind: 'box', x: 0, y: 0 },
  { kind: 'apple', x: 0, y: 1 },
];

describe('seenFrom', () => {
  it('turns left and right the way you stand', () => {
    const northWest = { kind: 'apple' as const, x: -1, y: -1 };
    // 4 (below, looking up): west is left, north is far.
    expect(seenFrom(4, northWest)).toEqual({ col: -1, dist: 1 });
    // 2 (above, looking down): west is right, north is near.
    expect(seenFrom(2, northWest)).toEqual({ col: 1, dist: -1 });
    // 1 (left, looking right): north is left, west is near.
    expect(seenFrom(1, northWest)).toEqual({ col: -1, dist: -1 });
    // 3 (right, looking left): north is right, west is far.
    expect(seenFrom(3, northWest)).toEqual({ col: 1, dist: 1 });
  });
});

describe('the worksheet table', () => {
  it('from 1: fles left, doos middle, appel right', () => {
    expect(viewSignature(WORKSHEET, 1)).toBe('bottle|box|apple');
  });

  it('from 3: the other way round', () => {
    expect(viewSignature(WORKSHEET, 3)).toBe('apple|box|bottle');
  });

  it('from 2 the fles stands in front; the doos sticks out beside it, the appel is hidden', () => {
    const seen = sideView(WORKSHEET, 2);
    expect(seen.find((s) => s.kind === 'bottle')).toMatchObject({ dist: -1, visible: true });
    expect(seen.find((s) => s.kind === 'box')).toMatchObject({ visible: true });
    expect(seen.find((s) => s.kind === 'apple')).toMatchObject({ visible: false });
    expect(viewSignature(WORKSHEET, 2)).toBe('|bottle+box|');
  });

  it('from 4 the appel stands in front and the fles behind it sticks out above', () => {
    expect(viewSignature(WORKSHEET, 4)).toBe('|apple+box+bottle|');
  });

  it('gives four different pictures', () => {
    expect(viewsDiffer(WORKSHEET)).toBe(true);
  });
});

describe('makeLayout', () => {
  it('places 2 or 3 different things on different places, each spot a different picture', () => {
    for (let i = 0; i < 200; i++) {
      const count = i % 2 ? 2 : 3;
      const layout = makeLayout(count);
      expect(layout).toHaveLength(count);
      expect(new Set(layout.map((t) => t.kind)).size).toBe(count);
      expect(new Set(layout.map((t) => `${t.x},${t.y}`)).size).toBe(count);
      expect(viewsDiffer(layout)).toBe(true);
    }
  });

  it('a table where two spots look alike is refused', () => {
    // From 1 and from 4: appel left, doos right; only how far away differs.
    const layout: Layout = [{ kind: 'apple', x: -1, y: -1 }, { kind: 'box', x: 1, y: 1 }];
    expect(viewSignature(layout, 1)).toBe(viewSignature(layout, 4));
    expect(viewsDiffer(layout)).toBe(false);
  });
});

describe('questions', () => {
  it('"what": the four views as options, the right one at the answer', () => {
    const q = whatQuestion(WORKSHEET, 3);
    if (q.format !== 'what') throw new Error();
    expect([...q.options].sort()).toEqual(SPOTS);
    expect(q.options[q.answer]).toBe(3);
    expect(q.prompt).toBe('Je staat op 3. Wat zie je?');
  });

  it('"where": the spot is the answer', () => {
    expect(whereQuestion(WORKSHEET, 2)).toMatchObject({ format: 'where', answer: 2 });
  });

  it('"side": two visible things side by side, and links/rechts follows the spot', () => {
    for (let i = 0; i < 200; i++) {
      const layout = makeLayout(i % 2 ? 2 : 3);
      const q = sideQuestion(layout);
      if (!q) continue;
      if (q.format !== 'side') throw new Error();
      const [, a, b] = q.prompt.match(/de (\w+) links of rechts van de (\w+)\?/)!;
      const names = { fles: 'bottle', doos: 'box', appel: 'apple', beker: 'cup' } as const;
      const seen = sideView(layout, q.spot);
      const sa = seen.find((s) => s.kind === names[a as keyof typeof names])!;
      const sb = seen.find((s) => s.kind === names[b as keyof typeof names])!;
      expect(sa.visible && sb.visible).toBe(true);
      expect(sa.col).not.toBe(sb.col);
      expect(q.answer).toBe(sa.col < sb.col ? 'links' : 'rechts');
      expect(q.things).toEqual([sa.kind, sb.kind]);
    }
  });

  it('a run is six questions: first with two things, then with three', () => {
    const run = generateViewpointRun();
    expect(run).toHaveLength(VIEWPOINT_RUN_LENGTH);
    expect(run.slice(0, 3).every((q) => q.layout.length === 2)).toBe(true);
    expect(run.slice(3).every((q) => q.layout.length === 3)).toBe(true);
    expect(run.map((q) => q.format).slice(1, 3)).toEqual(['what', 'where']);
  });
});
