// Amplify Gen 3 starts this file through @aws-amplifygen3/adapter-nodejs and
// routes only /api to it. Everything else is the static site.
import { createServer } from 'node:http';
import { createBoxHandler } from './boxes.mjs';
import { createMemoryStore } from './store-memory.mjs';
import { createS3Store } from './store-s3.mjs';

const { BUCKET_NAME, BUCKET_REGION, KEEP_STORE, KEEP_MAX_BOXES, HOST, PORT } = process.env;

const store = BUCKET_NAME
  ? createS3Store({ bucket: BUCKET_NAME, region: BUCKET_REGION })
  : KEEP_STORE === 'memory'
    ? createMemoryStore()
    : null; // no bucket connected: sealing answers 503, the rest of the app is unaffected

createServer(createBoxHandler({ store, maxBoxes: Number(KEEP_MAX_BOXES) || 500 })).listen(Number(PORT) || 4174, HOST || '127.0.0.1');
