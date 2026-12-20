import type { Artifact, Museum, ObjectDraft } from '../types';

export const MAX_OBJECTS = 7;
export const MAX_NAME = 80;
export const MAX_STORY = 900;
export const MAX_DATE = 60;
export const MAX_PLACE = 80;
export const MAX_INTRO = 420;
export const MAX_CURATOR_NOTE = 600;
export const MAX_TITLE = 70;
export const MAX_SUBTITLE = 90;

export const CURATOR_PROMPTS = [
  'Who first put this in your hands?',
  'What would be lost if this disappeared?',
  'Does it have a sound, a weight, a smell?',
  'What did you argue about, or laugh about, because of it?',
  'Where has it lived? Where did it move with you?',
  'What were you going to do with it, and never did?',
  'What does it make you remember that is not visible here?'
];

export function cleanText(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

export function cleanMultiline(input: string): string {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function uid(prefix = 'obj'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function blankMuseum(now = Date.now()): Museum {
  return {
    id: uid('museum'),
    title: 'The Things I Keep',
    subtitle: 'A private museum of what I keep',
    intro: '',
    curatorNote: '',
    accent: '#b23a2b',
    objects: [],
    createdAt: now,
    updatedAt: now
  };
}

export function suggestedIntro(count: number): string {
  if (count === 0) return 'A museum is a place to begin.';
  if (count === 1) return 'One small thing, kept.';
  return `${count} small things, kept for reasons that are not small at all.`;
}

export function createArtifact(draft: ObjectDraft, now = Date.now()): Artifact {
  const name = cleanText(draft.name).slice(0, MAX_NAME);
  if (!name) throw new Error('Give this object a name.');
  if (!draft.image) throw new Error('Add a photograph or scan first.');
  return {
    id: uid('artifact'),
    name,
    dateLabel: cleanText(draft.dateLabel).slice(0, MAX_DATE),
    place: cleanText(draft.place).slice(0, MAX_PLACE),
    story: cleanMultiline(draft.story).slice(0, MAX_STORY),
    image: draft.image,
    imageAlt: cleanText(draft.imageAlt || name).slice(0, 180),
    palette: draft.palette.slice(0, 5),
    labels: draft.labels.slice(0, 5),
    audio: draft.audio,
    createdAt: now,
    updatedAt: now
  };
}

export function addArtifact(museum: Museum, artifact: Artifact, now = Date.now()): Museum {
  if (museum.objects.length >= MAX_OBJECTS) {
    throw new Error(`A cabinet holds at most ${MAX_OBJECTS} objects. Remove one to make room.`);
  }
  return normalizeMuseum({ ...museum, objects: [...museum.objects, artifact], updatedAt: now });
}

export function updateArtifact(museum: Museum, artifact: Artifact, now = Date.now()): Museum {
  const exists = museum.objects.some((item) => item.id === artifact.id);
  if (!exists) throw new Error('That object is no longer in the cabinet.');
  return normalizeMuseum({
    ...museum,
    objects: museum.objects.map((item) => (item.id === artifact.id ? { ...artifact, updatedAt: now } : item)),
    updatedAt: now
  });
}

export function removeArtifact(museum: Museum, id: string, now = Date.now()): Museum {
  return normalizeMuseum({
    ...museum,
    objects: museum.objects.filter((item) => item.id !== id),
    updatedAt: now
  });
}

export function moveArtifact(museum: Museum, id: string, direction: -1 | 1, now = Date.now()): Museum {
  const index = museum.objects.findIndex((item) => item.id === id);
  if (index < 0) return museum;
  const target = index + direction;
  if (target < 0 || target >= museum.objects.length) return museum;
  const objects = [...museum.objects];
  [objects[index], objects[target]] = [objects[target], objects[index]];
  return normalizeMuseum({ ...museum, objects, updatedAt: now });
}

export function updateMuseumDetails(
  museum: Museum,
  details: Partial<Pick<Museum, 'title' | 'subtitle' | 'intro' | 'curatorNote' | 'accent'>>,
  now = Date.now()
): Museum {
  return normalizeMuseum({
    ...museum,
    ...details,
    updatedAt: now
  });
}

export function normalizeMuseum(museum: Museum): Museum {
  return {
    ...museum,
    title: cleanText(museum.title).slice(0, MAX_TITLE) || 'The Things I Keep',
    subtitle: cleanText(museum.subtitle).slice(0, MAX_SUBTITLE),
    intro: cleanMultiline(museum.intro).slice(0, MAX_INTRO),
    curatorNote: cleanMultiline(museum.curatorNote).slice(0, MAX_CURATOR_NOTE),
    accent: /^#[0-9a-fA-F]{6}$/.test(museum.accent) ? museum.accent : '#b23a2b',
    objects: museum.objects.slice(0, MAX_OBJECTS)
  };
}

export function isMuseum(value: unknown): value is Museum {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Museum>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.objects) &&
    candidate.objects.every(
      (item) =>
        !!item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.image === 'string' &&
        typeof item.story === 'string'
    )
  );
}

export function objectOrdinal(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function objectDateLine(dateLabel: string, place: string): string {
  return [dateLabel, place].filter(Boolean).join(' · ');
}

export function storyParagraphs(story: string): string[] {
  return story
    .split(/\n\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function createSharePoster(artifact: Artifact): string {
  const meta = objectDateLine(artifact.dateLabel, artifact.place);
  return [artifact.name, meta, artifact.story].filter(Boolean).join(' — ');
}

export function wordCount(museum: Museum): number {
  const source = [museum.intro, museum.curatorNote, ...museum.objects.map((item) => item.story)].join(' ');
  return source.split(/\s+/).filter(Boolean).length;
}
