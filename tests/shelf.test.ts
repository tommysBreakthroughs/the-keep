// @vitest-environment node
import { createServer, request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomBytes } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_BOX_BYTES, createBoxHandler, hashToken, keyFor, shelfFor, type Store } from '../server/boxes.mjs';
import { createMemoryStore } from '../server/store-memory.mjs';
import { createS3Store } from '../server/store-s3.mjs';

const DAY = 86_400_000;
const START = Date.UTC(2027, 0, 1, 12);
const token = 'a-token-only-the-sender-has';

let server: Server | undefined;
afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));

async function shelf(options: Partial<Parameters<typeof createBoxHandler>[0]> = {}) {
  const clock = { now: START };
  server = createServer(createBoxHandler({ store: createMemoryStore(), now: () => clock.now, ...options }));
  await new Promise<void>((done) => server!.listen(0, '127.0.0.1', done));
  const { port } = server!.address() as AddressInfo;
  const call = (method: string, path: string, headers: Record<string, string> = {}, body?: Buffer) =>
    new Promise<{ status: number; headers: Record<string, unknown>; bytes: Buffer; json: any }>((resolve, reject) => {
      const out = httpRequest({ host: '127.0.0.1', port, method, path, headers: { ...headers, ...(body ? { 'content-length': String(body.length) } : {}) } }, (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const bytes = Buffer.concat(chunks);
          const json = String(response.headers['content-type']).includes('json') && bytes.length ? JSON.parse(bytes.toString()) : null;
          resolve({ status: response.statusCode ?? 0, headers: response.headers, bytes, json });
        });
      });
      out.on('error', reject);
      out.end(body);
    });
  const seal = (opensAt = 0, body = aBox(), id = newId(), headers: Record<string, string> = {}) =>
    call('PUT', `/api/boxes/${id}`, { 'x-keep-opens-at': String(opensAt), 'x-keep-destroy-hash': hashToken(token), ...headers }, body);
  return { clock, call, seal };
}

const newId = () => randomBytes(16).toString('base64url');
const aBox = (size = 400) => Buffer.concat([Buffer.from('KEEP1'), randomBytes(size)]);

