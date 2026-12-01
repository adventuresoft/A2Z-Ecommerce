"use client";

import React, { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { Navigation, Autoplay, A11y } from "swiper/modules";
import { Award, ChevronLeft, ChevronRight, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";

import "swiper/css";
import "swiper/css/navigation";

interface BrandItem {
  id?: string;
  name: string;
  slug: string;
  tagline: string;
  logoUrl?: string | null;
  badgeColor?: string;
}

const BRANDS: BrandItem[] = [
  { name: "ASUS", slug: "asus", tagline: "In Search of Incredible", badgeColor: "text-slate-900 font-black tracking-widest" },
  { name: "DELL", slug: "dell", tagline: "The Power to Do More", badgeColor: "text-blue-700 font-extrabold tracking-tight" },
  { name: "APPLE", slug: "apple", tagline: "Authorized Reseller", badgeColor: "text-slate-950 font-black tracking-wider" },
  { name: "SAMSUNG", slug: "samsung", tagline: "Official Galaxy Partner", badgeColor: "text-blue-900 font-black tracking-widest" },
  { name: "XIAOMI", slug: "xiaomi", tagline: "Innovation for Everyone", badgeColor: "text-orange-600 font-black tracking-normal" },
  { name: "LENOVO", slug: "lenovo", tagline: "Smarter Technology", badgeColor: "text-red-600 font-black tracking-tight" },
  { name: "HP", slug: "hp", tagline: "Keep Reinventing", badgeColor: "text-blue-600 font-black italic tracking-tight" },
  { name: "LOGITECH", slug: "logitech", tagline: "Precision Peripherals", badgeColor: "text-slate-900 font-black tracking-widest" },
];

export interface PublicBrandInput {
  id?: string;
  name: string;
  slug?: string;
  tagline?: string | null;
  description?: string | null;
  logoUrl?: string | null;
}

interface BrandStripProps {
  brands?: PublicBrandInput[];
}

function BrandCard({ brand }: { brand: BrandItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasLogo = Boolean(brand.logoUrl) && !imgFailed;

  return (
    <Link
      href={brand.slug ? `/shop?brand=${encodeURIComponent(brand.slug)}` : "/shop"}
      className="surface-3d rounded-2xl py-4 px-3.5 h-full min-h-[92px] hover:border-blue-400 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-500/10 transition-[transform,border-color,box-shadow] duration-200 flex flex-col items-center justify-center text-center cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <div className="h-8 w-full flex items-center justify-center">
        {hasLogo ? (
          <img
            src={brand.logoUrl as string}
            alt={brand.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="max-h-7 max-w-[110px] w-auto object-contain opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-[transform,opacity] duration-200"
          />
        ) : (
          <span
            className={`text-base sm:text-lg transition-transform duration-200 group-hover:scale-105 truncate max-w-full ${brand.badgeColor ?? "text-slate-900 font-black tracking-widest"}`}
          >
            {brand.name}
          </span>
        )}
      </div>
      <span className="text-[11px] text-slate-500 group-hover:text-slate-700 font-semibold mt-1.5 truncate max-w-full transition-colors">
        {hasLogo ? brand.name : brand.tagline}
      </span>
    </Link>
  );
}

export function BrandStrip({ brands }: BrandStripProps = {}) {
  const prefersReducedMotion = useSafeReducedMotion();
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);
  const [showAll, setShowAll] = useState<boolean>(false);

  const items: BrandItem[] = useMemo(() => {
    if (brands && brands.length > 0) {
      return brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug || b.name.toLowerCase().replace(/\s+/g, "-"),
        tagline: b.tagline || b.description || "Official Partner Brand",
        logoUrl: b.logoUrl ?? null,
        badgeColor: "text-slate-900 font-black tracking-widest",
      }));
    }
    return BRANDS;
  }, [brands]);

  const isLoopEnabled = items.length > 7;
  const isRewindEnabled = !isLoopEnabled && items.length > 1;
  const shouldAutoplay = !prefersReducedMotion && items.length > 4 && !showAll;

  const updateNavState = useCallback(
    (swiper: SwiperType) => {
      if (isLoopEnabled || isRewindEnabled) {
        setIsBeginning(false);
        setIsEnd(false);
        return;
      }
      setIsBeginning(swiper.isBeginning);
      setIsEnd(swiper.isEnd);
    },
    [isLoopEnabled, isRewindEnabled]
  );

  if (brands !== undefined && brands.length === 0) {
    return null;
  }

  return (
    <section
      id="brands"
      aria-label="Official Partner Brands"
      className="py-10 sm:py-11 bg-white border-b border-slate-200/80 scroll-mt-24 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="inline-block text-[11px] font-black text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full mb-1.5">
              Authorized Distribution
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Official Partner Brands
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200/80">
              <Award className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Direct Manufacturer Warranty</span>
            </div>

            {!showAll && items.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => swiperInstance?.slidePrev()}
                  disabled={!isLoopEnabled && !isRewindEnabled && isBeginning}
                  aria-label="Previous partner brands"
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    !isLoopEnabled && !isRewindEnabled && isBeginning
                      ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                      : "bg-white text-slate-700 border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 cursor-pointer"
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperInstance?.slideNext()}
                  disabled={!isLoopEnabled && !isRewindEnabled && isEnd}
                  aria-label="Next partner brands"
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    !isLoopEnabled && !isRewindEnabled && isEnd
                      ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                      : "bg-white text-slate-700 border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 cursor-pointer"
                  }`}
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {items.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                aria-expanded={showAll}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs sm:text-[13px] font-bold bg-white text-slate-700 border border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
              >
                {showAll ? (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Slider View</span>
                  </>
                ) : (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View All</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Expanded Grid View */}
        {showAll ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 py-1">
            {items.map((brand, idx) => (
              <BrandCard key={brand.id || `${brand.slug}-${idx}`} brand={brand} />
            ))}
          </div>
        ) : (
          /* Partner Brands Swiper Slider */
          <div className="relative -mx-2 px-2">
            <Swiper
              modules={[Navigation, Autoplay, A11y]}
              loop={isLoopEnabled}
              rewind={isRewindEnabled}
              autoplay={
                shouldAutoplay
                  ? {
                      delay: 3200,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }
                  : false
              }
              speed={500}
              spaceBetween={12}
              slidesPerView={2.15}
              grabCursor={true}
              watchSlidesProgress={true}
              breakpoints={{
                320: { slidesPerView: 2.15, spaceBetween: 10 },
                480: { slidesPerView: 2.75, spaceBetween: 12 },
                640: { slidesPerView: 3.6, spaceBetween: 12 },
                768: { slidesPerView: 4.5, spaceBetween: 14 },
                1024: { slidesPerView: 6, spaceBetween: 14 },
                1280: { slidesPerView: 7, spaceBetween: 14 },
              }}
              onSwiper={(swiper) => {
                setSwiperInstance(swiper);
                updateNavState(swiper);
              }}
              onSlideChange={updateNavState}
              onResize={updateNavState}
              className="!py-2"
            >
              {items.map((brand, idx) => (
                <SwiperSlide
                  key={brand.id || `${brand.slug}-${idx}`}
                  className="!h-auto"
                >
                  <BrandCard brand={brand} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}
      </div>
    </section>
  );
}
