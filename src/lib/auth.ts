import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE = "a_daptive_session";

export type SessionUser = {
  userId: string;
  email: string;
  name: string;
  roles: Role[];
  activeRole: Role;
  studentId: string | null;
};

function secretKey() {
  const secret =
    process.env.AUTH_SECRET ?? "dev-a_daptive-secret-change-me-in-prod";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    name: user.name,
    roles: user.roles,
    activeRole: user.activeRole,
    studentId: user.studentId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub || typeof payload.email !== "string") return null;
    const roles = Array.isArray(payload.roles)
      ? (payload.roles as Role[])
      : payload.role
        ? [payload.role as Role]
        : [];
    const activeRole = (payload.activeRole as Role) || roles[0];
    if (!activeRole || !roles.includes(activeRole)) return null;
    return {
      userId: payload.sub,
      email: payload.email,
      name: String(payload.name ?? ""),
      roles,
      activeRole,
      studentId:
        typeof payload.studentId === "string" ? payload.studentId : null,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function buildSessionForUser(
  userId: string,
  preferredRole?: Role,
): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  });
  if (!user || user.roles.length === 0) return null;
  const roles = user.roles.map((r) => r.role);
  const activeRole =
    preferredRole && roles.includes(preferredRole) ? preferredRole : roles[0];
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    roles,
    activeRole,
    studentId: user.studentId,
  };
}

export function homeForRole(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "METHODIST":
      return "/methodist";
    case "TEACHER":
      return "/teacher";
    case "STUDENT":
      return "/dashboard";
  }
}

export function requireRole(session: SessionUser | null, allowed: Role[]) {
  if (!session || !allowed.includes(session.activeRole)) {
    return false;
  }
  return true;
}
