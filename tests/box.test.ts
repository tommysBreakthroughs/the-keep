// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { boxLink, dayToTime, openContent, parseBoxHash, readContent, sealContent, timeToDay, type BoxContent } from '../src/lib/box';
import { addArtifact, blankMuseum, createArtifact } from '../src/lib/museum';

const picture = `data:image/jpeg;base64,${Buffer.from('a small picture').toString('base64')}`;

function cabinet(): BoxContent {
  const object = createArtifact({
    name: 'The tea cup that crossed an ocean',
    dateLabel: 'c. 1795',
    place: 'Prague',
    story: 'She wrapped it in a scarf and carried it across three borders.',
    image: picture,
    imageAlt: 'A cup',
    palette: ['#cfcfc9'],
    labels: [],
    audio: { dataUrl: 'data:audio/webm;codecs=opus;base64,AAAA', mimeType: 'audio/webm', durationSeconds: 3 }
  });
  return { museum: addArtifact(blankMuseum(), object), message: 'For Anna.', sealedAt: 1_800_000_000_000 };
}

describe('a sealed box', () => {
  it('opens with its own link and gives back the cabinet, the voice note and the message', async () => {
    const box = await sealContent(cabinet(), 0);
    const content = await openContent(box.bytes, { ref: `1${box.id}`, key: box.key }, 0);
    expect(content.message).toBe('For Anna.');
    expect(content.sealedAt).toBe(1_800_000_000_000);
    expect(content.museum.objects).toHaveLength(1);
    expect(content.museum.objects[0].name).toBe('The tea cup that crossed an ocean');
    expect(content.museum.objects[0].image).toBe(picture);
    expect(content.museum.objects[0].audio?.dataUrl).toContain('data:audio/webm');
  });

  it('shows nothing of its content or its key from the outside', async () => {
    const box = await sealContent(cabinet(), 0);
    const outside = Buffer.from(box.bytes).toString('latin1');
    for (const secret of ['tea cup', 'scarf', 'Prague', 'Anna', 'data:image', box.key]) expect(outside).not.toContain(secret);
    expect(Buffer.from(box.bytes).includes(Buffer.from(box.key, 'base64url'))).toBe(false);
    expect(box.key).toHaveLength(43);
    expect(box.id).toHaveLength(22);
  });

  it('never seals two boxes the same way', async () => {
    const [first, second] = [await sealContent(cabinet(), 0), await sealContent(cabinet(), 0)];
    expect(first.key).not.toBe(second.key);
    expect(first.id).not.toBe(second.id);
    expect(Buffer.from(first.bytes).equals(Buffer.from(second.bytes))).toBe(false);
  });

  it('does not open with another key, another id, a changed byte or a changed day', async () => {
    const opensAt = 1_900_000_000_000;
    const box = await sealContent(cabinet(), opensAt);
    const other = await sealContent(cabinet(), opensAt);
    const link = { ref: `2${box.id}`, key: box.key };
    await expect(openContent(box.bytes, link, opensAt)).resolves.toBeTruthy();
    await expect(openContent(box.bytes, { ...link, key: other.key }, opensAt)).rejects.toThrow();
    await expect(openContent(box.bytes, { ...link, ref: `2${other.id}` }, opensAt)).rejects.toThrow();
    await expect(openContent(box.bytes, link, opensAt - 1)).rejects.toThrow();
    const touched = box.bytes.slice();
    touched[touched.length - 1] ^= 1;
    await expect(openContent(touched, link, opensAt)).rejects.toThrow();
  });
});

describe('what comes out of a box is not trusted', () => {
  it('drops remote pictures, script links, style tricks and anything past the seventh object', () => {
    const base = cabinet();
    const object = base.museum.objects[0];
    const content = readContent({
      ...base,
      message: 'x'.repeat(900),
      museum: {
        ...base.museum,
        accent: 'red;background:url(https://evil.example)',
        objects: [
          { ...object, image: 'https://evil.example/track.gif' },
          { ...object, image: 'data:image/svg+xml;base64,AAAA' },
          { ...object, image: 'data:image/png;base64,AAAA" onerror="alert(1)' },
          { ...object, palette: ['#ffffff', 'url(https://evil.example)'], source: { url: 'javascript:alert(1)', title: 'A' }, audio: { dataUrl: 'https://evil.example/a.mp3', mimeType: 'audio/mpeg', durationSeconds: 1 } },
          ...Array.from({ length: 9 }, () => object)
        ]
      }
    });
    expect(content?.message).toHaveLength(280);
    expect(content?.museum.accent).toBe('#b23a2b');
    expect(content?.museum.objects).toHaveLength(4);
    expect(content?.museum.objects[0].palette).toEqual(['#ffffff']);
    expect(content?.museum.objects[0].source?.url).toBeUndefined();
    expect(content?.museum.objects[0].audio).toBeUndefined();
    expect(JSON.stringify(content)).not.toContain('evil.example');
  });

  it('refuses something that is not a cabinet', () => {
    expect(readContent(null)).toBeNull();
    expect(readContent({ museum: { title: 'x' } })).toBeNull();
  });
});

describe('box links and days', () => {
  it('reads its own links and notices a broken one', async () => {
    const box = await sealContent(cabinet(), 0);
    const link = { ref: `4${box.id}`, key: box.key };
    const url = new URL(boxLink('https://example.test', link));
    expect(url.pathname + url.search).toBe('/');
    expect(parseBoxHash(url.hash)).toEqual(link);
    expect(parseBoxHash(url.hash.slice(0, -3))).toBe('broken');
    expect(parseBoxHash('#cabinet')).toBeNull();
    expect(parseBoxHash('')).toBeNull();
  });

  it('opens at the start of the chosen day', () => {
    const time = dayToTime('2027-01-15');
    expect(new Date(time).getHours()).toBe(0);
    expect(timeToDay(time)).toBe('2027-01-15');
    expect(dayToTime('soon')).toBeNaN();
  });
});
