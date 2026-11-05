import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/server/config/env";

/**
 * Thin wrapper over an S3-compatible bucket (Railway Bucket, AWS S3, R2, MinIO).
 * Services depend on the `Storage` interface, not the AWS SDK, so the provider
 * can be swapped or mocked in tests.
 */
export interface Storage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  /** Short-lived URL the browser can download from directly. */
  getDownloadUrl(key: string, opts?: { expiresIn?: number; fileName?: string }): Promise<string>;
  /** Short-lived URL the browser can PUT a file to directly (bypasses the app server). */
  getUploadUrl(key: string, contentType: string, expiresIn?: number): Promise<string>;
}

class S3Storage implements Storage {
  constructor(
    private readonly client: S3Client,
    private readonly bucket: string,
  ) {}

  async put(key: string, body: Uint8Array, contentType: string) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }),
    );
  }

  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async exists(key: string) {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch (err) {
      if ((err as { name?: string }).name === "NotFound") return false;
      throw err;
    }
  }

  getDownloadUrl(key: string, opts: { expiresIn?: number; fileName?: string } = {}) {
    const { expiresIn = 300, fileName } = opts;
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: fileName
          ? `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
          : undefined,
      }),
      { expiresIn },
    );
  }

  getUploadUrl(key: string, contentType: string, expiresIn = 300) {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
      { expiresIn },
    );
  }
}

const globalForStorage = globalThis as unknown as { __storage?: Storage };

export function getStorage(): Storage {
  if (globalForStorage.__storage) return globalForStorage.__storage;
  const e = env();
  const client = new S3Client({
    endpoint: e.S3_ENDPOINT,
    region: e.S3_REGION,
    forcePathStyle: e.S3_FORCE_PATH_STYLE,
    credentials: { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY },
  });
  globalForStorage.__storage = new S3Storage(client, e.S3_BUCKET);
  return globalForStorage.__storage;
}
