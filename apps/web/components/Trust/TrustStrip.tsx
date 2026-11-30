"use client";

import React from "react";
import { ShieldCheck, RotateCcw, Truck, Lock, Headphones } from "lucide-react";

const VALUE_PROPS = [
  {
    icon: Truck,
    iconColor: "text-blue-700 bg-blue-50 border-blue-100",
    title: "Express 64-District Courier",
    desc: "24h Dhaka & FREE over ৳1,00,000",
  },
  {
    icon: RotateCcw,
    iconColor: "text-orange-600 bg-orange-50 border-orange-100",
    title: "7-Day Easy Replacement",
    desc: "Instant swap on factory defects",
  },
  {
    icon: Lock,
    iconColor: "text-emerald-700 bg-emerald-50 border-emerald-100",
    title: "SSL & COD Protected",
    desc: "PayStation, bKash, Nagad & COD",
  },
  {
    icon: Headphones,
    iconColor: "text-indigo-700 bg-indigo-50 border-indigo-100",
    title: "7-Day Tech Concierge",
    desc: "Hotline: 09678-123456",
  },
  {
    icon: ShieldCheck,
    iconColor: "text-blue-700 bg-blue-50 border-blue-100",
    title: "100% Authentic Stock",
    desc: "Official brand serial warranty",
  },
];

interface TrustStripProps {
  settings?: Record<string, unknown>;
}

function formatFreeShippingLabel(settings?: Record<string, unknown>): string {
  const raw =
    settings?.["free_shipping_threshold"] ??
    settings?.["shipping.free_threshold"] ??
    settings?.["free_delivery_threshold"];
  const num = Number(raw);
  if (Number.isFinite(num) && num > 0) {
    return `24h Dhaka & FREE over ৳${num.toLocaleString("en-IN")}`;
  }
  return "24h Dhaka & FREE over ৳1,00,000";
}

function formatHotlineLabel(settings?: Record<string, unknown>): string {
  const raw =
    settings?.["support_phone"] ??
    settings?.["store_phone"] ??
    settings?.["hotline"];
  if (typeof raw === "string" && raw.trim()) {
    return `Hotline: ${raw.trim()}`;
  }
  return "Hotline: 09678-123456";
}

export function TrustStrip({ settings }: TrustStripProps = {}) {
  const valueProps = [
    {
      ...VALUE_PROPS[0]!,
      desc: formatFreeShippingLabel(settings),
    },
    VALUE_PROPS[1]!,
    VALUE_PROPS[2]!,
    {
      ...VALUE_PROPS[3]!,
      desc: formatHotlineLabel(settings),
    },
    VALUE_PROPS[4]!,
  ];

  return (
    <section
      aria-label="Storefront Guarantees"
      className="py-3.5 sm:py-4 bg-[#F8FAFC] border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-2 sm:p-2.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-2.5">
            {valueProps.map((prop) => {
              const Icon = prop.icon;
              return (
                <div
                  key={prop.title}
                  className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 hover:border-blue-300 hover:bg-blue-50/25 transition-colors duration-200 flex items-center gap-3 group h-full"
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${prop.iconColor}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12.5px] font-bold text-slate-900 leading-tight group-hover:text-blue-700 transition-colors">
                      {prop.title}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5 truncate">
                      {prop.desc}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
