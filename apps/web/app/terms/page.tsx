"use client";

import React from "react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";

const LEGAL_SECTIONS = [
  {
    id: "terms",
    title: "1. Terms of Service",
    paragraphs: [
      "By accessing or placing an order on A to Z Ecommerce (operated by A2Z Retail & Logistics Ltd.), you agree to these terms, our shipping standards, and our 7-day return policy.",
      "All prices are listed in Bangladeshi Taka (BDT) and include applicable statutory charges unless stated otherwise. Product availability, promotional pricing, and flash-sale allocations are confirmed once your order is verified.",
    ],
  },
  {
    id: "orders-payments",
    title: "2. Orders, Pricing & Payments",
    paragraphs: [
      "We reserve the right to cancel or adjust orders affected by obvious typographical pricing errors, out-of-stock distributor allocations, or suspected fraudulent payment activity. Any prepaid amount on a cancelled order is refunded in full.",
      "Online card and mobile wallet payments are processed through PCI-DSS compliant payment gateways. We never store your full card number, CVV, or mobile banking PIN on our servers.",
    ],
  },
  {
    id: "privacy",
    title: "3. Privacy Policy & Data We Collect",
    paragraphs: [
      "We collect only the information needed to fulfill orders, deliver parcels, and support your warranty claims: your name, phone number, email address, delivery address, and order history.",
      "We do not sell or rent customer personal data to third-party brokers. Essential delivery details (recipient name, phone, and address) are shared strictly with our courier partners to complete delivery.",
    ],
  },
  {
    id: "security",
    title: "4. Account Security & Your Rights",
    paragraphs: [
      "All traffic between your browser or mobile app and our API is encrypted over HTTPS/TLS. Passwords are stored using modern one-way cryptographic hashing.",
      "You may update your profile details, request an export of your order data, or permanently deactivate your account at any time from your Account settings or by emailing support@az-ecommerce.com.",
    ],
  },
  {
    id: "cookies",
    title: "5. Cookies & App Diagnostics",
    paragraphs: [
      "Our storefront uses essential cookies and local storage to preserve your shopping cart, authentication session, and language preference (English / বাংলা).",
      "Anonymous crash and performance diagnostics may be used to improve app stability and page load speeds without exposing your personal payment or address data.",
    ],
  },
];

export default function TermsPrivacyPage() {
  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Terms & Privacy Policy"
          description="Plain-language terms governing orders, warranty coverage, and how A to Z Ecommerce protects your personal data."
          breadcrumbs={[{ label: "Terms & Privacy Policy" }]}
          meta={[
            { label: "Effective Date", value: "Dec 2026" },
            { label: "Jurisdiction", value: "Bangladesh" },
          ]}
        />

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sticky Table of Contents */}
            <aside className="lg:col-span-3 lg:sticky lg:top-24 rounded-2xl bg-white border border-slate-200 p-5">
              <h2 className="text-xs font-bold text-slate-500 mb-3">
                On this page
              </h2>
              <nav aria-label="Legal sections">
                <ul className="space-y-1.5 text-sm">
                  {LEGAL_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="block py-1.5 px-2.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-[#1D4ED8] font-medium transition-colors"
                      >
                        {sec.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>

            {/* Long-form Legal Content */}
            <article className="lg:col-span-9 rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 divide-y divide-slate-200">
              {LEGAL_SECTIONS.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="py-7 first:pt-0 last:pb-0 scroll-mt-24"
                >
                  <h2 className="text-xl font-extrabold text-[#0F172A]">
                    {sec.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
                    {sec.paragraphs.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </section>
              ))}
            </article>
          </div>
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
