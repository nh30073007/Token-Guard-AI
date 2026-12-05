"use client";

import Link from "next/link";
import { Shield, Users, Zap } from "lucide-react";
import { motion } from "framer-motion";

export default function TopNav() {
  return (
    <motion.div 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex items-center justify-between p-5 bg-[#0b0f19]/70 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50 shadow-lg"
    >
      <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
        <motion.div 
          whileHover={{ rotate: 180, scale: 1.1 }}
          transition={{ duration: 0.4 }}
          className="p-2 bg-emerald-500/20 rounded-lg border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
        >
          <Shield className="w-6 h-6 text-emerald-400" />
        </motion.div>
        <h1 className="text-xl font-bold tracking-wide text-white">Token Guard AI</h1>
      </Link>

      <div className="flex items-center gap-8">
        {/* Tenants Link */}
        <Link 
          href="/tenants" 
          className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          <Users className="w-4 h-4" />
          Tenants
        </Link>

        {/* Pricing Link (New) */}
        <Link 
          href="/pricing" 
          className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          <Zap className="w-4 h-4" />
          Pricing
        </Link>

        <motion.div 
          animate={{ boxShadow: ["0_0_0px_rgba(16,185,129,0)", "0_0_15px_rgba(16,185,129,0.4)", "0_0_0px_rgba(16,185,129,0)"] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full"
        >
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-emerald-400 text-sm font-semibold tracking-wider">SYSTEM OPERATIONAL</span>
        </motion.div>
        
        <div className="text-sm text-slate-400 font-mono">
          GLOBAL LATENCY: <span className="text-white">18ms</span>
        </div>

        <div className="flex items-center gap-3 pl-6 border-l border-slate-700">
          <div className="text-right">
            <p className="text-xs text-slate-400">ARCHITECT</p>
            <p className="text-sm font-semibold text-white">666</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-700 border-2 border-slate-600 flex items-center justify-center overflow-hidden">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=666" alt="User" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}