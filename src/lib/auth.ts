import { compare, hash } from "bcryptjs";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  verifySessionToken,
} from "@/lib/session";

export { ADMIN_COOKIE_NAME };

function getPasswordHash() {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.replaceAll("\\$", "$");
  if (!passwordHash) {
    throw new Error("ADMIN_PASSWORD_HASH is not set");
  }
  return passwordHash;
}

export async function hashPassword(password: string) {
  return hash(password, 12);
}

export async function verifyAdminPassword(password: string) {
  return compare(password, getPasswordHash());
}

export async function createAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, await createSessionToken(), getSessionCookieOptions());
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}
