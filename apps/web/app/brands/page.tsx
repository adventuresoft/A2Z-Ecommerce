"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldCheck, ArrowUpRight } from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";
import { apiClient } from "../../lib/api-client";

interface BrandPartner {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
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

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    apiClient
      .get<BrandPartner[]>("/brands/public", { skipAuth: true })
      .then((res) => {
        if (active && Array.isArray(res)) {
          setBrands(res);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q)),
    );
  }, [brands, query]);

  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Official Brand Partners"
          description="Shop authorized products sourced directly from global technology brands with official warranty coverage in Bangladesh."
          breadcrumbs={[{ label: "Official Brand Partners" }]}
          meta={[
            { label: "Verified Brands", value: loading ? "..." : `${brands.length}+` },
            { label: "Authenticity", value: "100% Genuine" },
          ]}
        >
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="brand-search" className="sr-only">
              Search brand partners
            </label>
            <input
              id="brand-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter brands (e.g. Apple, Samsung, Sony)..."
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </InfoPageHero>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 rounded-2xl bg-slate-200/70 animate-pulse border border-slate-200"
                />
              ))}
            </div>
          ) : filteredBrands.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
              <p className="text-base font-bold text-[#0F172A]">
                No matching brand partners found
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Try another search term or browse our full store catalog.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-bold hover:bg-[#1E40AF] transition-colors"
              >
                Browse All Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredBrands.map((brand) => {
                const logoSrc = resolveBrandLogo(brand.logoUrl);
                return (
                  <Link
                    key={brand.id}
                    href={`/brand/${brand.slug}`}
                    className="group rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between hover:border-[#1D4ED8]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="h-12 w-28 rounded-xl bg-slate-50 border border-slate-200/80 px-3 flex items-center justify-center overflow-hidden">
                          {logoSrc ? (
                            <img
                              src={logoSrc}
                              alt={`${brand.name} logo`}
                              loading="lazy"
                              className="max-h-8 max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-sm font-black text-[#0F172A] truncate">
                              {brand.name}
                            </span>
                          )}
                        </div>
                        <ArrowUpRight
                          className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] transition-colors shrink-0"
                          aria-hidden="true"
                        />
                      </div>

                      <h2 className="mt-4 text-base font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                        {brand.name}
                      </h2>
                      {brand.description ? (
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {brand.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Authorized Warranty</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
