"use client";

import { useState, useEffect } from "react";
import TopNav from "@/components/TopNav";

interface Tenant {
  id: string;
  name: string;
  api_key: string;
  rate_limit: number;
  created_at: string;
}

// UsageDisplay কম্পোনেন্ট (ফেচ করে দেখাবে)
function UsageDisplay({ tenantId }: { tenantId: string }) {
  const [usage, setUsage] = useState<any>(null);

  useEffect(() => {
    const fetchUsage = () => {
      fetch(`http://localhost:8000/v1/tenants/${tenantId}/usage`)
        .then(res => res.json())
        .then(data => setUsage(data))
        .catch(() => {});
    };
    
    fetchUsage();
    // প্রতি ৫ সেকেন্ডে রিফ্রেশ করবে
    const interval = setInterval(fetchUsage, 5000);
    return () => clearInterval(interval);
  }, [tenantId]);

  if (!usage) return <span className="text-slate-500">Loading...</span>;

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

  const createTenant = async () => {
    if (!name) return alert("Please enter a name");
    
    const res = await fetch("http://localhost:8000/v1/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
    const data: Tenant = await res.json();
    setTenants([...tenants, data]);
    setNewKey(data.api_key);
    setName("");
  };

  return (
    <div className="min-h-screen bg-[#0b0f19]">
      <TopNav />
      <main className="p-6 max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Tenant Management</h1>
        
        {/* Create New Customer */}
        <div className="bg-[#0f1423] p-6 rounded-xl border border-slate-800 mb-6">
          <h2 className="text-lg text-slate-300 mb-4">Create New Customer</h2>
          <div className="flex gap-4">
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer Name (e.g., Acme Corp)"
              className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
            <button onClick={createTenant} className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors">
              Generate API Key
            </button>
          </div>
        </div>

        {/* New Key Display */}
        {newKey && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 p-6 rounded-xl mb-6">
            <p className="text-emerald-400 font-semibold mb-2">API Key Generated (Save it now, it won't be shown again):</p>
            <code className="bg-[#070b14] p-3 rounded block text-white font-mono break-all">{newKey}</code>
          </div>
        )}

        {/* Active Tenants Table */}
        <div className="bg-[#0f1423] p-6 rounded-xl border border-slate-800">
          <h2 className="text-lg text-slate-300 mb-4">Active Tenants</h2>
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
              {tenants.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center italic text-slate-500">No tenants yet. Create one above.</td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 text-white font-medium">{t.name}</td>
                    <td className="py-3">{t.rate_limit} RPM</td>
                    <td className="py-3">
                      <UsageDisplay tenantId={t.id} />
                    </td>
                    <td className="py-3">{new Date(t.created_at).toLocaleDateString()}</td>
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