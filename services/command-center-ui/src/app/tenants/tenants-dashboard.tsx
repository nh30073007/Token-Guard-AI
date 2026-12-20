"use client";

import { useState, useEffect } from "react";
import TopNav from "@/components/TopNav";

interface Tenant {
  id: string;
  name: string;
  rate_limit: number;
  created_at: string;
}

interface TenantCreationResponse extends Tenant {
  api_key: string;
}

interface TenantUsage {
  tenant_id: string;
  requests_used: number;
  tokens_used: number;
  rate_limit: number;
}

function UsageDisplay({ tenantId }: { tenantId: string }) {
  const [usage, setUsage] = useState<TenantUsage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const fetchUsage = async () => {
      controller?.abort();
      controller = new AbortController();

      try {
        const response = await fetch(
          `/api/admin/tenants/${encodeURIComponent(tenantId)}/usage`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Session expired. Please log in again."
              : "Unable to load tenant usage."
          );
        }

        const data: unknown = await response.json();

        if (
          typeof data !== "object" ||
          data === null ||
          !("requests_used" in data) ||
          !("rate_limit" in data) ||
          typeof data.requests_used !== "number" ||
          typeof data.rate_limit !== "number"
        ) {
          throw new Error("Invalid usage response.");
        }

        if (active) {
          setUsage(data as TenantUsage);
          setError(null);
        }
      } catch (err) {
        if (active && !(err instanceof Error && err.name === "AbortError")) {
          setError(
            err instanceof Error ? err.message : "Usage request failed."
          );
        }
      }
    };

    void fetchUsage();

    const interval = setInterval(() => {
      void fetchUsage();
    }, 5000);

    return () => {
      active = false;
      clearInterval(interval);
      controller?.abort();
    };
  }, [tenantId]);

  if (error) {
    return <span className="text-rose-400">{error}</span>;
  }

  if (!usage) {
    return <span className="text-slate-500">Loading...</span>;
  }

  return (
    <span className="text-emerald-400 font-bold">
      {usage.requests_used} / {usage.rate_limit}
    </span>
  );
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadTenants = async () => {
      try {
        const response = await fetch("/api/admin/tenants", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Session expired. Please log in again."
              : "Unable to load tenants."
          );
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid tenant list response.");
        }

        const validTenants = data.filter(
          (item): item is Tenant =>
            typeof item === "object" &&
            item !== null &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            typeof item.rate_limit === "number" &&
            typeof item.created_at === "string"
        );

        if (validTenants.length !== data.length) {
          throw new Error("Tenant list contains invalid records.");
        }

        setTenants(validTenants);
        setLoadError(null);
      } catch (err) {
        if (
          !controller.signal.aborted
        ) {
          setLoadError(
            err instanceof Error ? err.message : "Tenant loading failed."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadTenants();

    return () => controller.abort();
  }, []);

  const createTenant = async () => {
    const trimmedName = name.trim();

    if (creating) return;

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setCreateError("Tenant name must contain 2 to 100 characters.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    setNewKey(null);

    try {
      const response = await fetch("/api/admin/tenants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({ name: trimmedName }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Session expired. Please log in again.");
        }

        throw new Error(
          response.status === 403
            ? "Request origin rejected."
            : "Tenant creation failed. Please try again."
        );
      }

      const data: unknown = await response.json();

      if (
        typeof data !== "object" ||
        data === null ||
        !("id" in data) ||
        !("name" in data) ||
        !("api_key" in data) ||
        !("rate_limit" in data) ||
        !("created_at" in data) ||
        typeof data.id !== "string" ||
        typeof data.name !== "string" ||
        typeof data.api_key !== "string" ||
        !data.api_key.startsWith("tg_sk_") ||
        typeof data.rate_limit !== "number" ||
        typeof data.created_at !== "string"
      ) {
        throw new Error("Invalid tenant creation response.");
      }

      const created = data as TenantCreationResponse;

      setTenants((previous) => [
        ...previous,
        {
          id: created.id,
          name: created.name,
          rate_limit: created.rate_limit,
          created_at: created.created_at,
        },
      ]);

      setNewKey(created.api_key);
      setName("");
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Tenant creation failed."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19]">
      <TopNav />

      <main className="p-6 max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">
          Tenant Management
        </h1>

        <div className="bg-[#0f1423] p-6 rounded-xl border border-slate-800 mb-6">
          <h2 className="text-lg text-slate-300 mb-4">
            Create New Customer
          </h2>

          <div className="flex gap-4">
            <input
              type="text"
              value={name}
              disabled={creating}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer Name (e.g., Acme Corp)"
              className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
            />

            <button
              onClick={createTenant}
              disabled={creating}
              className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
            >
              {creating ? "Creating..." : "Generate API Key"}
            </button>
          </div>

          {createError && (
            <p role="alert" className="text-rose-400 mt-3">
              {createError}
            </p>
          )}
        </div>

        {newKey && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 p-6 rounded-xl mb-6">
            <p className="text-emerald-400 font-semibold mb-2">
              API Key Generated (Save it now, it won&apos;t be shown again):
            </p>
            <code className="bg-[#070b14] p-3 rounded block text-white font-mono break-all">
              {newKey}
            </code>
          </div>
        )}

        <div className="bg-[#0f1423] p-6 rounded-xl border border-slate-800">
          <h2 className="text-lg text-slate-300 mb-4">
            Active Tenants
          </h2>

          {loadError && (
            <p role="alert" className="text-rose-400 mb-4">
              {loadError}
            </p>
          )}

          <table className="w-full text-left text-sm text-slate-400">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="pb-2">Name</th>
                <th className="pb-2">Rate Limit</th>
                <th className="pb-2">Usage (Requests)</th>
                <th className="pb-2">Created</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center italic text-slate-500">
                    Loading tenants...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center italic text-slate-500">
                    {loadError
                      ? "Tenant list unavailable."
                      : "No tenants yet. Create one above."}
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 text-white font-medium">{t.name}</td>
                    <td className="py-3">{t.rate_limit} RPM</td>
                    <td className="py-3">
                      <UsageDisplay tenantId={t.id} />
                    </td>
                    <td className="py-3">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
