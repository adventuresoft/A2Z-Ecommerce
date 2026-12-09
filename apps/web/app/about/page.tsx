"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  Truck,
  Award,
  Headphones,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  PackageCheck,
  Clock,
  Phone,
  Mail,
  ChevronRight,
  Lock,
} from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import { apiClient } from "../../lib/api-client";
import type { PublicSettingsResponse } from "../../lib/curated";

interface BrandPartner {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
}

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
)
  .replace(/\/api\/v1\/?$/, "")
  .replace(/\/+$/, "");

function resolveBrandLogo(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim();
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `${API_ORIGIN}${cleaned.startsWith("/") ? cleaned : `/${cleaned}`}`;
}

const QUALITY_STAGES = [
  {
    step: "01",
    title: "Authorized distributor sourcing",
    detail:
      "Every batch is procured strictly from official national distributors and verified brand channels—never open-market or grey-import lots.",
  },
  {
    step: "02",
    title: "Pre-dispatch QA & serial logging",
    detail:
      "Our Dhaka fulfillment desk inspects factory seals and logs IMEI/serial numbers directly onto your digital VAT invoice.",
  },
  {
    step: "03",
    title: "Tamper-evident nationwide shipping",
    detail:
      "Shock-resistant packaging with A to Z security seals delivered in 1–2 days across Dhaka Metro and 3–5 days across all 64 districts.",
  },
  {
    step: "04",
    title: "Accountable local after-sales care",
    detail:
      "7-day replacement window for DOA or transit defects, backed by official brand warranty and our Gulshan-1 service desk.",
  },
];

