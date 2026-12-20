import { beforeEach, describe, expect, it } from 'vitest';
import { clearMuseum, loadMuseum, saveMuseum } from '../src/lib/storage';
import { addArtifact, blankMuseum, createArtifact } from '../src/lib/museum';
import type { ObjectDraft } from '../src/types';

const draft: ObjectDraft = {
  name: 'A button',
  dateLabel: '1960',
  place: 'Prague',
  story: 'A story.',
  image: 'data:image/jpeg;base64,AAAA',
  imageAlt: '',
  palette: [],
  labels: []
};

describe('local cabinet storage', () => {
  beforeEach(async () => {
    await clearMuseum();
  });

  it('returns null when there is no saved cabinet', async () => {
    await expect(loadMuseum()).resolves.toBeNull();
  });

  it('round-trips a cabinet and its objects through IndexedDB', async () => {
    const museum = addArtifact(blankMuseum(10), createArtifact(draft, 11), 12);
    await saveMuseum(museum);
    const loaded = await loadMuseum();
    expect(loaded?.id).toBe(museum.id);
    expect(loaded?.objects).toHaveLength(1);
    expect(loaded?.objects[0].name).toBe('A button');
    expect(loaded?.objects[0].story).toBe('A story.');
  });

  it('clears only the saved cabinet', async () => {
    await saveMuseum(blankMuseum(1));
    await clearMuseum();
    await expect(loadMuseum()).resolves.toBeNull();
  });
});
