import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import prisma from "@/lib/db";

const JWT_SECRET = process.env.JWT_SECRET || "mapro-dev-secret-change-in-production";
const SESSION_COOKIE = "session-token";
const TOKEN_EXPIRY = "7d";
const BCRYPT_ROUNDS = 12;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  companyId: string;
  language: string;
}

interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Read the session token from cookies, verify the JWT,
 * and return the full user record from the database.
 * Returns null if the token is missing, invalid, or the user is not found / inactive.
 */
export async function getSession(
  cookieStore: Awaited<ReturnType<typeof cookies>>
): Promise<SessionUser | null> {
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        companyId: true,
        language: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
      language: user.language,
    };
  } catch {
    return null;
  }
}

/**
 * Create a signed JWT session token for the given userId.
 */
export function createSession(userId: string, email: string): string {
  return jwt.sign({ userId, email } satisfies JwtPayload, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });
}

/**
 * Hash a plain-text password using bcrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Verify a plain-text password against a bcrypt hash.
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Server-side helper: get the current user from the request cookies.
 * Must be called inside a Server Component or Server Action.
 * In Next.js 16, cookies() returns a Promise and MUST be awaited.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  return getSession(cookieStore);
}
