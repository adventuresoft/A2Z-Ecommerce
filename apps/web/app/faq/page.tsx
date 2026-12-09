"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ChevronDown,
  Truck,
  RotateCcw,
  ShieldCheck,
  CreditCard,
  PackageSearch,
} from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";

type FaqCategory = "All" | "Orders & Delivery" | "Payments" | "Returns" | "Warranty" | "Account";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "All">;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES: FaqCategory[] = [
  "All",
  "Orders & Delivery",
  "Payments",
  "Returns",
  "Warranty",
  "Account",
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "delivery-time",
    category: "Orders & Delivery",
    question: "How long does delivery take inside Dhaka and across Bangladesh?",
    answer:
      "Orders inside Dhaka Metro are dispatched within 24 hours and typically delivered in 1–2 business days. Nationwide deliveries outside Dhaka take 3–5 business days through our verified courier partners.",
  },
  {
    id: "track-order",
    category: "Orders & Delivery",
    question: "How can I track my order after checkout?",
    answer:
      "Once your parcel is handed to the courier, you receive an SMS and email with your consignment number. Enter it anytime on our Track Your Order page or check the live timeline inside My Account → Orders.",
  },
  {
    id: "payment-methods",
    category: "Payments",
    question: "Which payment methods are accepted?",
    answer:
      "We accept Cash on Delivery (COD) nationwide, Visa and Mastercard debit/credit cards, and mobile financial services including bKash, Nagad, and Rocket through our PCI-DSS compliant payment gateway.",
  },
  {
    id: "cod-limit",
    category: "Payments",
    question: "Is Cash on Delivery available on high-value electronics?",
    answer:
      "Cash on Delivery is available on eligible orders up to BDT 50,000. For flagship laptops or bulk corporate orders, a small advance verification or full online payment may be requested before dispatch.",
  },
  {
    id: "return-window",
    category: "Returns",
    question: "What is the return and replacement window?",
    answer:
      "You can request a return or replacement within 7 days of delivery if the item arrives damaged, defective, incomplete, or different from what you ordered. Keep the original box, accessories, and invoice intact.",
  },
  {
    id: "refund-timeline",
    category: "Returns",
    question: "How long does a refund take once a return is approved?",
    answer:
      "After our QA desk inspects the returned item (1–2 business days), mobile wallet refunds (bKash/Nagad) settle within 2–3 business days and bank/card reversals settle within 5–7 business days.",
  },
  {
    id: "official-warranty",
    category: "Warranty",
    question: "Are products covered by official brand warranty?",
    answer:
      "Yes. Every product sold on A to Z Ecommerce is sourced from authorized distributors or official brand channels and carries either an Official Brand Warranty or A to Z Seller Warranty, clearly stated on the product page and invoice.",
  },
  {
    id: "claim-warranty",
    category: "Warranty",
    question: "How do I submit a warranty claim?",
    answer:
      "Bring or courier the product with its original invoice and serial/IMEI box to our Gulshan-1 service desk, or contact our helpline to schedule a pickup. Standard diagnostics take 3–7 business days.",
  },
  {
    id: "cancel-order",
    category: "Account",
    question: "Can I cancel or modify my order after placing it?",
    answer:
      "Orders in Pending or Confirmed status can be cancelled directly from your Orders page or by calling our helpline before courier handover. Once shipped, cancellation is handled as a standard return.",
  },
  {
    id: "invoice-copy",
    category: "Account",
    question: "Where can I download a VAT/official invoice for my purchase?",
    answer:
      "A digital invoice is emailed immediately after order confirmation and remains downloadable anytime from My Account → Orders → Order Details.",
  },
];

const QUICK_LINKS = [
  {
    href: "/track-order",
    title: "Track Your Order",
    desc: "Check live courier status with your tracking number.",
    icon: PackageSearch,
  },
  {
    href: "/shipping",
    title: "Shipping & Delivery",
    desc: "Delivery zones, charges, and free shipping threshold.",
    icon: Truck,
  },
  {
    href: "/returns",
    title: "Returns & Replacement",
    desc: "7-day return eligibility and refund timelines.",
    icon: RotateCcw,
  },
  {
    href: "/warranty",
    title: "Warranty & Support",
    desc: "Official brand coverage and service claim steps.",
    icon: ShieldCheck,
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<FaqCategory>("All");
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = activeCategory === "All" || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Help Center & FAQ"
          description="Straight answers on delivery timelines, Cash on Delivery, 7-day replacements, and official brand warranties."
          breadcrumbs={[{ label: "Help Center & FAQ" }]}
          meta={[
            { label: "Support Hours", value: "10 AM – 8 PM" },
            { label: "Return Window", value: "7 Days" },
          ]}
        >
          <div className="relative max-w-xl">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="faq-search" className="sr-only">
              Search help topics
            </label>
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search delivery, bKash refund, warranty claim..."
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </InfoPageHero>

        {/* Quick Self-Service Shortcuts */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-2xl bg-white border border-slate-200/90 p-5 hover:border-[#1D4ED8]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-3.5">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Filterable FAQ Accordion */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-slate-200">
            {FAQ_CATEGORIES.map((category) => {
              const active = category === activeCategory;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={active}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors min-h-[40px] cursor-pointer ${
                    active
                      ? "bg-[#0F172A] text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="mt-6 divide-y divide-slate-200 border-b border-slate-200">
            {filteredFaqs.length === 0 ? (
              <div className="py-12 text-center">
                <CreditCard className="w-8 h-8 text-slate-300 mx-auto mb-3" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#0F172A]">
                  No matching answers for &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try a broader keyword or reach our support team directly below.
                </p>
              </div>
            ) : (
              filteredFaqs.map((item) => {
                const isOpen = openId === item.id;
                return (
                  <div key={item.id} className="py-5">
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${item.id}`}
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                      >
                        <span className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                          <span className="inline-flex w-fit px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {item.category}
                          </span>
                          <span className="text-base font-bold text-[#0F172A]">
                            {item.question}
                          </span>
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#1D4ED8]" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen ? (
                      <div
                        id={`faq-panel-${item.id}`}
                        className="mt-3 pl-0 sm:pl-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl"
                      >
                        {item.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
