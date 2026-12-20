import type { Artifact, AudioNote, Museum } from '../types';
import { shrinkDataUrl } from './image';
import {
  MAX_DATE,
  MAX_NAME,
  MAX_OBJECTS,
  MAX_PLACE,
  MAX_STORY,
  cleanMultiline,
  cleanText,
  isMuseum,
  normalizeMuseum,
  uid
} from './museum';
import { inlineMuseumForExport } from './exportHtml';

/**
 * A sealed box is a cabinet that was compressed and encrypted in this browser.
 * The shelf on AWS gets the bytes. The key only ever exists in the link, after
 * the "#", which browsers do not send to any server.
 *
 * Layout: "KEEP1" | 12-byte nonce | AES-256-GCM ciphertext of gzipped JSON
 * The box id and its opening date are authenticated with the content, so a box
 * whose date was changed on the shelf no longer opens.
 */
const MAGIC = new TextEncoder().encode('KEEP1');
const NONCE_BYTES = 12;
const MAX_UNPACKED_BYTES = 40 * 1024 * 1024;

export const MAX_BOX_BYTES = 4 * 1024 * 1024;
export const MAX_MESSAGE = 280;
export const MAX_WAIT_DAYS = 90;

type Bytes = Uint8Array<ArrayBuffer>;

export type BoxContent = { museum: Museum; message: string; sealedAt: number };
export type SealedBox = { id: string; key: string; bytes: Bytes };
export type BoxLink = { ref: string; key: string };

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(value: string): Bytes {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function randomToken(bytes: number): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function hashToken(token: string): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}

async function pipe(bytes: Bytes, transform: CompressionStream | DecompressionStream, limit = Infinity): Promise<Bytes> {
  const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error('This box is larger than a cabinet can be.');
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
}

function label(id: string, opensAt: number): Bytes {
  return new TextEncoder().encode(`KEEP1|${id}|${opensAt}`);
}

export async function sealContent(content: BoxContent, opensAt: number): Promise<SealedBox> {
  const id = randomToken(16);
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const packed = await pipe(new TextEncoder().encode(JSON.stringify({ v: 1, ...content })), new CompressionStream('gzip'));
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: label(id, opensAt) }, key, packed)
  );
  const bytes = new Uint8Array(MAGIC.length + NONCE_BYTES + cipher.length);
  bytes.set(MAGIC, 0);
  bytes.set(nonce, MAGIC.length);
  bytes.set(cipher, MAGIC.length + NONCE_BYTES);
  return { id, key: toBase64Url(rawKey), bytes };
}

export async function openContent(bytes: Bytes, link: BoxLink, opensAt: number): Promise<BoxContent> {
  if (bytes.length < MAGIC.length + NONCE_BYTES || MAGIC.some((byte, index) => bytes[index] !== byte)) {
    throw new Error('This is not a sealed box.');
  }
  const nonce = bytes.slice(MAGIC.length, MAGIC.length + NONCE_BYTES);
  const key = await crypto.subtle.importKey('raw', fromBase64Url(link.key), 'AES-GCM', false, ['decrypt']);
  const packed = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: nonce, additionalData: label(link.ref.slice(1), opensAt) },
      key,
      bytes.slice(MAGIC.length + NONCE_BYTES)
    )
  );
  const text = new TextDecoder().decode(await pipe(packed, new DecompressionStream('gzip'), MAX_UNPACKED_BYTES));
  const content = readContent(JSON.parse(text));
  if (!content) throw new Error('There is no cabinet in this box.');
  return content;
}

/** Whoever holds a link can be sent anything, so a box is read as untrusted input. */
export function readContent(value: unknown): BoxContent | null {
  if (!value || typeof value !== 'object') return null;
  const { museum, message, sealedAt } = value as Partial<BoxContent>;
  const safe = safeMuseum(museum);
  if (!safe) return null;
  return {
    museum: safe,
    message: typeof message === 'string' ? cleanMultiline(message).slice(0, MAX_MESSAGE) : '',
    sealedAt: safeTime(sealedAt)
  };
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const safeTime = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : Date.now());

