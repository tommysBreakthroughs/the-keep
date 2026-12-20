import type { BoxLink, SealedBox } from './box';

/** What anybody can read on the outside of a box, AWS included. */
export type BoxLabel = { opensAt: number; keptUntil: number; size: number; open: boolean; now: number };
export type ShelvedBox = { ref: string; opensAt: number; keptUntil: number; size: number };

export class ShelfError extends Error {
  code: string;
  detail: Record<string, unknown>;
  constructor(code: string, detail: Record<string, unknown> = {}) {
    super(MESSAGES[code] ?? 'The shelf did not answer as expected. Please try again.');
    this.code = code;
    this.detail = detail;
  }
}

const MESSAGES: Record<string, string> = {
  offline: 'The shelf could not be reached. Check the connection and try again.',
  gone: 'This box is gone. It was destroyed, or its time ran out.',
  sealed: 'This box is still sealed.',
  'shelf-off': 'Sealing is switched off on this server. The HTML download still works.',
  'shelf-full': 'The shelf is full at the moment. Please try again another day, or download the HTML file.',
  'too-many': 'Too many boxes were sealed in the last hour. Please try again later.',
  'too-large': 'This cabinet is too large for one box.',
  'too-far': 'That date is too far away. Pick one in the next 90 days.',
  'not-yours': 'Only the browser that sealed this box can destroy it.'
};

async function call(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', ...init });
  } catch {
    throw new ShelfError('offline');
  }
  const type = response.headers.get('content-type') ?? '';
  if (response.ok) {
    // A host without the server answers with the app's own page.
    if (type.includes('text/html')) throw new ShelfError('shelf-off');
    return response;
  }
  const detail: Record<string, unknown> = type.includes('json') ? await response.json().catch(() => ({})) : {};
  throw new ShelfError(typeof detail.error === 'string' ? detail.error : 'unexpected', detail);
}

export async function shelve(box: SealedBox, opensAt: number, destroyHash: string): Promise<ShelvedBox> {
  const response = await call(`/api/boxes/${box.id}`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/octet-stream',
      'x-keep-opens-at': String(opensAt),
      'x-keep-destroy-hash': destroyHash
    },
    body: box.bytes
  });
  return (await response.json()) as ShelvedBox;
}

export async function readLabel(link: BoxLink): Promise<BoxLabel> {
  return (await (await call(`/api/boxes/${link.ref}/label`)).json()) as BoxLabel;
}

export async function fetchBox(link: BoxLink): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await (await call(`/api/boxes/${link.ref}`)).arrayBuffer());
}

export async function destroyBox(ref: string, destroyToken: string): Promise<void> {
  try {
    await call(`/api/boxes/${ref}`, { method: 'DELETE', headers: { 'x-keep-destroy-token': destroyToken } });
  } catch (caught) {
    if (caught instanceof ShelfError && caught.code === 'gone') return;
    throw caught;
  }
}
