"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();

  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!apiKey || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ apiKey }),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || data.success !== true) {
        setError(data.error || "Authentication failed.");
        return;
      }

      setApiKey("");
      router.replace("/tenants");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0b0f19] flex items-center justify-center px-5">
      <section className="w-full max-w-md bg-[#0f1423] border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="mb-8">
          <p className="text-emerald-400 text-sm font-semibold tracking-widest uppercase mb-3">
            Aegis Gateway
          </p>

          <h1 className="text-3xl font-bold text-white">
            Admin Login
          </h1>

          <p className="text-slate-400 mt-3 text-sm">
            Authenticate to access the administration dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-api-key"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              Master API Key
            </label>

            <input
              id="admin-api-key"
              type="password"
              autoComplete="current-password"
              required
              maxLength={4096}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="Enter your admin key"
              className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !apiKey}
            className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg py-3 transition-colors"
          >
            {loading ? "Authenticating..." : "Secure Login"}
          </button>
        </form>

        <p className="text-xs text-slate-500 text-center mt-6">
          Protected administrator access
        </p>
      </section>
    </main>
  );
}