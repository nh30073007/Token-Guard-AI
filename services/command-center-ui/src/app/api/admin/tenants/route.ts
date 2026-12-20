import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
  isValidRequestOrigin,
} from "../../../../lib/admin-session";

const NO_STORE = { "Cache-Control": "no-store" };
const TIMEOUT_MS = 10000;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, {
    status,
    headers: NO_STORE,
  });
}

function getBackendUrl(): URL | null {
  try {
    const configured = process.env.GATEWAY_API_URL?.trim();

    if (!configured) return null;

    const base = new URL(configured);

    if (
      !["http:", "https:"].includes(base.protocol) ||
      !base.hostname ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      (process.env.NODE_ENV === "production" &&
        base.protocol !== "https:")
    ) {
      return null;
    }

    const prefix = base.pathname.replace(/\/+$/, "");

    return new URL(`${prefix}/v1/tenants`, base.origin);
  } catch {
    return null;
  }
}

async function authorize() {
  const secret = process.env.SESSION_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    return 503;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    return verifyAdminSessionToken(token) ? 200 : 401;
  } catch {
    return 401;
  }
}

async function backendRequest(
  url: URL,
  method: "GET" | "POST",
  body?: { name: string },
) {
  const key = process.env.MASTER_API_KEY;

  if (!key) {
    return errorResponse(
      "Backend authentication is not configured.",
      503,
    );
  }

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      const status =
        response.status >= 400 && response.status <= 599
          ? response.status
          : 502;

      return errorResponse(
        status < 500
          ? "Backend request was rejected."
          : "Backend service request failed.",
        status,
      );
    }

    let data: unknown;

    try {
      data = await response.json();
    } catch {
      return errorResponse("Invalid backend response.", 502);
    }

    return NextResponse.json(data, {
      status: response.status,
      headers: NO_STORE,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      return errorResponse("Backend request timed out.", 504);
    }

    return errorResponse("Backend service unavailable.", 502);
  }
}

export async function GET() {
  const auth = await authorize();

  if (auth !== 200) {
    return errorResponse(
      auth === 503
        ? "Admin session is not configured."
        : "Unauthorized.",
      auth,
    );
  }

  const url = getBackendUrl();

  if (!url) {
    return errorResponse("Backend URL is not configured correctly.", 503);
  }

  return backendRequest(url, "GET");
}

export async function POST(request: NextRequest) {
  const auth = await authorize();

  if (auth !== 200) {
    return errorResponse(
      auth === 503
        ? "Admin session is not configured."
        : "Unauthorized.",
      auth,
    );
  }

  if (!isValidRequestOrigin(request)) {
    return errorResponse("Invalid request origin.", 403);
  }

  if (
    !request.headers.get("content-type")?.includes("application/json")
  ) {
    return errorResponse("JSON request body required.", 415);
  }

  const contentLengthHeader = request.headers.get("content-length");

  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);

    if (
      !Number.isSafeInteger(contentLength) ||
      contentLength < 0 ||
      contentLength > 2048
    ) {
      return errorResponse("Request body too large.", 413);
    }
  }

  let body: unknown;

  try {
    const reader = request.body?.getReader();

    if (!reader) {
      return errorResponse("Invalid request body.", 400);
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > 2048) {
        await reader.cancel();
        return errorResponse("Request body too large.", 413);
      }

      chunks.push(value);
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    body = JSON.parse(text);
  } catch {
    return errorResponse("Invalid request body.", 400);
  }

  const name =
    typeof body === "object" && body !== null && "name" in body
      ? (body as { name?: unknown }).name
      : undefined;

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100
  ) {
    return errorResponse(
      "Tenant name must contain 2 to 100 characters.",
      400,
    );
  }

  const url = getBackendUrl();

  if (!url) {
    return errorResponse("Backend URL is not configured correctly.", 503);
  }

  return backendRequest(url, "POST", { name: name.trim() });
}
