import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const OPTS = { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 64, OPTS, (e, key) => (e ? reject(e) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

const DUMMY = `${"00".repeat(16)}:${"00".repeat(64)}`;
/** Always does the same amount of work, so response time does not reveal whether an account exists. */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, hash] = (stored ?? DUMMY).split(":");
  const key = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(key, Buffer.from(hash, "hex")) && !!stored;
}