function safeAudio(value: unknown): AudioNote | undefined {
  const note = value as Partial<AudioNote> | undefined;
  if (!note || !/^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.,+-]+)*;base64,[A-Za-z0-9+/]+=*$/i.test(text(note.dataUrl))) return undefined;
  return {
    dataUrl: text(note.dataUrl),
    mimeType: text(note.mimeType).slice(0, 60),
    durationSeconds: typeof note.durationSeconds === 'number' && Number.isFinite(note.durationSeconds) ? note.durationSeconds : 0
  };
}

function safeArtifact(item: Artifact): Artifact | null {
  // Only embedded pictures: a remote address would tell its owner who opened the box.
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(item.image)) return null;
  const source = item.source && typeof item.source === 'object' ? item.source : undefined;
  return {
    id: uid('artifact'),
    name: cleanText(item.name).slice(0, MAX_NAME) || 'Untitled',
    dateLabel: cleanText(text(item.dateLabel)).slice(0, MAX_DATE),
    place: cleanText(text(item.place)).slice(0, MAX_PLACE),
    story: cleanMultiline(item.story).slice(0, MAX_STORY),
    image: item.image,
    imageAlt: cleanText(text(item.imageAlt)).slice(0, 180),
    palette: Array.isArray(item.palette)
      ? item.palette.filter((color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)).slice(0, 5)
      : [],
    labels: [],
    audio: safeAudio(item.audio),
    source: source
      ? {
          institution: text(source.institution).slice(0, 160),
          title: text(source.title).slice(0, 160),
          credit: text(source.credit).slice(0, 200),
          url: /^https?:\/\//i.test(text(source.url)) ? text(source.url).slice(0, 400) : undefined
        }
      : undefined,
    example: item.example === true,
    createdAt: safeTime(item.createdAt),
    updatedAt: safeTime(item.updatedAt)
  };
}

function safeMuseum(value: unknown): Museum | null {
  if (!isMuseum(value)) return null;
  const objects = value.objects.slice(0, MAX_OBJECTS).map(safeArtifact).filter((item): item is Artifact => item !== null);
  return normalizeMuseum({
    id: uid('museum'),
    title: value.title,
    subtitle: text(value.subtitle),
    intro: text(value.intro),
    curatorNote: text(value.curatorNote),
    accent: text(value.accent),
    objects,
    createdAt: safeTime(value.createdAt),
    updatedAt: safeTime(value.updatedAt)
  });
}

/** Pictures are made a little smaller for the trip, and smaller again only if the box would not fit. */
export async function sealMuseum(
  museum: Museum,
  options: { opensAt: number; message: string; includeVoice: boolean }
): Promise<SealedBox> {
  const inlined = await inlineMuseumForExport(museum);
  const content = { message: cleanMultiline(options.message).slice(0, MAX_MESSAGE), sealedAt: Date.now() };
  for (const [edge, quality] of [[1400, 0.8], [1000, 0.72]] as const) {
    const objects = await Promise.all(
      inlined.objects.map(async (item) => ({
        ...item,
        image: await shrinkDataUrl(item.image, edge, quality),
        audio: options.includeVoice ? item.audio : undefined,
        labels: []
      }))
    );
    const box = await sealContent({ ...content, museum: { ...inlined, objects } }, options.opensAt);
    if (box.bytes.length <= MAX_BOX_BYTES) return box;
  }
  throw new Error(
    options.includeVoice
      ? 'This cabinet is too large for one box. Leave the voice notes out, or download the HTML file instead.'
      : 'This cabinet is too large for one box. Download the HTML file instead.'
  );
}

export function boxLink(origin: string, link: BoxLink): string {
  return `${origin}/#box=${link.ref}.${link.key}`;
}

/** null: not a box link. 'broken': a box link with a part missing. */
export function parseBoxHash(hash: string): BoxLink | 'broken' | null {
  if (!hash.startsWith('#box=')) return null;
  const match = /^#box=([1-4][A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(hash);
  return match ? { ref: match[1], key: match[2] } : 'broken';
}

/** The start of the chosen day, in the time zone of the person who seals the box. */
export function dayToTime(day: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return NaN;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
}

export function timeToDay(time: number): string {
  const date = new Date(time);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
