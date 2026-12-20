import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "../../../../../../lib/admin-session";

const NO_STORE = { "Cache-Control": "no-store" };

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, {
    status,
    headers: NO_STORE,
  });
}

function getBackendUrl(tenantId: string): URL | null {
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

    return new URL(
      `${prefix}/v1/tenants/${tenantId}/usage`,
      base.origin,
    );
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ tenantId: string }> },
) {
  const secret = process.env.SESSION_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    return errorResponse("Admin session is not configured.", 503);
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!verifyAdminSessionToken(token)) {
      return errorResponse("Unauthorized.", 401);
    }
  } catch {
    return errorResponse("Unauthorized.", 401);
  }

  const { tenantId } = await context.params;

  if (
    typeof tenantId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      tenantId,
    )
  ) {
    return errorResponse("Invalid tenant ID.", 400);
  }

  const url = getBackendUrl(tenantId);

  if (!url) {
    return errorResponse("Backend URL is not configured correctly.", 503);
  }

  const key = process.env.MASTER_API_KEY;

  if (!key) {
    return errorResponse(
      "Backend authentication is not configured.",
      503,
    );
  }

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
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
