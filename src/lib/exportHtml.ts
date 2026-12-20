import type { Artifact, Museum } from '../types';
import { formatDate } from './format';
import { inlineImageSource } from './image';
import { objectDateLine, objectOrdinal, storyParagraphs } from './museum';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/\n/g, ' ');
}

function safeHref(value: string): string {
  return /^https?:\/\//i.test(value) ? value : '';
}

function renderArtifact(artifact: Artifact, index: number): string {
  const meta = objectDateLine(artifact.dateLabel, artifact.place);
  const paragraphs = storyParagraphs(artifact.story)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br />')}</p>`)
    .join('\n');
  const audio = artifact.audio?.dataUrl
    ? `<audio controls preload="none" src="${escapeAttr(artifact.audio.dataUrl)}">Your browser cannot play this voice note.</audio>`
    : '';
  const source = artifact.source
    ? `<p class="source">${escapeHtml(artifact.source.institution || '')}${artifact.source.title ? ` · ${escapeHtml(artifact.source.title)}` : ''}${artifact.source.credit ? `<br />${escapeHtml(artifact.source.credit)}` : ''}</p>`
    : '';
  const link = artifact.source?.url && safeHref(artifact.source.url)
    ? `<p class="source"><a href="${escapeAttr(artifact.source.url)}">View the record</a></p>`
    : '';
  return `
  <article class="object ${index % 2 ? 'reverse' : ''}">
    <figure class="mat" style="--c1: ${artifact.palette[0] || '#e7ddcc'}; --c2: ${artifact.palette[1] || '#c9bca7'}; --c3: ${artifact.palette[2] || '#9f9078'};">
      <img src="${escapeAttr(artifact.image)}" alt="${escapeAttr(artifact.imageAlt)}" />
    </figure>
    <div class="label">
      <div class="eyebrow"><span>Object ${objectOrdinal(index)}</span>${artifact.example ? '<span class="example">Example story</span>' : ''}</div>
      <h2>${escapeHtml(artifact.name)}</h2>
      ${meta ? `<p class="meta">${escapeHtml(meta)}</p>` : ''}
      <div class="story">${paragraphs || '<p class="empty">A story has not been added yet.</p>'}</div>
      ${audio ? `<div class="audio">${audio}</div>` : ''}
      ${source}${link}
    </div>
  </article>`;
}

