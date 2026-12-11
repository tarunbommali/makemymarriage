import "server-only";
import { compare, hash } from "bcryptjs";

const rounds = 12;

export function hashPassword(password: string) {
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new RangeError("Password exceeds 72 UTF-8 bytes.");
  }

  return hash(password, rounds);
}

export function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}
