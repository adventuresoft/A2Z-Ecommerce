"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";
import {
  PublicHeroBannerItem,
  PublicHeroSideBannerItem,
} from "../../lib/curated";

interface ResolvedHeroSlide {
  id: string;
  desktopUrl: string;
  tabletUrl: string;
  mobileUrl: string;
  alt: string;
  linkUrl?: string;
}

interface ResolvedSideBanner {
  id: string;
  imageUrl: string;
  alt: string;
  linkUrl?: string;
}

const DEFAULT_HERO_SLIDES: ResolvedHeroSlide[] = [
  {
    id: "hero-motorcycle-parts",
    desktopUrl: "/uploads/banners/hero-motorcycle-parts.webp",
    tabletUrl: "/uploads/banners/hero-motorcycle-parts-tablet.webp",
    mobileUrl: "/uploads/banners/hero-motorcycle-parts-mobile.webp",
    alt: "Motorcycle Parts & Gear — Helmets, Engine Oils, LED Lights & Brakes",
    linkUrl: "/category/motorcycle-parts",
  },
  {
    id: "hero-electronics",
    desktopUrl: "/uploads/banners/hero-electronics.webp",
    tabletUrl: "/uploads/banners/hero-electronics-tablet.webp",
    mobileUrl: "/uploads/banners/hero-electronics-mobile.webp",
    alt: "Next-Gen Electronics — Smartphones, Laptops, 4K TVs & Audio",
    linkUrl: "/category/electronics",
  },
  {
    id: "hero-home-appliances",
    desktopUrl: "/uploads/banners/hero-home-appliances.webp",
    tabletUrl: "/uploads/banners/hero-home-appliances-tablet.webp",
    mobileUrl: "/uploads/banners/hero-home-appliances-mobile.webp",
    alt: "Home Appliances — Kitchen, Air Care & Smart Living Essentials",
    linkUrl: "/category/home-living",
  },
];

const DEFAULT_SIDE_BANNERS: ResolvedSideBanner[] = [
  {
    id: "side-discount-gif",
    imageUrl: "/uploads/banners/hero-side-discount.gif",
    alt: "Mega Flash Sale — Up to 60% Off Limited-Time Deals",
    linkUrl: "/flash-sale",
  },
  {
    id: "side-freelance-gif",
    imageUrl: "/uploads/banners/hero-side-freelance.gif",
    alt: "Hire Verified Local Freelancers & Experts — Zero Commission",
    linkUrl: "/hire",
  },
];

const AUTOPLAY_INTERVAL_MS = 5000;
const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HeroSliderProps {
  banners?: PublicHeroBannerItem[];
  sideBanners?: PublicHeroSideBannerItem[];
  isLoading?: boolean;
}

