"use client";

import { motion } from "framer-motion";
import TopNav from "@/components/TopNav";
import { Check, Zap, Shield, Rocket, Copy, CheckCircle2 } from "lucide-react";
import { useState } from "react";

const plans = [
  {
    name: "Free Tier",
    price: "$0",
    period: "/month",
    description: "Perfect for testing the waters.",
    features: ["1,000 Requests / month", "Basic PII Protection", "Standard Latency", "Community Support"],
    icon: Zap,
    color: "text-slate-400",
    borderColor: "border-slate-700",
    buttonText: "Start for Free",
    popular: false,
  },
  {
    name: "Starter",
    price: "$9",
    period: "/month",
    description: "For growing startups and developers.",
    features: ["10,000 Requests / month", "Advanced PII & Prompt Injection", "Semantic Caching Enabled", "Email Support"],
    icon: Shield,
    color: "text-emerald-400",
    borderColor: "border-emerald-500/50",
    buttonText: "Upgrade to Starter",
    popular: true,
  },
  {
    name: "Pro",
    price: "$49",
    period: "/month",
    description: "For enterprise-grade AI applications.",
    features: ["Unlimited Requests", "All Security Features", "Dedicated Circuit Breakers", "Priority 24/7 Support"],
    icon: Rocket,
    color: "text-purple-400",
    borderColor: "border-purple-500/50",
    buttonText: "Go Pro",
    popular: false,
  },
];

export default function PricingPage() {
  const [copied, setCopied] = useState(false);
  const bkashNumber = "01300434812";

  const copyToClipboard = () => {
    navigator.clipboard.writeText(bkashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-200 pb-20">
      <TopNav />
      
      <main className="p-6 max-w-6xl mx-auto mt-10">
        <div className="text-center mb-16">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-white mb-4"
          >
            Simple, transparent <span className="text-emerald-400">pricing</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg max-w-2xl mx-auto"
          >
            Scale your AI infrastructure without worrying about costs. Choose the plan that fits your needs.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`relative bg-glass backdrop-blur-glass border ${plan.borderColor} rounded-2xl p-8 flex flex-col ${
                plan.popular ? "shadow-[0_0_30px_rgba(16,185,129,0.15)] md:-translate-y-4" : "shadow-glass"
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white px-4 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                  Most Popular
                </div>
              )}

              <div className="flex items-center gap-3 mb-4">
                <plan.icon className={`w-6 h-6 ${plan.color}`} />
                <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
              </div>
              
              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-slate-400">{plan.period}</span>
              </div>
              <p className="text-sm text-slate-400 mb-6">{plan.description}</p>

              <ul className="space-y-4 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-slate-300">
                    <Check className={`w-4 h-4 mt-0.5 ${plan.color}`} />
                    {feature}
                  </li>
                ))}
              </ul>

              <button 
                className={`w-full py-3 rounded-xl font-semibold transition-all ${
                  plan.popular 
                    ? "bg-emerald-500 hover:bg-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]" 
                    : "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
                }`}
                onClick={() => {
                  const section = document.getElementById('manual-payment');
                  if (section) section.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {plan.buttonText}
              </button>
            </motion.div>
          ))}
        </div>

        {/* Manual Payment Section (bKash) */}
        <motion.div 
          id="manual-payment"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="mt-20 max-w-2xl mx-auto bg-glass backdrop-blur-glass border border-emerald-500/30 rounded-2xl p-8 shadow-[0_0_20px_rgba(16,185,129,0.1)]"
        >
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">Manual Payment (bKash)</h2>
            <p className="text-slate-400 text-sm">
              To upgrade your plan, please send the payment to the bKash number below. After payment, contact us with your Tenant API Key.
            </p>
          </div>

          <div className="bg-[#0b0f19] border border-slate-700 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400 mb-1">bKash Merchant Number</p>
              <p className="text-2xl font-mono font-bold text-white tracking-wider">{bkashNumber}</p>
            </div>
            <button 
              onClick={copyToClipboard}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition-colors border border-slate-600"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy Number"}
            </button>
          </div>

          <div className="mt-6 text-sm text-slate-400 space-y-2">
            <p><strong className="text-slate-300">Step 1:</strong> Send the plan amount to the bKash number above.</p>
            <p><strong className="text-slate-300">Step 2:</strong> Email your <strong>API Key</strong> and <strong>Payment Transaction ID</strong> to <span className="text-emerald-400">support@tokenguard.ai</span>.</p>
            <p><strong className="text-slate-300">Step 3:</strong> We will upgrade your rate limit within 2 hours.</p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}