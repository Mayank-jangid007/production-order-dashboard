import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { priorityScore, priorityLabel } = require('../src/lib/priority');

describe('priorityScore', () => {
  it('scores a large pending order as high priority', () => {
    const score = priorityScore({ quantity: 300, status: 'Pending' });
    expect(score).toBeGreaterThanOrEqual(75);
    expect(priorityLabel(score)).toBe('High');
  });

  it('gives completed and cancelled orders zero', () => {
    expect(priorityScore({ quantity: 999, status: 'Completed' })).toBe(0);
    expect(priorityScore({ quantity: 999, status: 'Cancelled' })).toBe(0);
  });

  it('caps the quantity contribution', () => {
    const huge = priorityScore({ quantity: 100000, status: 'Pending' });
    expect(huge).toBeLessThanOrEqual(100);
  });
});
