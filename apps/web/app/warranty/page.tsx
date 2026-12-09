"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, FileText, Wrench, CheckCircle2, AlertTriangle } from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";

const COVERAGE_TYPES = [
  {
    title: "Official Brand Warranty",
    duration: "12–24 Months",
    summary:
      "Honored directly at authorized brand service centers across Bangladesh as well as through A to Z Ecommerce drop-off assistance.",
    highlights: [
      "Original manufacturer spare parts and certified diagnostics",
      "IMEI / serial number verifiable with the brand portal",
      "Zero service labor fee for covered manufacturing faults",
    ],
  },
  {
    title: "A to Z Seller Warranty",
    duration: "3–12 Months",
    summary:
      "Backed directly by our Gulshan-1 technical service desk for select accessories, imports, and workstation peripherals.",
    highlights: [
      "Fast 3–7 business day diagnostic and repair turnaround",
      "Direct unit replacement if a verified hardware fault cannot be repaired",
      "Dedicated ticket tracking via phone or email",
    ],
  },
];

const CLAIM_STEPS = [
  {
    step: "1",
    title: "Verify your invoice & serial",
    detail:
      "Locate your digital or printed A to Z invoice and confirm the warranty period listed for your product.",
  },
  {
    step: "2",
    title: "Open a support ticket",
    detail:
      "Call 09678-123456 or email support@az-ecommerce.com with your order number, serial/IMEI, and fault description.",
  },
  {
    step: "3",
    title: "Drop off or courier the device",
    detail:
      "Bring the product with its original box to our Gulshan-1 desk or send it securely via courier.",
  },
  {
    step: "4",
    title: "Repair or replacement",
    detail:
      "Our engineers or the authorized brand center diagnose, repair, or replace the unit within 3–10 business days.",
  },
];

const EXCLUSIONS = [
  "Physical impact damage, cracked displays, bent pins, or broken hinges.",
  "Liquid ingress, moisture corrosion, or electrical surge damage.",
  "Devices opened, rooted, or repaired by an unauthorized third-party technician.",
  "Normal battery capacity wear or cosmetic scratches from everyday use.",
];

export default function WarrantyPage() {
  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Warranty & Support"
          description="Every genuine product sold at A to Z Ecommerce is backed by clear warranty coverage and reliable local after-sales care."
          breadcrumbs={[{ label: "Warranty & Support" }]}
          meta={[
            { label: "Genuine Sourcing", value: "100% Verified" },
            { label: "Diagnostics SLA", value: "3–7 Days" },
          ]}
        />

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          {/* Warranty Tiers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {COVERAGE_TYPES.map((tier) => (
              <article
                key={tier.title}
                className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <h2 className="text-lg font-extrabold text-[#0F172A]">
                      {tier.title}
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold tabular-nums shrink-0">
                    {tier.duration}
                  </span>
                </div>
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                  {tier.summary}
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                  {tier.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* Step-by-Step Claim Flow */}
          <div>
            <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
              How to claim warranty service
            </h2>
            <ol className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {CLAIM_STEPS.map((s) => (
                <li
                  key={s.step}
                  className="rounded-2xl bg-white border border-slate-200 p-6"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#0F172A] text-white text-xs font-extrabold tabular-nums">
                    {s.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#0F172A]">{s.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {s.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Required Docs & Exclusions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  What to keep ready
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <Wrench className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Original A to Z Ecommerce invoice (digital PDF or printed copy)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Wrench className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Intact product box with matching serial number or IMEI sticker</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Wrench className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Manufacturer warranty card (for official brand warranty items)</span>
                </li>
              </ul>
              <Link
                href="/brands"
                className="mt-6 inline-flex items-center text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Browse Official Brand Partners
              </Link>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-amber-50/60 border border-amber-200/80 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-amber-700" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  What is not covered
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {EXCLUSIONS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0 mt-2" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
