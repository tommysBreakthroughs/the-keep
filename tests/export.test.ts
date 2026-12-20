import { describe, expect, it } from 'vitest';
import { escapeHtml, museumToHtml } from '../src/lib/exportHtml';
import { addArtifact, blankMuseum, createArtifact, updateMuseumDetails } from '../src/lib/museum';
import type { Museum, ObjectDraft } from '../src/types';

function draft(overrides: Partial<ObjectDraft> = {}): ObjectDraft {
  return {
    name: 'A button',
    dateLabel: '1960',
    place: 'Prague',
    story: 'A small story.\n\nA second paragraph.',
    image: 'data:image/jpeg;base64,AAAA',
    imageAlt: 'A button on a table',
    palette: ['#112233'],
    labels: [{ label: 'button', probability: 0.9 }],
    ...overrides
  };
}

function museumWith(draftOverrides: Partial<ObjectDraft> = {}, details: Partial<Museum> = {}): Museum {
  const base = addArtifact(blankMuseum(1), createArtifact(draft(draftOverrides), 2), 3);
  return updateMuseumDetails({ ...base, ...details }, details, 4);
}

describe('self-contained catalogue export', () => {
  it('escapes HTML entities', () => {
    expect(escapeHtml(`<a href="x">& '`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp; &#39;');
  });

  it('renders the title, object, story, image and tags', () => {
    const html = museumToHtml(museumWith({}, { title: 'A Cabinet' }));
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('A Cabinet');
    expect(html).toContain('A button');
    expect(html).toContain('data:image/jpeg;base64,AAAA');
    expect(html).toContain('A small story.');
    expect(html).toContain('Object 01');
  });

  it('escapes untrusted text and refuses javascript links', () => {
    const museum = museumWith(
      { name: '<script>alert(1)</script>', story: '<img src=x onerror=alert(1)>' },
      { title: '</h1><script>alert(2)</script>' }
    );
    museum.objects[0].source = { url: 'javascript:alert(1)', institution: '<b>Museum</b>' };
    const html = museumToHtml(museum);
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('javascript:alert');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Museum&lt;/b&gt;');
  });

  it('embeds a voice note only when present', () => {
    const without = museumToHtml(museumWith());
    expect(without).not.toContain('<audio controls');
    const withAudio = museumToHtml(
      museumWith({
        audio: { dataUrl: 'data:audio/webm;base64,AAAA', mimeType: 'audio/webm', durationSeconds: 4 }
      })
    );
    expect(withAudio).toContain('<audio controls');
    expect(withAudio).toContain('data:audio/webm;base64,AAAA');
  });

  it('uses a safe accent and prints one object per row', () => {
    const html = museumToHtml(museumWith({}, { accent: 'red; } body { display:none }' }));
    expect(html).toContain('--accent: #b23a2b');
    expect(html).not.toContain('display:none }');
    expect(html).toContain('@media print');
  });
});
