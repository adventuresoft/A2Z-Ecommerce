"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, MapPin, ShieldCheck, Package, Clock } from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";
import { apiClient } from "../../lib/api-client";
import type { PublicSettingsResponse } from "../../lib/curated";

interface ShippingMethodItem {
  id: string;
  name: string;
  description?: string | null;
  baseRate: number;
  freeThreshold?: number | null;
  estimatedDaysMin?: number | null;
  estimatedDaysMax?: number | null;
  zone?: { id: string; name: string } | null;
}

const FALLBACK_METHODS: ShippingMethodItem[] = [
  {
    id: "dhaka-standard",
    name: "Dhaka Metro Standard",
    description: "Doorstep delivery across Dhaka City Corporation areas.",
    baseRate: 70,
    freeThreshold: 5000,
    estimatedDaysMin: 1,
    estimatedDaysMax: 2,
    zone: { id: "dhaka", name: "Inside Dhaka" },
  },
  {
    id: "dhaka-suburbs",
    name: "Dhaka Suburbs Express",
    description: "Savar, Gazipur, Keraniganj, Narayanganj, and Tongi.",
    baseRate: 110,
    freeThreshold: 5000,
    estimatedDaysMin: 2,
    estimatedDaysMax: 3,
    zone: { id: "suburbs", name: "Dhaka Suburbs" },
  },
  {
    id: "nationwide",
    name: "Nationwide Courier Delivery",
    description: "All 64 districts across Bangladesh via verified courier partners.",
    baseRate: 140,
    freeThreshold: 5000,
    estimatedDaysMin: 3,
    estimatedDaysMax: 5,
    zone: { id: "bd", name: "Outside Dhaka" },
  },
];

export default function ShippingPage() {
  const [methods, setMethods] = useState<ShippingMethodItem[]>(FALLBACK_METHODS);
  const [freeThreshold, setFreeThreshold] = useState<number>(5000);
  const [processingDays, setProcessingDays] = useState<number>(2);
  const [policyNotice, setPolicyNotice] = useState<string>(
    "Standard delivery within 1–2 business days inside Dhaka and 3–5 business days outside Dhaka.",
  );

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      apiClient.get<PublicSettingsResponse>("/settings/public", { skipAuth: true }),
      apiClient.get<ShippingMethodItem[]>("/shipping/methods", { skipAuth: true }),
    ]).then(([settingsRes, methodsRes]) => {
      if (!active) return;
      if (settingsRes.status === "fulfilled" && settingsRes.value) {
        if (typeof settingsRes.value.free_shipping_threshold === "number") {
          setFreeThreshold(settingsRes.value.free_shipping_threshold);
        }
        if (typeof settingsRes.value.estimated_processing_days === "number") {
          setProcessingDays(settingsRes.value.estimated_processing_days);
        }
        if (typeof settingsRes.value.shipping_policy_notice === "string" && settingsRes.value.shipping_policy_notice.trim()) {
          setPolicyNotice(settingsRes.value.shipping_policy_notice);
        }
      }
      if (
        methodsRes.status === "fulfilled" &&
        Array.isArray(methodsRes.value) &&
        methodsRes.value.length > 0
      ) {
        setMethods(methodsRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Shipping & Delivery"
          description={policyNotice}
          breadcrumbs={[{ label: "Shipping & Delivery" }]}
          meta={[
            { label: "Free Shipping", value: `BDT ${freeThreshold.toLocaleString()}+` },
            { label: "Dispatch SLA", value: `Within ${processingDays} Days` },
          ]}
        />

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          {/* Live Delivery Rates Table */}
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  Delivery zones &amp; shipping rates
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Exact shipping fee is calculated automatically at checkout based on your delivery district.
                </p>
              </div>
              <Link
                href="/track-order"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-bold hover:bg-[#1E40AF] transition-colors min-h-[44px]"
              >
                <Truck className="w-4 h-4" aria-hidden="true" />
                <span>Track an Order</span>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Method</th>
                    <th className="px-6 py-3.5">Zone</th>
                    <th className="px-6 py-3.5">Estimated Delivery</th>
                    <th className="px-6 py-3.5">Shipping Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {methods.map((m) => (
                    <tr key={m.id}>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-[#0F172A]">{m.name}</div>
                        {m.description ? (
                          <div className="text-xs text-slate-500 mt-0.5">{m.description}</div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                          {m.zone?.name || "Bangladesh"}
                        </span>
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {m.estimatedDaysMin && m.estimatedDaysMax
                          ? `${m.estimatedDaysMin}–${m.estimatedDaysMax} business days`
                          : "2–5 business days"}
                      </td>
                      <td className="px-6 py-4 font-bold text-[#0F172A] tabular-nums">
                        {Number(m.baseRate) === 0
                          ? "Free"
                          : `BDT ${Number(m.baseRate).toLocaleString()}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fulfillment Standards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-4">
                <Package className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Tamper-evident packaging
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every smartphone, laptop, and accessory ships in shock-resistant bubble wrap with an A to Z security seal and printed VAT invoice.
              </p>
            </article>

            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center mb-4">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Same-day order cut-off
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Orders confirmed before 3:00 PM (Saturday–Thursday) enter same-day dispatch processing. Friday and public holiday orders ship the next morning.
              </p>
            </article>

            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Open-box inspection on COD
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Verify the outer seal and model label in front of the delivery rider before paying Cash on Delivery. Report any discrepancy immediately.
              </p>
            </article>
          </div>
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
