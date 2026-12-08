"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";

export interface PromoGifBanner {
  id: string;
  imageUrl: string;
  alt: string;
  href: string;
}

const PROMO_GIF_BANNERS: PromoGifBanner[] = [
  {
    id: "promo-flash-sale",
    imageUrl: "/images/promo/promo-flash-sale.gif",
    alt: "Live Flash Sale — Up to 60% off smartphones, laptops, and audio gear",
    href: "/flash-sale",
  },
  {
    id: "promo-smart-home",
    imageUrl: "/images/promo/promo-smart-home.gif",
    alt: "Smart Tech & Appliances — Official warranty and 0% EMI",
    href: "/shop",
  },
  {
    id: "promo-freelance-hub",
    imageUrl: "/images/promo/promo-freelance-hub.gif",
    alt: "Book Local Verified Freelancers & Pro Services — 0% commission",
    href: "/hire",
  },
];

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PromoGrid() {
  const prefersReducedMotion = useSafeReducedMotion();

  return (
    <section
      id="promo"
      aria-label="Featured promotional campaigns"
      className="relative py-6 sm:py-8 lg:py-10 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {PROMO_GIF_BANNERS.map((banner, idx) => (
            <motion.div
              key={banner.id}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 20, scale: 0.985 }
              }
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.55,
                delay: prefersReducedMotion ? 0 : idx * 0.09,
                ease: EDITORIAL_EASE,
              }}
            >
              <Link
                href={banner.href}
                aria-label={banner.alt}
                className="group relative block aspect-[21/11] rounded-[18px] sm:rounded-[20px] overflow-hidden bg-slate-950 border border-slate-200/80 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-16px_rgba(15,23,42,0.26)] hover:border-slate-300/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <img
                  src={banner.imageUrl}
                  alt={banner.alt}
                  loading="lazy"
                  decoding="async"
                  className={`w-full h-full object-cover select-none ${
                    prefersReducedMotion
                      ? ""
                      : "transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  }`}
                />

                {/* Subtle inner frame polish */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[18px] sm:rounded-[20px] ring-1 ring-inset ring-white/10"
                />

                {/* Hover-only frosted interactive arrow cue */}
                <span
                  aria-hidden="true"
                  className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/90 backdrop-blur-md text-[#0F172A] shadow-md border border-white/80 absolute top-3.5 right-3.5 opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-250"
                >
                  <ArrowUpRight className="w-4 h-4" strokeWidth={2.25} />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
