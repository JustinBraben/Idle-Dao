import { describe, expect, it } from 'vitest';
import { computeUiScale } from '../uiScale';

describe('desktop window scaling', () => {
  it('keeps the full workspace and sidebar together across the mobile breakpoint', () => {
    const desktopWidth = 1520 + 218;
    for (const width of [1280, 640, 639, 390]) {
      expect(desktopWidth * computeUiScale(width, 900)).toBeCloseTo(width);
    }
  });

  it('shrinks the whole layout proportionally when a short window limits the scale', () => {
    expect(computeUiScale(1280, 300)).toBeCloseTo(computeUiScale(1280, 600) / 2);
  });
});