describe('the shelf', () => {
  it('keeps a box and gives back exactly the same bytes, never cached', async () => {
    const { call, seal } = await shelf();
    const box = aBox();
    const sealed = await seal(0, box);
    expect(sealed.status).toBe(201);
    const got = await call('GET', `/api/boxes/${sealed.json.ref}`);
    expect(got.status).toBe(200);
    expect(got.bytes.equals(box)).toBe(true);
    expect(got.headers['cache-control']).toBe('no-store');
  });

  it('refuses to hand over a box before its day, whatever the visitor claims', async () => {
    const { clock, call, seal } = await shelf();
    const opensAt = START + 10 * DAY;
    const { ref } = (await seal(opensAt)).json;
    const early = await call('GET', `/api/boxes/${ref}`, { date: new Date(opensAt + DAY).toUTCString() });
    expect(early.status).toBe(423);
    expect(early.json).toMatchObject({ error: 'sealed', opensAt, open: false });
    expect(early.bytes.length).toBeLessThan(200);
    expect((await call('GET', `/api/boxes/${ref}/label`)).json).toMatchObject({ opensAt, open: false });
    clock.now = opensAt - 1;
    expect((await call('GET', `/api/boxes/${ref}`)).status).toBe(423);
    clock.now = opensAt;
    expect((await call('GET', `/api/boxes/${ref}`)).status).toBe(200);
  });

  it('writes a box once and never replaces it', async () => {
    const { call, seal } = await shelf();
    const id = newId();
    const first = aBox();
    const { ref } = (await seal(0, first, id)).json;
    expect((await seal(0, aBox(), id)).status).toBe(409);
    expect((await call('GET', `/api/boxes/${ref}`)).bytes.equals(first)).toBe(true);
  });

  it('lets only the sender destroy it', async () => {
    const { call, seal } = await shelf();
    const { ref } = (await seal()).json;
    expect((await call('DELETE', `/api/boxes/${ref}`)).status).toBe(403);
    expect((await call('DELETE', `/api/boxes/${ref}`, { 'x-keep-destroy-token': 'guess' })).status).toBe(403);
    expect((await call('DELETE', `/api/boxes/${ref}`, { 'x-keep-destroy-token': token })).status).toBe(204);
    expect((await call('GET', `/api/boxes/${ref}`)).status).toBe(404);
  });

  it('forgets a box when its time is over, even before S3 has deleted it', async () => {
    const { clock, call, seal } = await shelf();
    const { ref, keptUntil } = (await seal()).json;
    expect(keptUntil).toBe(START + 30 * DAY);
    clock.now = keptUntil;
    expect((await call('GET', `/api/boxes/${ref}/label`)).status).toBe(404);
  });

  it('turns away anything that is not a small sealed box', async () => {
    const { call, seal } = await shelf();
    expect((await seal(0, randomBytes(400))).json.error).toBe('not-a-box');
    expect((await seal(0, Buffer.from('KEEP1'))).json.error).toBe('not-a-box');
    expect((await seal(0, aBox(MAX_BOX_BYTES))).status).toBe(413);
    expect((await seal(0, aBox(), 'short')).json.error).toBe('bad-id');
    expect((await seal(START + 91 * DAY)).json.error).toBe('too-far');
    expect((await seal(-5)).json.error).toBe('bad-date');
    expect((await seal(0, aBox(), newId(), { 'x-keep-opens-at': 'never' })).json.error).toBe('bad-date');
    expect((await seal(0, aBox(), newId(), { 'x-keep-destroy-hash': 'nope' })).json.error).toBe('bad-destroy-hash');
    expect((await call('GET', '/api/boxes/..%2F..%2Fsecret')).status).toBe(404);
    expect((await call('GET', '/api/other')).status).toBe(404);
    expect((await call('POST', `/api/boxes/${newId()}`)).status).toBe(405);
  });

  it('accepts a full-size box', async () => {
    const { seal } = await shelf();
    expect((await seal(0, aBox(MAX_BOX_BYTES - 5))).status).toBe(201);
  });

  it('refuses writes that come from another website', async () => {
    const { seal } = await shelf();
    expect((await seal(0, aBox(), newId(), { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await seal(0, aBox(), newId(), { 'sec-fetch-site': 'same-origin' })).status).toBe(201);
  });

  it('has a hard cap on boxes and on seals per hour, so it cannot run up a bill', async () => {
    const full = await shelf({ maxBoxes: 2 });
    await full.seal();
    await full.seal();
    expect((await full.seal()).json.error).toBe('shelf-full');
    await new Promise<void>((done) => server!.close(() => done()));
    const busy = await shelf({ maxSealsPerHour: 1 });
    await busy.seal();
    expect((await busy.seal()).status).toBe(429);
    busy.clock.now += 61 * 60 * 1000;
    expect((await busy.seal()).status).toBe(201);
  });

  it('says so when no bucket is connected, and keeps quiet about errors', async () => {
    const off = await shelf({ store: null });
    expect((await off.seal()).json.error).toBe('shelf-off');
    await new Promise<void>((done) => server!.close(() => done()));
    const broken = { ...createMemoryStore(), head: async () => { throw new Error('secret detail'); } } as Store;
    const failing = await shelf({ store: broken });
    const answer = await failing.call('GET', `/api/boxes/1${newId()}`);
    expect(answer.status).toBe(500);
    expect(answer.json).toEqual({ error: 'shelf-error' });
  });
});

describe('S3 does the forgetting', () => {
  it('picks the prefix whose Lifecycle rule keeps a box 30 days or more after it opens', () => {
    for (const wait of [0, 0.5, 1, 29, 30, 31, 59, 60, 61, 89, 90]) {
      const opensAt = wait ? START + wait * DAY : 0;
      const place = shelfFor(opensAt, START)!;
      expect(START + place.days * DAY).toBeGreaterThanOrEqual(Math.max(opensAt, START) + 30 * DAY);
      expect(place.days - wait).toBeLessThan(60);
    }
    expect(shelfFor(START + 91 * DAY, START)).toBeNull();
    expect(keyFor(`3${'a'.repeat(22)}`)).toBe(`boxes/090/${'a'.repeat(22)}`);
    expect(keyFor(`9${'a'.repeat(22)}`)).toBeNull();
  });

  it('writes through a conditional put and reads the label back from object metadata', async () => {
    const sent: any[] = [];
    const answers: Record<string, () => unknown> = {
      PutObjectCommand: () => ({}),
      HeadObjectCommand: () => ({ ContentLength: 405, Metadata: { 'opens-at': '5', 'created-at': '1', 'kept-until': '9', 'destroy-hash': 'h' } }),
      ListObjectsV2Command: () => ({ KeyCount: 7 }),
      GetObjectCommand: () => ({ Body: { transformToByteArray: async () => new Uint8Array([1, 2]) } }),
      DeleteObjectCommand: () => ({})
    };
    const client = { send: async (command: any) => { sent.push(command); return answers[command.constructor.name](); } };
    const store = createS3Store({ bucket: 'shelf', client: client as never });
    const label = { opensAt: 5, createdAt: 1, keptUntil: 9, destroyHash: 'h', size: 405 };
    expect(await store.put('boxes/030/x', Buffer.from('b'), label)).toBe(true);
    expect(sent[0].input).toMatchObject({ Bucket: 'shelf', Key: 'boxes/030/x', IfNoneMatch: '*', Metadata: { 'opens-at': '5' } });
    expect(await store.head('boxes/030/x')).toEqual(label);
    expect(await store.count()).toBe(7);
    expect(await store.get('boxes/030/x')).toEqual(Buffer.from([1, 2]));
    answers.PutObjectCommand = () => { throw Object.assign(new Error(), { name: 'PreconditionFailed' }); };
    expect(await store.put('boxes/030/x', Buffer.from('b'), label)).toBe(false);
    answers.HeadObjectCommand = () => { throw Object.assign(new Error(), { name: 'NotFound' }); };
    expect(await store.head('boxes/030/x')).toBeNull();
    answers.HeadObjectCommand = () => { throw Object.assign(new Error('denied'), { name: 'AccessDenied' }); };
    await expect(store.head('boxes/030/x')).rejects.toThrow('denied');
  });
});
