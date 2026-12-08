import { describe, expect, it } from 'vitest';
import { CORE_VERSION } from './index.ts';

// Skeleton smoke test: the pure core module loads and runs under Vitest.
describe('core smoke', () => {
  it('loads the core module', () => {
    expect(CORE_VERSION).toBe(1);
  });
});
