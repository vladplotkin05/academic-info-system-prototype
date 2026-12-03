import { describe, expect, it } from 'vitest';
import { vspToPoints } from './MaisPortalModules';

describe('vspToPoints', () => {
  it('prepočíta VŠP na body rovnako ako backend', () => {
    expect(vspToPoints(1)).toBe(100);
    expect(vspToPoints(2.5)).toBe(50);
    expect(vspToPoints(4)).toBe(0);
    expect(vspToPoints(0)).toBe(0);
  });
});
