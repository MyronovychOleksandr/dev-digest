import { describe, it, expect } from 'vitest';
import { prSizeLabel } from '../src/modules/pulls/helpers.js';

describe('prSizeLabel', () => {
  it('labels a typical pull request', () => {
    expect(prSizeLabel(80, 40, 4)).toBe('M');
  });
});
