import { describe, expect, it } from 'vitest';
import { exerciseOperations } from '@/data/exerciseTypes';

describe('exerciseOperations', () => {
  it('Sommen with plus and min says both', () => {
    expect(exerciseOperations('/exercises/math', { operators: ['+', '-'], maxNumber: 10 })).toEqual({ label: '+ en −', spoken: 'plus en min' });
  });

  it('Sommen with one operator says "alleen"', () => {
    expect(exerciseOperations('/exercises/math', { operators: ['+'] })).toEqual({ label: 'alleen +', spoken: 'alleen plus' });
    expect(exerciseOperations('/exercises/math', { operators: ['-'] })).toEqual({ label: 'alleen −', spoken: 'alleen min' });
  });

  it('Sommen without config falls back to plus and min', () => {
    expect(exerciseOperations('/exercises/math', null)?.label).toBe('+ en −');
  });

  it('the splitting types are plus, Aftrekdoos is min', () => {
    expect(exerciseOperations('/exercises/split-box')?.label).toBe('alleen +');
    expect(exerciseOperations('/exercises/bonds')?.label).toBe('alleen +');
    expect(exerciseOperations('/exercises/sum-split')?.label).toBe('alleen +');
    expect(exerciseOperations('/exercises/subtract-box')?.label).toBe('alleen −');
  });

  it('other types get no label', () => {
    expect(exerciseOperations('/exercises/clock')).toBeNull();
    expect(exerciseOperations('/exercises/times-tables')).toBeNull();
  });
});
