// The shelf for sealed boxes. It stores bytes it cannot read and hands them
// back only after the date written on the outside of the box.
import { createHash, timingSafeEqual } from 'node:crypto';

const DAY = 24 * 60 * 60 * 1000;

export const MAX_BOX_BYTES = 4 * 1024 * 1024;
export const MIN_BOX_BYTES = 40;
export const MAX_WAIT_DAYS = 90;
export const KEEP_AFTER_OPENING_DAYS = 30;
/** Storage classes by lifetime. Each one is a key prefix with its own S3 Lifecycle rule. */
export const SHELVES = { 1: 30, 2: 60, 3: 90, 4: 120 };

const MAGIC = Buffer.from('KEEP1');
const ID = /^[A-Za-z0-9_-]{22}$/;
const REF = /^([1-4])([A-Za-z0-9_-]{22})$/;
const HASH = /^[A-Za-z0-9_-]{43}$/;

/**
 * @typedef {{ opensAt: number, createdAt: number, keptUntil: number, destroyHash: string, size: number }} Label
 * @typedef {{
 *   count: () => Promise<number>,
 *   put: (key: string, body: Buffer, label: Label) => Promise<boolean>,
 *   head: (key: string) => Promise<Label | null>,
 *   get: (key: string) => Promise<Buffer | null>,
 *   remove: (key: string) => Promise<void>
 * }} Store
 */

/** Picks the shelf whose S3 Lifecycle rule keeps the box at least 30 days after it opens. */
export function shelfFor(/** @type {number} */ opensAt, /** @type {number} */ now) {
  const wait = Math.max(0, opensAt - now) / DAY;
  const days = wait + KEEP_AFTER_OPENING_DAYS;
  const shelf = Object.entries(SHELVES).find(([, lifetime]) => days <= lifetime);
  return shelf ? { shelf: shelf[0], days: shelf[1] } : null;
}

export function keyFor(/** @type {string} */ ref) {
  const match = REF.exec(ref);
  if (!match) return null;
  const days = SHELVES[/** @type {'1'|'2'|'3'|'4'} */ (match[1])];
  return `boxes/${String(days).padStart(3, '0')}/${match[2]}`;
}

export function hashToken(/** @type {string} */ token) {
  return createHash('sha256').update(token).digest('base64url');
}

