import { describe, it, expect } from 'vitest';
import {
  BUDDY_FEET_Y,
  BUDDY_SIZE,
  cropFor,
  generateNearFarRun,
  makeScene,
  nameQuestion,
  pickQuestion,
  PROP_WIDTH,
  SCENE_H,
  SCENE_W,
  NEAR_FAR_RUN_LENGTH,
} from '@/lib/nearFarQuestions';

describe('makeScene', () => {
  it('the Buddy and the goal/tree/house never overlap and stay in the picture', () => {
    for (let i = 0; i < 300; i++) {
      const s = makeScene();
      const buddyLeft = s.buddyX - BUDDY_SIZE / 2;
      const buddyRight = s.buddyX + BUDDY_SIZE / 2;
      const propRight = s.propX + PROP_WIDTH[s.prop];
      expect(buddyLeft).toBeGreaterThanOrEqual(0);
      expect(buddyRight).toBeLessThanOrEqual(SCENE_W);
      expect(s.propX).toBeGreaterThanOrEqual(0);
      expect(propRight).toBeLessThanOrEqual(SCENE_W);
      expect(propRight <= buddyLeft || s.propX >= buddyRight).toBe(true);
    }
  });
});

describe('cropFor', () => {
  it('far is the whole scene; close and medium are smaller cut-outs inside it, 3 : 2', () => {
    for (let i = 0; i < 100; i++) {
      const s = makeScene();
      expect(cropFor(s, 'far')).toEqual({ x: 0, y: 0, w: SCENE_W, h: SCENE_H });
      const close = cropFor(s, 'close');
      const medium = cropFor(s, 'medium');
      expect(close.w).toBeLessThan(medium.w);
      expect(medium.w).toBeLessThan(SCENE_W);
      for (const c of [close, medium]) {
        expect(c.w / c.h).toBeCloseTo(SCENE_W / SCENE_H);
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + c.w).toBeLessThanOrEqual(SCENE_W);
        expect(c.y + c.h).toBeLessThanOrEqual(SCENE_H);
      }
    }
  });

  it('close by, the Buddy fills the photo and its feet fall off', () => {
    const s = makeScene('goal');
    const close = cropFor(s, 'close');
    expect(close.x).toBeLessThanOrEqual(s.buddyX - close.w / 2 + 0.001);
    expect(close.y + close.h).toBeLessThan(BUDDY_FEET_Y);
    expect(close.y).toBeLessThanOrEqual(BUDDY_FEET_Y - BUDDY_SIZE + 4);
  });
});

describe('questions', () => {
  it('name: close is "van dichtbij", far is "van ver"', () => {
    expect(nameQuestion(makeScene(), 'close')).toMatchObject({ answer: 'van dichtbij', options: ['van dichtbij', 'van ver'] });
    expect(nameQuestion(makeScene(), 'far')).toMatchObject({ answer: 'van ver' });
  });

  it('pick: the answer points at the photo asked for', () => {
    for (const three of [false, true]) {
      for (const ask of ['close', 'far'] as const) {
        const q = pickQuestion(makeScene(), three, ask);
        if (q.format !== 'pick') throw new Error();
        expect(q.photos).toHaveLength(three ? 3 : 2);
        expect(q.photos[q.answer]).toBe(ask);
      }
    }
    expect(pickQuestion(makeScene(), true, 'close').prompt).toBe('Welke foto is het dichtst bij getrokken?');
    expect(pickQuestion(makeScene(), false, 'far').prompt).toBe('Welke foto is van ver getrokken?');
  });

  it('a run: six questions, two-photo and one-photo first, three photos at the end', () => {
    const run = generateNearFarRun();
    expect(run).toHaveLength(NEAR_FAR_RUN_LENGTH);
    expect(run.map((q) => q.format)).toEqual(['pick', 'name', 'pick', 'name', 'pick', 'pick']);
    const [first, , third, , fifth, sixth] = run.map((q) => (q.format === 'pick' ? q.photos.length : 0));
    expect([first, third, fifth, sixth]).toEqual([2, 2, 3, 3]);
  });
});
