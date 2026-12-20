import { describe, expect, it } from 'vitest';
import {
  MAX_OBJECTS,
  addArtifact,
  blankMuseum,
  cleanMultiline,
  cleanText,
  createArtifact,
  isMuseum,
  moveArtifact,
  normalizeMuseum,
  objectDateLine,
  objectOrdinal,
  removeArtifact,
  storyParagraphs,
  suggestedIntro,
  updateArtifact,
  updateMuseumDetails
} from '../src/lib/museum';
import type { Artifact, ObjectDraft } from '../src/types';

const draft: ObjectDraft = {
  name: '  A button   from the blue coat ',
  dateLabel: '  c. 1960 ',
  place: ' Prague ',
  story: '  First line.  \n\n\n  Second line.  ',
  image: 'data:image/jpeg;base64,AAAA',
  imageAlt: '',
  palette: ['#112233', '#445566'],
  labels: [{ label: 'button', probability: 0.8 }]
};

function artifact(overrides: Partial<Artifact> = {}): Artifact {
  return {
    ...createArtifact(draft, 100),
    ...overrides
  };
}

describe('museum model', () => {
  it('cleans text without losing deliberate paragraph breaks', () => {
    expect(cleanText('  a   b  ')).toBe('a b');
    expect(cleanMultiline('a  \n\n\n\nb')).toBe('a\n\nb');
  });

  it('creates a normalized object from a draft', () => {
    const made = createArtifact(draft, 123);
    expect(made.name).toBe('A button from the blue coat');
    expect(made.dateLabel).toBe('c. 1960');
    expect(made.place).toBe('Prague');
    expect(made.story).toBe('First line.\n\nSecond line.');
    expect(made.imageAlt).toBe('A button from the blue coat');
    expect(made.createdAt).toBe(123);
  });

  it('rejects a nameless object and an object without a picture', () => {
    expect(() => createArtifact({ ...draft, name: '   ' })).toThrow('Give this object a name.');
    expect(() => createArtifact({ ...draft, image: '' })).toThrow('Add a photograph or scan first.');
  });

  it('starts a blank cabinet with a safe accent and no objects', () => {
    const museum = blankMuseum(77);
    expect(museum.objects).toEqual([]);
    expect(museum.accent).toBe('#b23a2b');
    expect(museum.createdAt).toBe(77);
    expect(suggestedIntro(0)).toBe('A museum is a place to begin.');
    expect(suggestedIntro(1)).toBe('One small thing, kept.');
    expect(suggestedIntro(5)).toContain('5 small things');
  });

  it('adds, updates, removes and moves objects while keeping ids stable', () => {
    let museum = blankMuseum(1);
    const one = artifact({ id: 'one', createdAt: 100 });
    const two = artifact({ id: 'two', createdAt: 101 });
    museum = addArtifact(museum, one, 2);
    museum = addArtifact(museum, two, 3);
    expect(museum.objects.map((item) => item.id)).toEqual(['one', 'two']);

    const edited = { ...one, name: 'Renamed' };
    museum = updateArtifact(museum, edited, 4);
    expect(museum.objects[0].name).toBe('Renamed');
    expect(museum.objects[0].createdAt).toBe(100);
    expect(museum.objects[0].updatedAt).toBe(4);

    museum = moveArtifact(museum, 'two', -1, 5);
    expect(museum.objects.map((item) => item.id)).toEqual(['two', 'one']);
    museum = moveArtifact(museum, 'two', -1, 6);
    expect(museum.objects.map((item) => item.id)).toEqual(['two', 'one']);
    museum = removeArtifact(museum, 'one', 7);
    expect(museum.objects.map((item) => item.id)).toEqual(['two']);
  });

  it('refuses an eighth object', () => {
    let museum = blankMuseum();
    for (let i = 0; i < MAX_OBJECTS; i += 1) {
      museum = addArtifact(museum, artifact({ id: `object-${i}` }));
    }
    expect(museum.objects).toHaveLength(MAX_OBJECTS);
    expect(() => addArtifact(museum, artifact({ id: 'too-many' }))).toThrow('Remove one to make room.');
    expect(museum.objects).toHaveLength(MAX_OBJECTS);
  });

  it('normalizes title, accent, subtitle and limits object count on load', () => {
    const raw = {
      ...blankMuseum(),
      title: '   ',
      accent: 'red',
      objects: [artifact(), artifact()],
      subtitle: '  A   cabinet  '
    };
    const normalized = normalizeMuseum(raw);
    expect(normalized.title).toBe('The Things I Keep');
    expect(normalized.accent).toBe('#b23a2b');
    expect(normalized.subtitle).toBe('A cabinet');
  });

  it('validates only objects with the expected shape', () => {
    expect(isMuseum(blankMuseum())).toBe(true);
    expect(isMuseum(null)).toBe(false);
    expect(isMuseum({ id: 'x', title: 'x', objects: [{}] })).toBe(false);
  });

  it('formats object labels and story paragraphs', () => {
    expect(objectOrdinal(0)).toBe('01');
    expect(objectOrdinal(8)).toBe('09');
    expect(objectDateLine('1960', 'Prague')).toBe('1960 · Prague');
    expect(objectDateLine('1960', '')).toBe('1960');
    expect(storyParagraphs('one\n\ntwo\n\n\nthree')).toEqual(['one', 'two', 'three']);
  });

  it('updates cover details without touching objects', () => {
    const museum = addArtifact(blankMuseum(1), artifact());
    const updated = updateMuseumDetails(museum, { title: 'A New Name', accent: '#123456' }, 9);
    expect(updated.title).toBe('A New Name');
    expect(updated.accent).toBe('#123456');
    expect(updated.objects).toHaveLength(1);
    expect(updated.updatedAt).toBe(9);
  });
});
