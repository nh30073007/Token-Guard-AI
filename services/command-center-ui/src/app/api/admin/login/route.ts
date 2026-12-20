import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  isValidRequestOrigin,
} from "../../../../lib/admin-session";
import { timingSafeEqual } from "node:crypto";


function safeKeyCompare(candidate: string, expected: string): boolean {
  const candidateBuffer = Buffer.from(candidate, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (candidateBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(candidateBuffer, expectedBuffer);
}

export async function POST(request: NextRequest) {
  if (!isValidRequestOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const expectedKey = process.env.MASTER_API_KEY;

  if (!expectedKey) {
    return NextResponse.json(
      { error: "Admin authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json(
      { error: "JSON request body required." },
      { status: 415, headers: { "Cache-Control": "no-store" } },
    );
  }

  const MAX_LOGIN_BODY_BYTES = 16 * 1024;

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const declaredLength = Number(contentLength);
    if (!Number.isSafeInteger(declaredLength)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (declaredLength > MAX_LOGIN_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request body too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_LOGIN_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return NextResponse.json(
          { error: "Request body too large." },
          { status: 413, headers: { "Cache-Control": "no-store" } },
        );
      }

      chunks.push(value);
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const bodyBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes));
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const candidate =
    typeof body === "object" && body !== null && "apiKey" in body
      ? (body as { apiKey?: unknown }).apiKey
      : undefined;

  if (
    typeof candidate !== "string" ||
    candidate.length === 0 ||
    candidate.length > 4096
  ) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!safeKeyCompare(candidate, expectedKey)) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let token: string;

  try {
    token = createAdminSessionToken();
  } catch {
    return NextResponse.json(
      { error: "Admin session is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });

  return response;
}