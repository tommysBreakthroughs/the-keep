// The real shelf: one private Amazon S3 bucket, connected through the Amplify
// Gen 3 S3 integration. The app's role may only read, write, list and delete
// objects in that bucket. Amplify supplies BUCKET_NAME, BUCKET_REGION and
// short-lived credentials; nothing is configured by hand.
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

function isMissing(/** @type {any} */ error) {
  return error?.name === 'NotFound' || error?.name === 'NoSuchKey' || error?.$metadata?.httpStatusCode === 404;
}

/**
 * @param {{ bucket: string, region?: string, client?: Pick<S3Client, 'send'> }} options
 * @returns {import('./boxes.mjs').Store}
 */
export function createS3Store({ bucket, region, client = new S3Client({ region }) }) {
  const s3 = /** @type {S3Client} */ (client);
  return {
    async count() {
      const page = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: 'boxes/', MaxKeys: 1000 }));
      return page.KeyCount ?? 0;
    },
    async put(key, body, label) {
      try {
        await s3.send(new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: 'application/octet-stream',
          IfNoneMatch: '*', // a box is written once and never replaced
          Metadata: {
            'opens-at': String(label.opensAt),
            'created-at': String(label.createdAt),
            'kept-until': String(label.keptUntil),
            'destroy-hash': label.destroyHash
          }
        }));
        return true;
      } catch (/** @type {any} */ error) {
        if (error?.name === 'PreconditionFailed' || error?.$metadata?.httpStatusCode === 412) return false;
        throw error;
      }
    },
    async head(key) {
      try {
        const found = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        const meta = found.Metadata ?? {};
        return {
          opensAt: Number(meta['opens-at']),
          createdAt: Number(meta['created-at']),
          keptUntil: Number(meta['kept-until']),
          destroyHash: meta['destroy-hash'] ?? '',
          size: found.ContentLength ?? 0
        };
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    },
    async get(key) {
      try {
        const found = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return found.Body ? Buffer.from(await found.Body.transformToByteArray()) : null;
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    },
    async remove(key) {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }
  };
}
