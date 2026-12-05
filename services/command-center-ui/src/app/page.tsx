"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import TopNav from "@/components/TopNav";
import NeuralMap from "@/components/NeuralMap";
import { socket } from "@/lib/socket";
import { Zap } from "lucide-react";

export default function Dashboard() {
  const [piiLogs, setPiiLogs] = useState<string[]>([]);
  const [liveEvent, setLiveEvent] = useState<string | null>(null);

  useEffect(() => {
    socket.connect();
    const unsubscribe = socket.onMessage((data) => {
      if (data.event === "request_completed") {
        setLiveEvent(`Live: ${data.model} cost $${data.cost}`);
        if (data.pii_intercepted) {
          setPiiLogs(prev => [
            `Intercepted: PII Detected on request at ${new Date().toLocaleTimeString()}`,
            ...prev.slice(0, 4)
          ]);
        }
      } else if (data.event === "security_alert") {
        setPiiLogs(prev => [
          `CRITICAL: ${data.type} detected! Reason: ${data.reason.substring(0, 50)}...`,
          ...prev.slice(0, 4)
        ]);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-200">
      <TopNav />
      
      <main className="p-6 max-w-[1600px] mx-auto grid grid-cols-12 gap-6">
        
        {/* 1. Neural Traffic Routing (Large Box) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="col-span-5 bg-glass backdrop-blur-glass border border-glass shadow-glass rounded-2xl p-5 h-[600px] relative overflow-hidden flex flex-col"
        >
          <h2 className="text-sm font-semibold tracking-widest text-slate-300 mb-4">NEURAL TRAFFIC ROUTING</h2>
          {/* 3D Globe Container: এখানে overflow-hidden এবং border যোগ করা হয়েছে */}
          <div className="flex-1 w-full relative rounded-xl overflow-hidden border border-slate-800/50">
            <NeuralMap />
          </div>
        </motion.div>

        {/* 2. FinOps & ROI (Middle Box) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="col-span-4 bg-glass backdrop-blur-glass border border-glass shadow-glass rounded-2xl p-6 h-[600px] flex flex-col justify-between relative overflow-hidden"
        >
          <h2 className="text-sm font-semibold tracking-widest text-slate-300 z-10">FINOPS & ROI</h2>
          
          <div className="mt-8 z-10">
            <div className="text-7xl font-bold text-emerald-400 tracking-tighter drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]">
              68.4%
            </div>
            <div className="text-slate-400 mt-2 font-medium">COST REDUCTION</div>
            {liveEvent && <div className="text-xs text-emerald-300 mt-2 animate-pulse">{liveEvent}</div>}
          </div>

          {/* Live Wave Graph */}
          <div className="relative w-full h-[180px] flex items-end mt-4">
            <svg viewBox="0 0 100 50" className="w-full h-full preserve-3d" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0,50 L0,35 C10,30 20,20 30,25 C40,30 50,10 60,15 C70,20 80,5 90,10 L100,5 L100,50 Z" fill="url(#chartGradient)" />
              <path
                d="M0,35 C10,30 20,20 30,25 C40,30 50,10 60,15 C70,20 80,5 90,10 L100,5"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                className="drop-shadow-[0_0_8px_rgba(16,185,129,1)]"
              />
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6 z-10">
            <div className="border border-slate-700/50 rounded-xl p-4 bg-slate-800/40 backdrop-blur-md">
              <div className="text-emerald-400 font-bold text-xl flex items-center gap-2">
                <Zap className="w-4 h-4" /> 94.2%
              </div>
              <div className="text-xs text-slate-400 mt-1">CACHE HIT</div>
            </div>
            <div className="border border-slate-700/50 rounded-xl p-4 bg-slate-800/40 backdrop-blur-md">
              <div className="text-white font-bold text-xl">$412.8K</div>
              <div className="text-xs text-slate-400 mt-1">MONTHLY SAVINGS</div>
            </div>
          </div>
        </motion.div>

        {/* 3. PII & Circuit Breaker (Right Column) */}
        <div className="col-span-3 flex flex-col gap-6">
          
          {/* PII Guardrails & Security Alerts */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-glass backdrop-blur-glass border border-glass shadow-glass rounded-2xl p-5 h-[380px] flex flex-col"
          >
            <h2 className="text-sm font-semibold tracking-widest text-slate-300 mb-4">PII GUARDRAIL & SECURITY</h2>
            <div className="flex-1 space-y-2 overflow-y-auto font-mono text-[10px]">
              {piiLogs.length === 0 ? (
                <div className="text-slate-500 italic">Waiting for live events...</div>
              ) : (
                piiLogs.map((log, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-red-500/10 border border-red-500/30 text-red-400 p-2 rounded-lg backdrop-blur-sm shadow-[0_0_10px_rgba(239,68,68,0.2)]"
                  >
                    {log}
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>

          {/* Circuit Breaker Matrix */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-glass backdrop-blur-glass border border-glass shadow-glass rounded-2xl p-5 h-[200px]"
          >
            <h2 className="text-sm font-semibold tracking-widest text-slate-300 mb-4">CIRCUIT BREAKER MATRIX</h2>
            <div className="space-y-3 text-sm">
              {["Llama 3 Local", "Gemini Flash", "Claude 3.5", "GPT-4o"].map((model) => (
                <div key={model} className="flex items-center justify-between group">
                  <span className="text-slate-300 group-hover:text-white transition-colors">{model}</span>
                  <div className="flex items-center gap-2">
                    <motion.div 
                      whileHover={{ scale: 1.1 }}
                      className="w-8 h-4 bg-emerald-500 rounded-full relative shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                    >
                      <div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full shadow-sm" />
                    </motion.div>
                    <span className="text-emerald-500 text-xs font-bold">ACTIVE</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

        </div>
      </main>
    </div>
  );
}