function sameHash(/** @type {string} */ a, /** @type {string} */ b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

class Refusal extends Error {
  constructor(/** @type {number} */ status, /** @type {string} */ code, /** @type {Record<string, unknown>} */ detail = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

/** @returns {Promise<Buffer>} */
function readBody(/** @type {import('node:http').IncomingMessage} */ request) {
  return new Promise((resolve, reject) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let refused = false;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BOX_BYTES) {
        // Keep draining so the sender gets the answer instead of a reset connection.
        if (!refused) reject(new Refusal(413, 'too-large', { maxBytes: MAX_BOX_BYTES }));
        refused = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

function send(/** @type {import('node:http').ServerResponse} */ response, /** @type {number} */ status, /** @type {unknown} */ body) {
  const bytes = Buffer.isBuffer(body);
  const payload = bytes ? body : body === null ? '' : JSON.stringify(body);
  response.writeHead(status, {
    'content-type': bytes ? 'application/octet-stream' : 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    // The date check would be worthless if an edge cache could answer for us.
    'cache-control': 'no-store',
    'content-security-policy': "default-src 'none'",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff'
  });
  response.end(payload);
}

/**
 * @param {{ store: Store | null, now?: () => number, maxBoxes?: number, maxSealsPerHour?: number }} options
 */
export function createBoxHandler({ store, now = Date.now, maxBoxes = 500, maxSealsPerHour = 60 }) {
  /** @type {number[]} */
  let recentSeals = [];

  function requireStore() {
    if (!store) throw new Refusal(503, 'shelf-off');
    return store;
  }

  async function findBox(/** @type {string} */ ref) {
    const shelf = requireStore();
    const key = keyFor(ref);
    if (!key) throw new Refusal(404, 'gone');
    const label = await shelf.head(key);
    if (!label || label.keptUntil <= now()) throw new Refusal(404, 'gone');
    return { shelf, key, label };
  }

  async function seal(/** @type {import('node:http').IncomingMessage} */ request, /** @type {string} */ id) {
    const shelf = requireStore();
    if (!ID.test(id)) throw new Refusal(400, 'bad-id');
    const opensAt = Number(request.headers['x-keep-opens-at'] ?? NaN);
    const destroyHash = String(request.headers['x-keep-destroy-hash'] ?? '');
    if (!Number.isSafeInteger(opensAt) || opensAt < 0) throw new Refusal(400, 'bad-date');
    if (!HASH.test(destroyHash)) throw new Refusal(400, 'bad-destroy-hash');
    const createdAt = now();
    if (opensAt > createdAt + MAX_WAIT_DAYS * DAY) throw new Refusal(400, 'too-far', { maxDays: MAX_WAIT_DAYS });

    const body = await readBody(request);
    if (body.length < MIN_BOX_BYTES || !body.subarray(0, MAGIC.length).equals(MAGIC)) throw new Refusal(400, 'not-a-box');

    recentSeals = recentSeals.filter((time) => time > createdAt - 60 * 60 * 1000);
    if (recentSeals.length >= maxSealsPerHour) throw new Refusal(429, 'too-many');
    if ((await shelf.count()) >= maxBoxes) throw new Refusal(507, 'shelf-full');

    const place = shelfFor(opensAt, createdAt);
    if (!place) throw new Refusal(400, 'too-far', { maxDays: MAX_WAIT_DAYS });
    const ref = `${place.shelf}${id}`;
    const keptUntil = createdAt + place.days * DAY;
    const stored = await shelf.put(/** @type {string} */ (keyFor(ref)), body, {
      opensAt, createdAt, keptUntil, destroyHash, size: body.length
    });
    if (!stored) throw new Refusal(409, 'taken');
    recentSeals.push(createdAt);
    return { ref, opensAt, keptUntil, size: body.length };
  }

  /** @param {import('node:http').IncomingMessage} request @param {import('node:http').ServerResponse} response */
  return async function handle(request, response) {
    try {
      const { pathname } = new URL(request.url ?? '/', 'http://shelf.local');
      const match = /^\/api\/boxes\/([^/]+)(\/label)?$/.exec(pathname);
      if (!match) throw new Refusal(404, 'not-found');
      const [, id, label] = match;

      if (request.method !== 'GET') {
        const site = request.headers['sec-fetch-site'];
        if (site && site !== 'same-origin') throw new Refusal(403, 'other-site');
      }

      if (request.method === 'PUT' && !label) return send(response, 201, await seal(request, id));

      if (request.method === 'GET') {
        const box = await findBox(id);
        const open = box.label.opensAt <= now();
        const outside = { opensAt: box.label.opensAt, keptUntil: box.label.keptUntil, size: box.label.size, open, now: now() };
        if (label) return send(response, 200, outside);
        if (!open) return send(response, 423, { error: 'sealed', ...outside });
        const bytes = await box.shelf.get(box.key);
        if (!bytes) throw new Refusal(404, 'gone');
        return send(response, 200, bytes);
      }

      if (request.method === 'DELETE' && !label) {
        const box = await findBox(id);
        if (!sameHash(hashToken(String(request.headers['x-keep-destroy-token'] ?? '')), box.label.destroyHash)) {
          throw new Refusal(403, 'not-yours');
        }
        await box.shelf.remove(box.key);
        return send(response, 204, null);
      }

      throw new Refusal(405, 'method');
    } catch (caught) {
      if (caught instanceof Refusal) return send(response, caught.status, { error: caught.code, ...caught.detail });
      // Never log the request: the reference is enough to fetch an opened box.
      console.error('shelf error:', caught instanceof Error ? caught.name : 'unknown');
      return send(response, 500, { error: 'shelf-error' });
    }
  };
}