export function museumToHtml(museum: Museum): string {
  const objects = museum.objects.map(renderArtifact).join('\n');
  const count = museum.objects.length;
  const note = museum.curatorNote
    ? `<section class="note"><p class="kicker">A note from the keeper</p><p>${escapeHtml(museum.curatorNote).replace(/\n/g, '<br />')}</p></section>`
    : '';
  const intro = museum.intro ? `<p class="intro">${escapeHtml(museum.intro).replace(/\n/g, '<br />')}</p>` : '';
  const title = escapeHtml(museum.title);
  const accent = /^#[0-9a-f]{6}$/i.test(museum.accent) ? museum.accent : '#b23a2b';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} — The Keep</title>
<meta name="description" content="A small, private museum of things worth keeping." />
<style>
  :root { --paper: #f4efe6; --paper-2: #ebe3d5; --ink: #1c1916; --muted: #6f6558; --line: rgba(28,25,22,.16); --accent: ${accent}; }
  * { box-sizing: border-box; }
  html { background: var(--paper); }
  body { margin: 0; color: var(--ink); background: var(--paper); font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; line-height: 1.6; }
  a { color: inherit; }
  .wrap { width: min(1080px, calc(100% - 40px)); margin: 0 auto; }
  header { padding: 36px 0 0; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
  .wordmark { display: inline-flex; align-items: center; gap: 12px; text-decoration: none; }
  .mark { width: 34px; height: 42px; border: 1.5px solid var(--ink); border-radius: 18px 18px 3px 3px; display: grid; place-items: center; }
  .mark i { width: 8px; height: 8px; background: var(--accent); border-radius: 50%; display: block; }
  .wordmark b { font-family: Georgia, 'Times New Roman', serif; font-size: 21px; font-weight: 500; letter-spacing: -.02em; }
  .print { border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: 10px 16px; font: inherit; cursor: pointer; }
  .cover { padding: 110px 0 74px; border-bottom: 1px solid var(--line); }
  .eyebrow { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .16em; font-weight: 650; }
  .eyebrow .example { border: 1px solid var(--line); border-radius: 999px; padding: 2px 8px; letter-spacing: .08em; font-size: 10px; }
  h1 { font-family: Georgia, 'Times New Roman', serif; font-weight: 400; font-size: clamp(52px, 9vw, 122px); letter-spacing: -.055em; line-height: .94; margin: 22px 0 26px; max-width: 920px; }
  .subtitle { font-family: Georgia, 'Times New Roman', serif; font-size: clamp(20px, 2.3vw, 30px); font-style: italic; color: var(--muted); margin: 0 0 24px; }
  .intro { max-width: 710px; font-size: 18px; margin: 0; }
  .count { display: flex; align-items: baseline; gap: 12px; margin-top: 48px; }
  .count strong { font-family: Georgia, 'Times New Roman', serif; font-size: 44px; font-weight: 400; line-height: 1; }
  .count span { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .14em; }
  .note { padding: 56px 0; border-bottom: 1px solid var(--line); display: grid; grid-template-columns: 200px 1fr; gap: 30px; }
  .kicker { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .16em; font-weight: 650; margin: 0; }
  .note p:last-child { margin: 0; max-width: 700px; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(22px, 2.6vw, 31px); line-height: 1.35; letter-spacing: -.015em; }
  .objects { display: grid; gap: 0; }
  .object { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr); gap: clamp(30px, 7vw, 88px); align-items: center; padding: clamp(58px, 9vw, 112px) 0; border-bottom: 1px solid var(--line); }
  .object.reverse .mat { order: 2; }
  .object.reverse .label { order: 1; }
  .mat { margin: 0; aspect-ratio: 1 / 1.08; padding: clamp(18px, 3vw, 46px); border-radius: 2px; display: grid; place-items: center; background: radial-gradient(circle at 50% 40%, var(--c1), var(--c2) 58%, var(--c3)); }
  .mat img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; filter: drop-shadow(0 18px 24px rgba(28,25,22,.16)); }
  .label h2 { font-family: Georgia, 'Times New Roman', serif; font-weight: 400; font-size: clamp(32px, 4.3vw, 58px); line-height: 1; letter-spacing: -.035em; margin: 14px 0 10px; }
  .meta { color: var(--muted); font-size: 13px; margin: 0 0 24px; }
  .story p { font-size: 17px; margin: 0 0 16px; }
  .story p:last-child { margin-bottom: 0; }
  .empty { color: var(--muted); font-style: italic; }
  .audio { margin-top: 24px; }
  audio { width: 100%; max-width: 360px; }
  .tags { color: var(--muted); font-size: 12px; margin: 24px 0 0; letter-spacing: .02em; }
  .source { color: var(--muted); font-size: 11px; line-height: 1.5; margin: 24px 0 0; }
  .source a { text-decoration: underline; text-underline-offset: 2px; }
  footer { padding: 44px 0 58px; display: flex; justify-content: space-between; gap: 20px; color: var(--muted); font-size: 12px; }
  footer b { font-weight: 600; color: var(--ink); }
  @media (max-width: 760px) {
    .wrap { width: min(100% - 28px, 620px); }
    .cover { padding: 68px 0 50px; }
    .note { grid-template-columns: 1fr; gap: 12px; }
    .object { grid-template-columns: 1fr; gap: 28px; }
    .object.reverse .mat, .object.reverse .label { order: initial; }
    .mat { aspect-ratio: 1 / .88; }
    footer { flex-direction: column; }
  }
  @media print {
    @page { size: A4; margin: 18mm; }
    body { background: white; }
    .wrap { width: 100%; }
    header { padding-top: 0; }
    .print { display: none; }
    .cover { padding: 30mm 0 20mm; }
    h1 { font-size: 58pt; }
    .object { break-inside: avoid; padding: 18mm 0; }
    .object .mat { background: white; padding: 6mm; aspect-ratio: auto; }
    .object .mat img { max-height: 95mm; }
    .note { break-inside: avoid; }
    footer { padding-bottom: 0; }
  }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="wordmark" href="#"><span class="mark"><i></i></span><b>The Keep</b></a>
      <button class="print" onclick="window.print()">Print this cabinet</button>
    </header>
    <main>
      <section class="cover">
        <div class="eyebrow"><span>Private museum</span><span>${formatDate(museum.updatedAt || museum.createdAt || Date.now())}</span></div>
        <h1>${title}</h1>
        ${museum.subtitle ? `<p class="subtitle">${escapeHtml(museum.subtitle)}</p>` : ''}
        ${intro}
        <div class="count"><strong>${String(count).padStart(2, '0')}</strong><span>${count === 1 ? 'object' : 'objects'}</span></div>
      </section>
      ${note}
      <section class="objects" aria-label="Objects in this cabinet">${objects || '<p class="intro">This cabinet is empty.</p>'}</section>
    </main>
    <footer>
      <span><b>The Keep</b> — a private museum of small things.</span>
      <span>This file is self-contained. Nothing leaves it.</span>
    </footer>
  </div>
</body>
</html>`;
}

export async function inlineMuseumForExport(museum: Museum): Promise<Museum> {
  const objects = await Promise.all(
    museum.objects.map(async (artifact) => ({
      ...artifact,
      image: await inlineImageSource(artifact.image)
    }))
  );
  return { ...museum, objects };
}

export async function prepareMuseumHtml(museum: Museum): Promise<string> {
  return museumToHtml(await inlineMuseumForExport(museum));
}