export default function AboutPage() {
  const [storeName, setStoreName] = useState("A to Z Ecommerce");
  const [storeLegalName, setStoreLegalName] = useState(
    "A2Z Retail & Logistics Ltd.",
  );
  const [storeAddress, setStoreAddress] = useState(
    "Gulshan-1, Dhaka 1212, Bangladesh",
  );
  const [hotline, setHotline] = useState("09678-123456");
  const [email, setEmail] = useState("support@az-ecommerce.com");
  const [returnWindowDays, setReturnWindowDays] = useState<number>(7);
  const [brands, setBrands] = useState<BrandPartner[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      apiClient.get<PublicSettingsResponse>("/settings/public", { skipAuth: true }),
      apiClient.get<BrandPartner[]>("/brands/public?showOnHome=true", {
        skipAuth: true,
      }),
    ]).then(([settingsRes, brandsRes]) => {
      if (!active) return;

      if (settingsRes.status === "fulfilled" && settingsRes.value) {
        const res = settingsRes.value;
        if (typeof res.store_name === "string" && res.store_name.trim()) {
          setStoreName(res.store_name);
        }
        if (
          typeof res.store_legal_name === "string" &&
          res.store_legal_name.trim()
        ) {
          setStoreLegalName(res.store_legal_name);
        }
        if (typeof res.contact_phone === "string" && res.contact_phone.trim()) {
          setHotline(res.contact_phone);
        }
        if (typeof res.contact_email === "string" && res.contact_email.trim()) {
          setEmail(res.contact_email);
        }
        if (typeof res.return_window_days === "number") {
          setReturnWindowDays(res.return_window_days);
        }
        const parts = [
          res.store_address,
          res.store_city,
          res.store_postal_code,
          res.store_country,
        ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);
        if (parts.length > 0) {
          setStoreAddress(parts.join(", "));
        }
      }

      if (brandsRes.status === "fulfilled" && Array.isArray(brandsRes.value)) {
        setBrands(brandsRes.value.slice(0, 8));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <StorefrontShell>
      <main className="bg-[#F8FAFC]">
        {/* 1. Executive Dark Navy Hero Stage */}
        <section className="relative overflow-hidden bg-[#0B1120] text-white border-b border-slate-800">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-tech-grid opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-16 h-96 w-96 rounded-full bg-[#1D4ED8]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#EA580C]/15 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <li>
                  <Link
                    href="/"
                    className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
                  >
                    Home
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span className="text-slate-200 font-semibold" aria-current="page">
                    About Us
                  </span>
                </li>
              </ol>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Narrative */}
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-blue-300">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Direct Single-Vendor Tech Storefront</span>
                </span>

                <h1 className="mt-5 text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
                  Genuine electronics, honest pricing, and real local accountability.
                </h1>

                <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  Built in Dhaka by <strong className="text-white font-semibold">{storeLegalName}</strong>,{" "}
                  {storeName} removes the guesswork from buying smartphones, laptops, audio gear,
                  and workspace essentials online in Bangladesh.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold transition-colors min-h-[46px]"
                  >
                    <span>Explore Catalog</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/brands"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors min-h-[46px]"
                  >
                    <span>Official Brand Partners</span>
                  </Link>
                </div>
              </div>

              {/* Right Executive Verification Panel */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 sm:p-8 shadow-2xl">
                  <div className="flex items-center gap-3.5 pb-6 border-b border-white/10">
                    <div className="h-12 w-12 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                      <Image
                        src="/images/Logo.png"
                        alt="A to Z Ecommerce Logo"
                        width={44}
                        height={44}
                        className="object-contain w-full h-full"
                      />
                    </div>
                    <div>
                      <p className="text-base font-extrabold text-white leading-tight">
                        {storeName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{storeLegalName}</p>
                    </div>
                  </div>

                  <dl className="mt-6 grid grid-cols-2 gap-5">
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                      <dt className="text-xs text-slate-400">Nationwide Reach</dt>
                      <dd className="mt-1 text-2xl font-black text-white tabular-nums">
                        64 Districts
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                      <dt className="text-xs text-slate-400">Authenticity</dt>
                      <dd className="mt-1 text-2xl font-black text-emerald-400 tabular-nums">
                        100% Genuine
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                      <dt className="text-xs text-slate-400">Replacement Window</dt>
                      <dd className="mt-1 text-2xl font-black text-white tabular-nums">
                        {returnWindowDays} Days
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                      <dt className="text-xs text-slate-400">Support Desk</dt>
                      <dd className="mt-1 text-2xl font-black text-amber-400 tabular-nums">
                        7 Days / Wk
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Why Single-Vendor & 4-Stage Quality Ledger */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <p className="text-xs font-bold text-[#1D4ED8] tracking-wide">
                Our Operating Model
              </p>
              <h2 className="mt-2.5 text-2xl sm:text-4xl font-black text-[#0F172A] tracking-tight leading-[1.15]">
                Zero anonymous third-party sellers. One accountable storefront.
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                On open marketplaces, customers rarely know who actually packed their device or
                whether the warranty card inside is valid. We built A to Z Ecommerce differently:
                we curate, stock, inspect, and ship every order directly from our own Dhaka hub.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>Factory-sealed units with verifiable IMEI and serial records</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>Open-box outer seal check available on Cash on Delivery orders</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>Direct warranty assistance through our Gulshan-1 service desk</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <ol className="space-y-4">
                {QUALITY_STAGES.map((stage) => (
                  <li
                    key={stage.step}
                    className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 flex items-start gap-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)]"
                  >
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] text-sm font-black tabular-nums shrink-0">
                      {stage.step}
                    </span>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#0F172A]">
                        {stage.title}
                      </h3>
                      <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                        {stage.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 3. Asymmetric Bento Value Pillars */}
        <section className="bg-white border-y border-slate-200/90 py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-[#EA580C] tracking-wide">
                What Sets Us Apart
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                Engineered for trust from product page to warranty claim
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Large Feature 1 */}
              <article className="lg:col-span-7 rounded-3xl bg-[#0F172A] text-white p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#1D4ED8] text-white">
                    <Award className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl sm:text-2xl font-extrabold tracking-tight">
                    Official Brand Warranty Integrity
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                    Every laptop, smartphone, monitor, and audio device lists its exact warranty
                    tier upfront—whether Official Brand Warranty or A to Z Seller Warranty—with
                    downloadable VAT invoices stored permanently in your account.
                  </p>
                </div>
                <div className="mt-7 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-slate-300">
                    3–7 business day diagnostic turnaround
                  </span>
                  <Link
                    href="/warranty"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <span>Read Warranty Policy</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>

              {/* Feature 2 */}
              <article className="lg:col-span-5 rounded-3xl bg-[#EFF6FF] border border-blue-200/70 p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white text-[#1D4ED8] shadow-sm">
                    <Truck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-extrabold text-[#0F172A]">
                    Fast 64-District Fulfillment
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                    Same-day dispatch cut-off at 3:00 PM for Dhaka Metro orders, with tracked
                    consignment updates via SMS and app notifications.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white p-3.5 border border-blue-100">
                    <p className="text-[11px] font-semibold text-slate-500">Dhaka Metro</p>
                    <p className="mt-0.5 text-base font-black text-[#0F172A] tabular-nums">
                      1–2 Days
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3.5 border border-blue-100">
                    <p className="text-[11px] font-semibold text-slate-500">Nationwide</p>
                    <p className="mt-0.5 text-base font-black text-[#0F172A] tabular-nums">
                      3–5 Days
                    </p>
                  </div>
                </div>
              </article>

              {/* Feature 3 */}
              <article className="lg:col-span-6 rounded-3xl bg-[#F8FAFC] border border-slate-200 p-7 sm:p-8 flex items-start gap-4">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white border border-slate-200 text-emerald-700 shrink-0">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-[#0F172A]">
                    Protected Payments &amp; COD Flexibility
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Pay with Cash on Delivery nationwide, Visa/Mastercard, bKash, Nagad, or
                    Rocket through PCI-DSS compliant gateways. Your payment credentials are never
                    stored on our servers.
                  </p>
                </div>
              </article>

              {/* Feature 4 */}
              <article className="lg:col-span-6 rounded-3xl bg-[#F8FAFC] border border-slate-200 p-7 sm:p-8 flex items-start gap-4">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#EA580C] shrink-0">
                  <Headphones className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-[#0F172A]">
                    Specialist Technical Support, 7 Days a Week
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Whether you need RAM compatibility advice before buying or help tracking a
                    shipment, our Dhaka support engineers answer calls and emails from 10:00 AM
                    to 08:00 PM daily.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 4. Official Brand Partners Social Proof */}
        {brands.length > 0 ? (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#1D4ED8] tracking-wide">
                  Authorized Distribution
                </p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                  Trusted by leading global brands
                </h2>
              </div>
              <Link
                href="/brands"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors"
              >
                <span>View all partners</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {brands.map((brand) => {
                const logoSrc = resolveBrandLogo(brand.logoUrl);
                return (
                  <Link
                    key={brand.id}
                    href={`/brand/${brand.slug}`}
                    className="group rounded-2xl bg-white border border-slate-200/90 px-5 py-6 flex flex-col items-center justify-center gap-3 hover:border-[#1D4ED8]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    <div className="h-10 flex items-center justify-center">
                      {logoSrc ? (
                        <img
                          src={logoSrc}
                          alt={`${brand.name} logo`}
                          loading="lazy"
                          className="max-h-9 max-w-[120px] object-contain"
                        />
                      ) : (
                        <span className="text-base font-black text-[#0F172A]">
                          {brand.name}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-500 group-hover:text-[#1D4ED8] transition-colors">
                      {brand.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 5. Dhaka Headquarters & Direct Contact */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-4">
          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-7 sm:p-10">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dhaka Operations &amp; Support Hub</span>
                </span>

                <h2 className="mt-4 text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                  Visit or contact our team directly
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Drop by our Gulshan-1 desk for self-pickup, warranty diagnostics, or product
                  consultations—or reach us instantly by phone and email.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                    <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Address</span>
                    </p>
                    <p className="mt-1.5 font-bold text-[#0F172A] leading-snug">
                      {storeAddress}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                    <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                      <span>Operating Hours</span>
                    </p>
                    <p className="mt-1.5 font-bold text-[#0F172A] leading-snug">
                      10:00 AM – 08:00 PM (7 Days)
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#0F172A] text-white p-7 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-extrabold">Direct Support Channels</h3>
                  <a
                    href={`tel:${hotline.replace(/[^+\d]/g, "")}`}
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 transition-colors min-h-[52px]"
                  >
                    <span className="w-9 h-9 rounded-xl bg-[#1D4ED8] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-white" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] text-slate-300">Customer Helpline</p>
                      <p className="text-sm font-bold text-white tabular-nums">{hotline}</p>
                    </div>
                  </a>

                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 transition-colors min-h-[52px]"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 text-sky-300" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] text-slate-300">Support Email</p>
                      <p className="text-sm font-bold text-white">{email}</p>
                    </div>
                  </a>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-4 border-t border-white/10">
                  <Link
                    href="/faq"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0F172A] hover:bg-slate-100 text-xs font-bold transition-colors min-h-[40px]"
                  >
                    <span>Help Center</span>
                  </Link>
                  <Link
                    href="/track-order"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors min-h-[40px]"
                  >
                    <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Track Order</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </StorefrontShell>
  );
}
