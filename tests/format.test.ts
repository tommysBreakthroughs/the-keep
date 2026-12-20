import { describe, expect, it } from 'vitest';
import { formatDuration, formatSize, slugify, truncate } from '../src/lib/format';

describe('format helpers', () => {
  it('formats recording durations', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(5.2)).toBe('0:05');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(-2)).toBe('0:00');
  });

  it('slugs a title safely', () => {
    expect(slugify('The Things We Kept')).toBe('the-things-we-kept');
    expect(slugify('  Čeština & friends!  ')).toBe('cestina-friends');
    expect(slugify('!!!')).toBe('the-keep');
  });

  it('shows the size of a box in readable units', () => {
    expect(formatSize(104)).toBe('1 KB');
    expect(formatSize(34_500)).toBe('34 KB');
    expect(formatSize(3_900_005)).toBe('3.7 MB');
  });

  it('truncates long labels', () => {
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('longer than ten', 10)).toBe('longer th…');
  });
});
