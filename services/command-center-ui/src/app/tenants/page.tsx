import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

import TenantsDashboard from "./tenants-dashboard";

async function ProtectedTenants() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!verifyAdminSessionToken(token)) {
    redirect("/login");
  }

  return <TenantsDashboard />;
}

export default function TenantsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b0f19] flex items-center justify-center">
          <p className="text-slate-400">Verifying admin session...</p>
        </main>
      }
    >
      <ProtectedTenants />
    </Suspense>
  );
}