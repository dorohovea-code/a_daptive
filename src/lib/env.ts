/**
 * Runtime env validation for production deploys.
 * Import from server entrypoints (auth, email, layout) so misconfig fails early.
 */

const DEV_AUTH_FALLBACK = "dev-a_daptive-secret-change-me-in-prod";

function required(name: string, value: string | undefined): string {
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export function getAppUrl(): string {
  const raw =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!raw) {
    throw new Error("APP_URL is required in production");
  }
  return raw.replace(/\/$/, "");
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret === DEV_AUTH_FALLBACK || secret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set in production to a random string of at least 32 characters",
      );
    }
    return secret;
  }
  return secret || DEV_AUTH_FALLBACK;
}

export function assertProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;
  required("DATABASE_URL", process.env.DATABASE_URL);
  getAuthSecret();
  getAppUrl();
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getEmailFrom(): string {
  return (
    process.env.EMAIL_FROM?.trim() || "a_daptive <onboarding@resend.dev>"
  );
}
