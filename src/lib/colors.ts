function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((value) => clampByte(value).toString(16).padStart(2, '0')).join('')}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return [178, 58, 43];
  return [parseInt(normalized.slice(0, 2), 16), parseInt(normalized.slice(2, 4), 16), parseInt(normalized.slice(4, 6), 16)];
}

export function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const rMean = (a[0] + b[0]) / 2;
  const r = a[0] - b[0];
  const g = a[1] - b[1];
  const bDelta = a[2] - b[2];
  return Math.sqrt((2 + rMean / 256) * r * r + 4 * g * g + (2 + (255 - rMean) / 256) * bDelta * bDelta);
}

export function extractPalette(pixels: Uint8ClampedArray, count = 4): string[] {
  const bins = new Map<number, { count: number; rSum: number; gSum: number; bSum: number }>();
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha < 160) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    // Skip the large white studio backdrops that most object photographs have.
    if (r > 245 && g > 245 && b > 245) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key);
    if (bin) {
      bin.count += 1;
      bin.rSum += r;
      bin.gSum += g;
      bin.bSum += b;
    } else {
      bins.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  }
  const candidates = [...bins.values()]
    .map((bin) => ({
      count: bin.count,
      rgb: [bin.rSum / bin.count, bin.gSum / bin.count, bin.bSum / bin.count] as [number, number, number]
    }))
    .sort((a, b) => b.count - a.count);
  const picked: [number, number, number][] = [];
  for (const candidate of candidates) {
    if (picked.length >= count) break;
    if (picked.every((color) => colorDistance(color, candidate.rgb) >= 75)) {
      picked.push(candidate.rgb);
    }
  }
  if (picked.length === 0) return ['#b23a2b', '#4e5a47', '#d7c4a3'];
  if (picked.length < count) {
    for (const fallback of ['#b23a2b', '#4e5a47', '#d7c4a3', '#1c1916'] as const) {
      const rgb = hexToRgb(fallback);
      if (picked.length < count && picked.every((color) => colorDistance(color, rgb) >= 60)) {
        picked.push(rgb);
      }
    }
  }
  return picked.map(([r, g, b]) => rgbToHex(r, g, b));
}

export function readableTextOn(hex: string): '#1c1916' | '#f4efe6' {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.62 ? '#1c1916' : '#f4efe6';
}