function BannerLinkWrapper({
  href,
  ariaLabel,
  className,
  children,
}: {
  href?: string;
  ariaLabel: string;
  className: string;
  children: React.ReactNode;
}) {
  const cleaned = href?.trim();
  if (!cleaned) {
    return <div className={className}>{children}</div>;
  }

  if (/^https?:\/\//i.test(cleaned)) {
    return (
      <a
        href={cleaned}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={cleaned} aria-label={ariaLabel} className={className}>
      {children}
    </Link>
  );
}

const slideVariants = {
  enter: ({
    direction,
    reduced,
  }: {
    direction: number;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 1, x: 0, scale: 1 }
      : {
          opacity: 0,
          x: direction >= 0 ? "5%" : "-5%",
          scale: 1.03,
        },
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: ({
    direction,
    reduced,
  }: {
    direction: number;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 1, x: 0, scale: 1 }
      : {
          opacity: 0,
          x: direction >= 0 ? "-3%" : "3%",
          scale: 0.99,
        },
};

export function HeroSlider({
  banners,
  sideBanners,
  isLoading = false,
}: HeroSliderProps = {}) {
  const prefersReducedMotion = useSafeReducedMotion();
  const touchStartX = useRef<number | null>(null);

  const apiOrigin = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
  )
    .replace(/\/api\/v1\/?$/, "")
    .replace(/\/+$/, "");

  const resolveMedia = useCallback(
    (rawUrl?: string | null): string => {
      if (!rawUrl || !rawUrl.trim()) return "";
      const cleaned = rawUrl.trim();
      if (/^https?:\/\//i.test(cleaned)) return cleaned;
      if (cleaned.startsWith("/uploads/")) return `${apiOrigin}${cleaned}`;
      return cleaned;
    },
    [apiOrigin],
  );

  // Build resolved screen-based hero slides (Desktop -> Tablet -> Mobile auto-fallback)
  const slides: ResolvedHeroSlide[] = useMemo(() => {
    const active = (banners ?? []).filter(
      (b) => b && b.isActive !== false && b.imageUrl?.trim(),
    );
    if (active.length === 0) {
      return DEFAULT_HERO_SLIDES.map((s) => ({
        ...s,
        desktopUrl: resolveMedia(s.desktopUrl),
        tabletUrl: resolveMedia(s.tabletUrl),
        mobileUrl: resolveMedia(s.mobileUrl),
      }));
    }

    return active.map((b, idx) => {
      const desktopUrl = resolveMedia(b.imageUrl);
      const tabletUrl = resolveMedia(b.tabletImageUrl) || desktopUrl;
      const mobileUrl = resolveMedia(b.mobileImageUrl) || tabletUrl;
      return {
        id: b.id || `hero-${idx}`,
        desktopUrl,
        tabletUrl,
        mobileUrl,
        alt: b.altText?.trim() || b.title?.trim() || `Featured promotion ${idx + 1}`,
        linkUrl: b.linkUrl?.trim() || undefined,
      };
    });
  }, [banners, resolveMedia]);

  // Build resolved 2 right-side banners
  const resolvedSideBanners: ResolvedSideBanner[] = useMemo(() => {
    const active = (sideBanners ?? [])
      .filter((b) => b && b.isActive !== false && b.imageUrl?.trim())
      .slice(0, 2);

    if (active.length === 0) {
      return DEFAULT_SIDE_BANNERS.map((b) => ({
        ...b,
        imageUrl: resolveMedia(b.imageUrl),
      }));
    }

    return active.map((b, idx) => ({
      id: b.id || `side-${idx}`,
      imageUrl: resolveMedia(b.imageUrl),
      alt: b.altText?.trim() || `Promotional banner ${idx + 1}`,
      linkUrl: b.linkUrl?.trim() || undefined,
    }));
  }, [sideBanners, resolveMedia]);

  const [[currentSlide, direction], setSlideState] = useState<[number, number]>([0, 1]);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = slides.length > 0 ? currentSlide % slides.length : 0;
  const activeSlide = slides[safeIndex] ?? slides[0]!;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      setSlideState(([prev]) => {
        const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
        const dir = normalized >= prev ? 1 : -1;
        return [normalized, dir];
      });
    },
    [slides.length],
  );

  const handleNext = useCallback(() => {
    setSlideState(([prev]) => [(prev + 1) % slides.length, 1]);
  }, [slides.length]);

  const handlePrev = useCallback(() => {
    setSlideState(([prev]) => [(prev - 1 + slides.length) % slides.length, -1]);
  }, [slides.length]);

  // Autoplay (5s, pauses on hover/focus, respects reduced motion)
  useEffect(() => {
    if (isPaused || slides.length <= 1 || prefersReducedMotion) return;
    const timer = setInterval(handleNext, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPaused, slides.length, prefersReducedMotion, handleNext]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (slides.length <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setIsPaused(false);
    if (startX === null || endX === null || slides.length <= 1) return;
    const delta = startX - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) handleNext();
      else handlePrev();
    }
  };

  if (isLoading && !banners && !sideBanners) {
    return (
      <section
        aria-label="Loading featured promotions"
        aria-busy="true"
        className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8FAFC] to-[#F8FAFC] pt-3 pb-4 sm:pt-4 sm:pb-5"
      >
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 lg:gap-5 items-stretch">
            <div className="lg:col-span-9 aspect-[16/9] md:aspect-[16/7] lg:aspect-auto lg:h-[400px] xl:h-[460px] rounded-[18px] sm:rounded-[20px] bg-slate-200/80 animate-pulse border border-slate-200/70" />
            <div className="lg:col-span-3 lg:h-[400px] xl:h-[460px] grid grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-3.5 sm:gap-4">
              <div className="aspect-[16/9] lg:aspect-auto lg:h-full rounded-[16px] sm:rounded-[20px] bg-slate-200/80 animate-pulse border border-slate-200/70" />
              <div className="aspect-[16/9] lg:aspect-auto lg:h-full rounded-[16px] sm:rounded-[20px] bg-slate-200/80 animate-pulse border border-slate-200/70" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Featured promotions"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8FAFC] to-[#F8FAFC] pt-3 pb-4 sm:pt-4 sm:pb-5"
    >
      {/* Subtle architectural backdrop depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-tech-grid-light opacity-70 [mask-image:linear-gradient(to_bottom,black_30%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-96 rounded-full bg-[#1D4ED8]/[0.05] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-1/5 h-64 w-80 rounded-full bg-[#F97316]/[0.05] blur-3xl"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Wide Bento Grid: max 460px height on Desktop with balanced gutter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 lg:gap-5 items-stretch">
          {/* Left Column (9 cols on Desktop): Compact Flagship Image / GIF Hero Stage */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 18, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
            role="region"
            aria-roledescription="carousel"
            aria-label="Hero showcase"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="group relative lg:col-span-9 aspect-[16/9] md:aspect-[16/7] lg:aspect-auto lg:h-[400px] xl:h-[460px] rounded-[18px] sm:rounded-[20px] overflow-hidden bg-slate-100 border border-slate-200/80 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.16),0_2px_10px_-2px_rgba(15,23,42,0.06)] ring-1 ring-inset ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <AnimatePresence
              initial={false}
              mode="sync"
              custom={{ direction, reduced: prefersReducedMotion }}
            >
              <motion.div
                key={activeSlide.id}
                custom={{ direction, reduced: prefersReducedMotion }}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.65,
                  ease: EDITORIAL_EASE,
                }}
                className="absolute inset-0 w-full h-full will-change-transform"
              >
                <BannerLinkWrapper
                  href={activeSlide.linkUrl}
                  ariaLabel={activeSlide.alt}
                  className="block w-full h-full focus-visible:outline-none"
                >
                  <picture className="block w-full h-full">
                    <source
                      media="(max-width: 767px)"
                      srcSet={activeSlide.mobileUrl}
                    />
                    <source
                      media="(max-width: 1023px)"
                      srcSet={activeSlide.tabletUrl}
                    />
                    <img
                      src={activeSlide.desktopUrl}
                      alt={activeSlide.alt}
                      fetchPriority={safeIndex === 0 ? "high" : "auto"}
                      decoding="async"
                      className="w-full h-full object-cover select-none"
                    />
                  </picture>
                </BannerLinkWrapper>
              </motion.div>
            </AnimatePresence>

            {/* Luminous subtle inner edge highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[20px] sm:rounded-[24px] ring-1 ring-inset ring-black/[0.04]"
            />

            {/* Clean Bottom-Center Progress-Pill Dots Only (No Arrows, No Text Counter) */}
            {slides.length > 1 && (
              <div
                role="tablist"
                aria-label="Select banner slide"
                className="absolute bottom-3.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-[#0F172A]/50 backdrop-blur-xl border border-white/15 shadow-[0_8px_20px_rgba(15,23,42,0.2)]"
              >
                {slides.map((s, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Slide ${idx + 1} of ${slides.length}`}
                      onClick={() => goToSlide(idx)}
                      className={`relative h-1.5 sm:h-2 rounded-full overflow-hidden transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        isActive
                          ? "w-7 sm:w-8 bg-white/30"
                          : "w-1.5 sm:w-2 bg-white/60 hover:bg-white/95"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          key={`progress-${safeIndex}-${isPaused ? "paused" : "play"}`}
                          initial={{ scaleX: prefersReducedMotion || isPaused ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration:
                              prefersReducedMotion || isPaused
                                ? 0
                                : AUTOPLAY_INTERVAL_MS / 1000,
                            ease: "linear",
                          }}
                          style={{ transformOrigin: "left" }}
                          className="absolute inset-0 bg-[#F97316] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Right Column (3 cols on Desktop stacked matching exact 400px/460px height; 2-col row below on Tablet & Mobile) */}
          {resolvedSideBanners.length > 0 && (
            <div className="lg:col-span-3 lg:h-[400px] xl:h-[460px] grid grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-3.5 sm:gap-4">
              {resolvedSideBanners.map((banner, idx) => (
                <motion.div
                  key={banner.id}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 16, scale: 0.985 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: prefersReducedMotion ? 0 : 0.1 + idx * 0.1,
                    ease: EDITORIAL_EASE,
                  }}
                  className="h-full"
                >
                  <BannerLinkWrapper
                    href={banner.linkUrl}
                    ariaLabel={banner.alt}
                    className={`group/side relative block aspect-[16/9] lg:aspect-auto lg:h-full rounded-[16px] sm:rounded-[20px] overflow-hidden bg-slate-100 border border-slate-200/80 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14),0_2px_6px_-2px_rgba(15,23,42,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 transition-all duration-300 ${
                      banner.linkUrl
                        ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-14px_rgba(15,23,42,0.22)] hover:border-slate-300/90"
                        : "cursor-default"
                    }`}
                  >
                    <img
                      src={banner.imageUrl}
                      alt={banner.alt}
                      loading="eager"
                      decoding="async"
                      className={`w-full h-full object-cover select-none ${
                        banner.linkUrl && !prefersReducedMotion
                          ? "transition-transform duration-500 ease-out group-hover/side:scale-[1.035]"
                          : ""
                      }`}
                    />

                    {/* Subtle inner hairline frame */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[16px] sm:rounded-[20px] ring-1 ring-inset ring-black/[0.04]"
                    />

                    {/* Hover-only minimal interactive cue */}
                    {banner.linkUrl && (
                      <span
                        aria-hidden="true"
                        className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-white/90 backdrop-blur-md text-[#0F172A] shadow-md border border-white/80 absolute top-3 right-3 opacity-0 scale-90 group-hover/side:opacity-100 group-hover/side:scale-100 transition-all duration-250"
                      >
                        <ArrowUpRight className="w-4 h-4" strokeWidth={2.25} />
                      </span>
                    )}
                  </BannerLinkWrapper>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
