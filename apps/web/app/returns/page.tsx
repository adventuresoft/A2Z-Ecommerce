"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, PackageCheck, Clock, Wallet } from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";
import { apiClient } from "../../lib/api-client";
import type { PublicSettingsResponse } from "../../lib/curated";

const ELIGIBLE_CONDITIONS = [
  "Product arrived physically damaged, cracked, or dead-on-arrival (DOA).",
  "Wrong model, color, storage capacity, or variant delivered.",
  "Missing boxed accessories, chargers, or advertised bundle items.",
  "Verified manufacturing defect discovered within the return window.",
  "Unopened item with intact factory seal and original VAT invoice.",
];

const NON_RETURNABLE_ITEMS = [
  "Software licenses, digital gift cards, and activated subscription keys.",
  "Opened in-ear earphones or hygiene-sensitive wearables unless defective.",
  "Items damaged due to liquid spill, unauthorized repair, or misuse.",
  "Products returned without original serial/IMEI packaging or invoice.",
];

const REPLACEMENT_STEPS = [
  {
    step: "1",
    title: "Report within the return window",
    detail:
      "Call our helpline or email support with your order number and an unboxing photo or short clip showing the issue.",
  },
  {
    step: "2",
    title: "Pickup or drop-off",
    detail:
      "Inside Dhaka, our rider picks up the parcel at no charge for defective/wrong items. Outside Dhaka, ship via our partner courier.",
  },
  {
    step: "3",
    title: "Quality inspection (24–48 hrs)",
    detail:
      "Our technical QA team verifies serial/IMEI, accessories, and reported fault at our Gulshan-1 fulfillment center.",
  },
  {
    step: "4",
    title: "Instant replacement or refund",
    detail:
      "Choose a brand-new replacement unit, store credit, or a direct refund to your original payment method.",
  },
];

export default function ReturnsPage() {
  const [returnWindowDays, setReturnWindowDays] = useState<number>(7);

  useEffect(() => {
    let active = true;
    apiClient
      .get<PublicSettingsResponse>("/settings/public", { skipAuth: true })
      .then((res) => {
        if (active && typeof res?.return_window_days === "number") {
          setReturnWindowDays(res.return_window_days);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Returns & Replacement"
          description="Simple, transparent returns when something arrives damaged, incomplete, or not what you ordered."
          breadcrumbs={[{ label: "Returns & Replacement" }]}
          meta={[
            { label: "Return Window", value: `${returnWindowDays} Days` },
            { label: "QA Inspection", value: "24–48 Hours" },
          ]}
        />

        {/* Eligibility Comparison */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Eligible for Return or Replacement
                  </h2>
                  <p className="text-xs text-slate-500">
                    Covered within {returnWindowDays} days of delivery
                  </p>
                </div>
              </div>
              <ul className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {ELIGIBLE_CONDITIONS.map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                  <XCircle className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Non-Returnable Exceptions
                  </h2>
                  <p className="text-xs text-slate-500">
                    Standard manufacturer warranty still applies where eligible
                  </p>
                </div>
              </div>
              <ul className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {NON_RETURNABLE_ITEMS.map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <XCircle
                      className="w-4 h-4 text-rose-500 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4-Step Replacement Process */}
          <div className="mt-12">
            <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
              How replacement works
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Follow these four steps so our fulfillment desk can resolve your request without back-and-forth delays.
            </p>
            <ol className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {REPLACEMENT_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-2xl bg-white border border-slate-200 p-6"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Refund Timelines Table */}
          <div className="mt-12 rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  Refund methods &amp; settlement time
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Measured from the moment QA approves your returned item.
                </p>
              </div>
              <Link
                href="/account/orders"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] text-sm font-bold hover:bg-blue-100 transition-colors min-h-[44px]"
              >
                <PackageCheck className="w-4 h-4" aria-hidden="true" />
                <span>View My Orders</span>
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Payment Method</th>
                    <th className="px-6 py-3.5">Refund Channel</th>
                    <th className="px-6 py-3.5">Estimated Timeline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0F172A]">bKash / Nagad / Rocket</td>
                    <td className="px-6 py-4">Original mobile wallet</td>
                    <td className="px-6 py-4 tabular-nums font-medium">2–3 business days</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0F172A]">Visa / Mastercard</td>
                    <td className="px-6 py-4">Card issuing bank reversal</td>
                    <td className="px-6 py-4 tabular-nums font-medium">5–7 business days</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0F172A]">Cash on Delivery</td>
                    <td className="px-6 py-4">bKash / Bank Transfer / Store Credit</td>
                    <td className="px-6 py-4 tabular-nums font-medium">2–3 business days</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
            <div className="flex items-start gap-3 rounded-xl bg-slate-100/80 p-4">
              <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Tip: Record a quick 15-second unboxing video when receiving fragile electronics so any transit damage claim can be approved immediately.
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-slate-100/80 p-4">
              <Wallet className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Return shipping is free for damaged, defective, or wrong items. For change-of-mind returns on unopened goods, standard courier charges apply.
              </p>
            </div>
          </div>
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
