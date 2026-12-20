import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "aegis_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

type SessionPayload = {
  sub: "admin";
  iat: number;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes.");
  }

  return secret;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export function createAdminSessionToken(): string {
  const now = Math.floor(Date.now() / 1000);

  const payload: SessionPayload = {
    sub: "admin",
    iat: now,
    exp: now + ADMIN_SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
): boolean {
  try {
    if (!token || token.length > 2048) {
      return false;
    }

    const parts = token.split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return false;
    }

    const [encoded, suppliedSignature] = parts;
    const expectedSignature = sign(encoded);

    if (!safeEqual(suppliedSignature, expectedSignature)) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;

    const now = Math.floor(Date.now() / 1000);

    if (
      payload.sub !== "admin" ||
      !Number.isInteger(payload.iat) ||
      !Number.isInteger(payload.exp) ||
      payload.iat > now + 60 ||
      payload.exp <= now ||
      payload.exp - payload.iat !== ADMIN_SESSION_TTL_SECONDS
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function isValidRequestOrigin(request: Request): boolean {
  try {
    const origin = request.headers.get("origin");

    if (!origin) {
      return false;
    }

    const configuredOrigin = process.env.APP_ORIGIN?.trim();
    const expectedOrigin = configuredOrigin
      ? new URL(configuredOrigin).origin
      : new URL(request.url).origin;

    return origin === expectedOrigin;
  } catch {
    return false;
  }
}