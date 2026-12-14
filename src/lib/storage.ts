import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where uploaded images live. The local driver suits one server with a persistent disk.
 * To use S3, R2 or Cloudinary, implement this interface and return it from `storage()`.
 */
export interface Storage {
  put(name: string, data: Buffer): Promise<string>;
  read(name: string): Promise<Buffer | null>;
  remove(name: string): Promise<void>;
}
export const MEDIA_NAME = /^[a-z0-9-]+\.webp$/;

const dir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./uploads");
const file = (name: string) => {
  if (!MEDIA_NAME.test(name)) throw new Error("Invalid media name");
  return path.join(/* turbopackIgnore: true */ dir(), name);
};
const local: Storage = {
  async put(name, data) { await mkdir(dir(), { recursive: true }); await writeFile(file(name), data, { flag: "wx" }); return `/media/${name}`; },
  read: (name) => readFile(file(name)).catch(() => null),
  remove: (name) => unlink(file(name)).catch(() => {}),
};
export const storage = () => local;
