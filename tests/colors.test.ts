import { describe, expect, it } from 'vitest';
import { colorDistance, extractPalette, hexToRgb, readableTextOn, rgbToHex } from '../src/lib/colors';

describe('palette extraction', () => {
  it('converts rgb and hex values', () => {
    expect(rgbToHex(255, 0, 128)).toBe('#ff0080');
    expect(rgbToHex(-3, 300, 12.6)).toBe('#00ff0d');
    expect(hexToRgb('#ff0080')).toEqual([255, 0, 128]);
    expect(hexToRgb('not-a-color')).toEqual([178, 58, 43]);
  });

  it('skips white backdrops and keeps saturated foreground colors', () => {
    const pixels = new Uint8ClampedArray([
      255, 255, 255, 255,
      255, 255, 255, 255,
      178, 58, 43, 255,
      178, 58, 43, 255,
      78, 90, 71, 255,
      78, 90, 71, 255,
      0, 0, 0, 0
    ]);
    const palette = extractPalette(pixels, 3);
    expect(palette.length).toBe(3);
    expect(palette).toContain('#b23a2b');
    expect(palette).toContain('#4e5a47');
  });

  it('falls back to the house colors when every pixel is transparent or white', () => {
    const pixels = new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255]);
    const palette = extractPalette(pixels, 3);
    expect(palette).toEqual(['#b23a2b', '#4e5a47', '#d7c4a3']);
  });

  it('measures perceived color distance and readable foregrounds', () => {
    expect(colorDistance([0, 0, 0], [0, 0, 0])).toBe(0);
    expect(colorDistance([0, 0, 0], [255, 255, 255])).toBeGreaterThan(200);
    expect(readableTextOn('#f4efe6')).toBe('#1c1916');
    expect(readableTextOn('#1c1916')).toBe('#f4efe6');
  });
});
