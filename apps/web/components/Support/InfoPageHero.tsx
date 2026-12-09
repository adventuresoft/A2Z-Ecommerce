"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Phone, Mail, Clock } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface InfoPageHeroProps {
  title: string;
  description: string;
  breadcrumbs: BreadcrumbItem[];
  meta?: Array<{ label: string; value: string }>;
  children?: React.ReactNode;
}

export function InfoPageHero({
  title,
  description,
  breadcrumbs,
  meta,
  children,
}: InfoPageHeroProps) {
  return (
    <section className="relative border-b border-slate-200/90 bg-white overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-tech-grid-light opacity-65 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
      />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
            <li>
              <Link
                href="/"
                className="hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
              >
                Home
              </Link>
            </li>
            {breadcrumbs.map((crumb, idx) => (
              <li key={crumb.label} className="inline-flex items-center gap-1.5">
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                {crumb.href && idx < breadcrumbs.length - 1 ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-slate-900 font-semibold" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-[#0F172A] leading-[1.12]">
              {title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {description}
            </p>
            {children ? <div className="mt-6">{children}</div> : null}
          </div>

          {meta && meta.length > 0 ? (
            <div className="lg:col-span-4">
              <dl className="grid grid-cols-2 gap-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-5 lg:pt-0 lg:pl-7">
                {meta.map((item) => (
                  <div key={item.label}>
                    <dt className="text-xs font-medium text-slate-500">{item.label}</dt>
                    <dd className="mt-1 text-base sm:text-lg font-bold text-[#0F172A] tabular-nums">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function SupportContactStrip({
  hotline = "09678-123456",
  email = "support@az-ecommerce.com",
  hours = "10:00 AM – 08:00 PM (7 Days)",
}: {
  hotline?: string;
  email?: string;
  hours?: string;
}) {
  return (
    <section
      aria-label="Customer support contact"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="rounded-2xl bg-[#0F172A] text-white p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Still need a hand with an order or product?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
            Our Dhaka support desk answers calls and emails seven days a week for order status, warranty claims, and technical guidance.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <a
            href={`tel:${hotline.replace(/[^+\d]/g, "")}`}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold transition-colors min-h-[44px]"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">{hotline}</span>
          </a>
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors min-h-[44px]"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>{email}</span>
          </a>
          <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 text-slate-300 text-xs font-medium min-h-[44px]">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>{hours}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
