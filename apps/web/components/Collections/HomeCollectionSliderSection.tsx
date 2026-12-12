"use client";

import React, { useState, useCallback, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { Navigation, A11y } from "swiper/modules";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Flame,
  ShieldCheck,
  CheckCircle2,
  Check,
  ShoppingCart,
  Eye,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";

import "swiper/css";
import "swiper/css/navigation";

import { ProductCard } from "../UI/ProductCard";
import { Product, formatBDT } from "../../data/mock-catalog";
import {
  PublicHomeCollection,
  mapSummaryToProduct,
} from "../../lib/curated";
import { HomeCollectionCountdown } from "./HomeCollectionCountdown";

interface CollectionSectionItemProps {
  collection: PublicHomeCollection;
  products: Product[];
  sectionBgClass: string;
  onAddToCart: (product: Product) => void;
  onToggleWishlist?: (productId: string) => void;
  wishlistIds: Set<string>;
}

function chunkProducts<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [items];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

/**
 * Template: "default" — Categories-style header + 5-Card Product Swiper Slider (autoplay OFF)
 */
function CollectionDefaultSlider({
  collection,
  products,
  sectionBgClass,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
}: CollectionSectionItemProps) {
  const prefersReducedMotion = useSafeReducedMotion();
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);

  const updateNavState = useCallback((swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  }, []);

  const collectionHref = `/collections/${collection.slug}`;

  return (
    <section
      id={`collection-${collection.slug}`}
      aria-label={collection.name}
      className={`py-8 sm:py-10 ${sectionBgClass} border-b border-slate-200/80 scroll-mt-24 relative`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {collection.name}
              </h2>
              <HomeCollectionCountdown
                startDate={collection.startDate}
                endDate={collection.endDate}
              />
            </div>
            {collection.description && (
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5 max-w-2xl line-clamp-2">
                {collection.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {/* Prev / Next Slider Arrows */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => swiperInstance?.slidePrev()}
                disabled={isBeginning}
                aria-label={`Previous products in ${collection.name}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isBeginning
                    ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                    : "bg-white text-slate-700 border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => swiperInstance?.slideNext()}
                disabled={isEnd}
                aria-label={`Next products in ${collection.name}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isEnd
                    ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                    : "bg-white text-slate-700 border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* View All Collection Link Button */}
            <Link
              href={collectionHref}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs sm:text-[13px] font-bold bg-white text-slate-700 border border-slate-200/90 hover:bg-blue-600 hover:text-white hover:border-blue-600 shadow-sm hover:shadow active:scale-95 transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span>View All</span>
              <ArrowRight
                className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* 5-Card Product Slider (Auto-slider OFF) */}
        <div className="relative -mx-2 px-2">
          <Swiper
            modules={[Navigation, A11y]}
            loop={false}
            autoplay={false}
            speed={prefersReducedMotion ? 0 : 520}
            spaceBetween={14}
            slidesPerView={1.5}
            grabCursor={true}
            watchSlidesProgress={true}
            breakpoints={{
              320: { slidesPerView: 1.45, spaceBetween: 12, slidesPerGroup: 1 },
              480: { slidesPerView: 2.15, spaceBetween: 12, slidesPerGroup: 1 },
              640: { slidesPerView: 2.8, spaceBetween: 14, slidesPerGroup: 1 },
              768: { slidesPerView: 3.3, spaceBetween: 14, slidesPerGroup: 1 },
              1024: { slidesPerView: 4, spaceBetween: 16, slidesPerGroup: 1 },
              1280: { slidesPerView: 5, spaceBetween: 16, slidesPerGroup: 1 },
            }}
            onSwiper={(swiper) => {
              setSwiperInstance(swiper);
              updateNavState(swiper);
            }}
            onSlideChange={updateNavState}
            onResize={updateNavState}
            onReachBeginning={() => setIsBeginning(true)}
            onReachEnd={() => setIsEnd(true)}
            onFromEdge={updateNavState}
            className="!py-2 !px-1 select-none overflow-hidden"
          >
            {products.map((product, idx) => (
              <SwiperSlide key={product.id} className="!h-auto flex">
                <div className="w-full h-full">
                  <ProductCard
                    product={product}
                    index={idx}
                    onAddToCart={onAddToCart}
                    onToggleWishlist={onToggleWishlist}
                    isWishlisted={wishlistIds.has(product.id)}
                    variant="compact"
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}

/**
 * Template: "collection-1" — Editorial Bento Spotlight + 2×2 (4-Product) Interactive Slider
 * Header + Brand Filter Tabs + Prev/Next Page Controls + Left Flagship Spotlight + Right 2×2 Product Slider
 */
function CollectionTemplateOne({
  collection,
  products,
  sectionBgClass,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
}: CollectionSectionItemProps) {
  const prefersReducedMotion = useSafeReducedMotion();
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [isHeroAdded, setIsHeroAdded] = useState(false);

  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [activePage, setActivePage] = useState<number>(0);
  const [isBeginning, setIsBeginning] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);

  const brandTabs = useMemo(() => {
    const uniqueBrands = Array.from(
      new Set(
        products
          .map((p) => p.brand?.trim())
          .filter((b): b is string => Boolean(b))
      )
    );
    return [
      { id: "all", label: "All Brands" },
      ...uniqueBrands.map((brand) => ({ id: brand, label: brand })),
    ];
  }, [products]);

  const heroProduct: Product = useMemo(() => {
    if (selectedBrand === "all") {
      return products[0]!;
    }
    const brandMatch = products.find((p) => p.brand === selectedBrand);
    return brandMatch || products[0]!;
  }, [products, selectedBrand]);

  const sliderProducts: Product[] = useMemo(() => {
    const rest = products.filter((p) => p.id !== heroProduct.id);
    if (rest.length === 0) return [heroProduct];
    if (selectedBrand === "all") {
      return rest;
    }
    const brandDeals = rest.filter((p) => p.brand === selectedBrand);
    const otherDeals = rest.filter((p) => p.brand !== selectedBrand);
    return brandDeals.length > 0 ? [...brandDeals, ...otherDeals] : otherDeals;
  }, [products, selectedBrand, heroProduct]);

  const productPages = useMemo(
    () => chunkProducts(sliderProducts, 4),
    [sliderProducts]
  );

  const updateSliderState = useCallback((swiper: SwiperType) => {
    setActivePage(swiper.activeIndex);
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  }, []);

  useEffect(() => {
    if (!swiperInstance || swiperInstance.destroyed) return;
    swiperInstance.update();
    swiperInstance.slideTo(0, 0);
    setActivePage(0);
    setIsBeginning(true);
    setIsEnd(productPages.length <= 1);
  }, [selectedBrand, productPages.length, swiperInstance]);

  const heroSaveBDT =
    heroProduct.regularPrice && heroProduct.regularPrice > heroProduct.price
      ? heroProduct.regularPrice - heroProduct.price
      : 0;

  const handleHeroAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    onAddToCart(heroProduct);
    setIsHeroAdded(true);
    setTimeout(() => {
      setIsHeroAdded(false);
    }, 1600);
  };

  const collectionHref = `/collections/${collection.slug}`;
  const heroProductUrl = `/product/${heroProduct.slug || heroProduct.id}`;
  const hasMultiplePages = productPages.length > 1;

  return (
    <section
      id={`collection-${collection.slug}`}
      aria-label={collection.name}
      className={`py-12 sm:py-14 ${sectionBgClass} border-b border-slate-200/80 scroll-mt-24 relative overflow-hidden`}
    >
      <div
        className="absolute top-0 right-1/4 w-96 h-96 bg-blue-100/35 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-10 left-10 w-80 h-80 bg-orange-100/25 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 1. Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            {collection.badgeText && (
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-blue-700 tracking-wide mb-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-200/70">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>{collection.badgeText}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5">
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-900 tracking-tight text-balance">
                {collection.name}
              </h2>
              <HomeCollectionCountdown
                startDate={collection.startDate}
                endDate={collection.endDate}
              />
            </div>
            {collection.description && (
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
                {collection.description}
              </p>
            )}
          </div>

          <Link
            href={collectionHref}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-700 hover:text-white bg-white hover:bg-[#1D4ED8] border border-slate-200/90 hover:border-[#1D4ED8] shadow-2xs px-4 py-2.5 rounded-xl transition-all duration-200 group self-start md:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <span>View All</span>
            <ArrowRight
              className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* 2. Unified Brand Filter Tabs + Right-Side 4-Card Slider Controls */}
        {(brandTabs.length > 1 || hasMultiplePages) && (
          <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
            {brandTabs.length > 1 ? (
              <div
                role="tablist"
                aria-label={`Filter ${collection.name} by brand`}
                className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar rounded-xl max-w-full"
              >
                {brandTabs.map((tab) => {
                  const isActive = selectedBrand === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedBrand(tab.id)}
                      className={`relative isolate px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                        isActive
                          ? "bg-blue-700 text-white shadow-md shadow-blue-700/20"
                          : "bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/80"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId={
                            prefersReducedMotion
                              ? undefined
                              : `activeBrandPill-${collection.id}`
                          }
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                          className="absolute inset-0 bg-blue-700 rounded-xl z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            {hasMultiplePages && (
              <div className="flex items-center gap-2.5 ml-auto shrink-0">
                <span
                  aria-live="polite"
                  className="text-xs font-bold text-slate-500 tabular-nums px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200/80"
                >
                  {String(activePage + 1).padStart(2, "0")} /{" "}
                  {String(productPages.length).padStart(2, "0")}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => swiperInstance?.slidePrev()}
                    disabled={isBeginning}
                    aria-label={`Previous 4 products in ${collection.name}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isBeginning
                        ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                        : "bg-white text-slate-700 border-slate-200/90 hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] shadow-xs active:scale-95 cursor-pointer"
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => swiperInstance?.slideNext()}
                    disabled={isEnd}
                    aria-label={`Next 4 products in ${collection.name}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isEnd
                        ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                        : "bg-white text-slate-700 border-slate-200/90 hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] shadow-xs active:scale-95 cursor-pointer"
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Bento Split: Flagship Hero Spotlight (Left 4 Cols) + 2×2 4-Product Slider (Right 8 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Left Column: Flagship Spotlight Card */}
          <div className="lg:col-span-4 flex">
            <div className="w-full rounded-3xl surface-3d-dark bg-tech-grid p-6 sm:p-7 text-white flex flex-col justify-between relative overflow-hidden group border border-slate-800/80">
              <div
                className="absolute -top-16 -right-16 w-64 h-64 bg-blue-600/25 rounded-full blur-3xl pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute -bottom-16 -left-16 w-56 h-56 bg-orange-500/20 rounded-full blur-3xl pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-orange-600 to-rose-600 text-white px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide shadow-sm">
                    <Flame className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>{collection.badgeText || "Flagship Spotlight"}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-2.5 py-1 rounded-full text-[10px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Official Warranty</span>
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroProduct.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.24 }}
                    className="relative w-full aspect-4/3 bg-slate-900/80 rounded-2xl border border-white/12 flex items-center justify-center my-3 overflow-hidden group/img"
                  >
                    <Image
                      src={heroProduct.image}
                      alt={heroProduct.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 380px"
                      className="object-cover group-hover/img:scale-105 transition-transform duration-500"
                    />

                    {heroSaveBDT > 0 && (
                      <div className="absolute top-2.5 left-2.5 bg-[#EA580C] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-md tabular-nums">
                        Save {formatBDT(heroSaveBDT)}
                      </div>
                    )}

                    <Link
                      href={heroProductUrl}
                      className="absolute bottom-2.5 right-2.5 bg-slate-900/85 hover:bg-slate-800 text-slate-100 text-[11px] font-bold px-3 py-1.5 rounded-lg backdrop-blur-xs border border-white/10 flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
                      <span>View Details</span>
                    </Link>
                  </motion.div>
                </AnimatePresence>

                <div>
                  <span className="text-[11px] font-bold text-blue-400 tracking-wide">
                    {heroProduct.brand || heroProduct.category} Spotlight
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug mt-0.5 line-clamp-2">
                    <Link
                      href={heroProductUrl}
                      className="hover:text-blue-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
                    >
                      {heroProduct.title}
                    </Link>
                  </h3>
                </div>

                {heroProduct.description && (
                  <p className="text-xs text-slate-300/90 line-clamp-2 leading-relaxed">
                    {heroProduct.description}
                  </p>
                )}

                <div className="pt-2 flex items-baseline justify-between">
                  <div>
                    <div className="text-2xl sm:text-3xl font-black text-white tabular-nums tracking-tight">
                      {formatBDT(heroProduct.price)}
                    </div>
                    {heroProduct.regularPrice && heroProduct.regularPrice > heroProduct.price && (
                      <div className="text-xs text-slate-400 line-through tabular-nums mt-0.5">
                        {formatBDT(heroProduct.regularPrice)}
                      </div>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{heroProduct.inStock !== false ? "In Stock" : "Sold Out"}</span>
                  </span>
                </div>
              </div>

              <div className="relative z-10 pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={handleHeroAddToCart}
                  disabled={heroProduct.inStock === false}
                  className={`w-full font-black text-xs py-3.5 px-5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-[background-color,transform,box-shadow] cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isHeroAdded
                      ? "bg-emerald-600 text-white ring-2 ring-emerald-400"
                      : "bg-[#1D4ED8] hover:bg-blue-600 text-white shadow-blue-700/30 hover:-translate-y-0.5"
                  }`}
                  aria-label={
                    isHeroAdded
                      ? `Added ${heroProduct.title} to cart`
                      : `Add ${heroProduct.title} to cart`
                  }
                >
                  {isHeroAdded ? (
                    <>
                      <Check className="w-4 h-4 text-white" aria-hidden="true" />
                      <span>Added to Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                      <span>Add Flagship Deal to Cart</span>
                    </>
                  )}
                </button>

                <Link
                  href={collectionHref}
                  className="w-full bg-white/8 hover:bg-white/15 text-slate-200 hover:text-white font-bold text-xs py-2.5 px-4 rounded-xl border border-white/15 flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <span>
                    Browse All {selectedBrand === "all" ? collection.name : `${selectedBrand} Deals`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: 2×2 (4-Product) Interactive Page Slider */}
          <div className="lg:col-span-8 min-w-0 flex flex-col justify-between">
            <div className="relative -mx-1.5 px-1.5 flex-1">
              <Swiper
                key={`${collection.id}-${selectedBrand}`}
                modules={[Navigation, A11y]}
                loop={false}
                autoplay={false}
                speed={prefersReducedMotion ? 0 : 520}
                slidesPerView={1}
                spaceBetween={16}
                grabCursor={hasMultiplePages}
                watchSlidesProgress={true}
                onSwiper={(swiper) => {
                  setSwiperInstance(swiper);
                  updateSliderState(swiper);
                }}
                onSlideChange={updateSliderState}
                onResize={updateSliderState}
                onReachBeginning={() => setIsBeginning(true)}
                onReachEnd={() => setIsEnd(true)}
                onFromEdge={updateSliderState}
                className="!py-1 !px-0.5 h-full select-none overflow-hidden"
              >
                {productPages.map((pageItems, pageIdx) => (
                  <SwiperSlide
                    key={`page-${pageIdx}-${pageItems[0]?.id ?? pageIdx}`}
                    className="!h-auto flex"
                  >
                    <div className="w-full grid grid-cols-2 gap-3.5 sm:gap-4 content-start">
                      {pageItems.map((item, idx) => (
                        <div key={item.id} className="h-full">
                          <ProductCard
                            product={item}
                            index={idx}
                            onAddToCart={onAddToCart}
                            onToggleWishlist={onToggleWishlist}
                            isWishlisted={wishlistIds.has(item.id)}
                            variant="compact"
                          />
                        </div>
                      ))}
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>

            {/* Clickable Minimal Slide Progress Pill Dots */}
            {hasMultiplePages && (
              <div
                role="tablist"
                aria-label={`${collection.name} product pages`}
                className="mt-4 flex items-center justify-center gap-1.5"
              >
                {productPages.map((_, idx) => {
                  const active = idx === activePage;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show products ${idx * 4 + 1} to ${Math.min(
                        (idx + 1) * 4,
                        sliderProducts.length
                      )}`}
                      onClick={() => swiperInstance?.slideTo(idx)}
                      className="py-2 px-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-full"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          active
                            ? "w-7 bg-[#1D4ED8]"
                            : "w-2 bg-slate-300 hover:bg-slate-400"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Template: "collection-2" — Curated Category Tabs + Full-Width 5-Card Interactive Slider
 * Header on left + Category Segmented Tabs & Prev/Next Controls on right + 5-Card Swiper + Progress Pills
 */
function CollectionTemplateTwo({
  collection,
  products,
  sectionBgClass,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
}: CollectionSectionItemProps) {
  const prefersReducedMotion = useSafeReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);
  const [activeSnap, setActiveSnap] = useState<number>(0);
  const [snapCount, setSnapCount] = useState<number>(1);

  const categoryTabs = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(
        products
          .map((p) => p.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    return [
      { id: "all", label: "All Curated" },
      ...uniqueCategories.map((cat) => ({ id: cat, label: cat })),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return products;
    const matched = products.filter((p) => p.category === activeCategory);
    return matched.length > 0 ? matched : products;
  }, [products, activeCategory]);

  const syncSwiperMetrics = useCallback((swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
    setActiveSnap(swiper.snapIndex ?? 0);
    setSnapCount(swiper.snapGrid?.length ?? 1);
  }, []);

  useEffect(() => {
    if (!swiperInstance || swiperInstance.destroyed) return;
    swiperInstance.update();
    swiperInstance.slideTo(0, 0);
    syncSwiperMetrics(swiperInstance);
  }, [activeCategory, filteredProducts.length, swiperInstance, syncSwiperMetrics]);

  const collectionHref = `/collections/${collection.slug}`;

  return (
    <section
      id={`collection-${collection.slug}`}
      aria-label={collection.name}
      className={`py-12 sm:py-14 ${sectionBgClass} border-b border-slate-200/80 scroll-mt-24 relative`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header + Category Segmented Tabs + Slider Arrows */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-7">
          <div className="min-w-0">
            {collection.badgeText && (
              <span className="inline-block text-[11px] font-extrabold text-blue-700 tracking-wide bg-blue-50 border border-blue-200/70 px-3 py-0.5 rounded-full mb-2">
                {collection.badgeText}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {collection.name}
              </h2>
              <HomeCollectionCountdown
                startDate={collection.startDate}
                endDate={collection.endDate}
              />
            </div>
            {collection.description && (
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                {collection.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2.5 self-stretch xl:self-auto">
            {/* Dynamic Product-Based Category Tabs */}
            {categoryTabs.length > 1 ? (
              <div
                role="tablist"
                aria-label={`Filter ${collection.name} by category`}
                className="flex items-center gap-1 surface-3d p-1.5 rounded-2xl overflow-x-auto no-scrollbar max-w-full"
              >
                {categoryTabs.map((tab) => {
                  const isActive = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(tab.id)}
                      className={`relative isolate px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId={
                            prefersReducedMotion
                              ? undefined
                              : `featuredCategoryTab-${collection.id}`
                          }
                          transition={{ type: "spring", stiffness: 450, damping: 34 }}
                          className="absolute inset-0 bg-slate-900 rounded-xl shadow-xs z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex items-center gap-2 ml-auto xl:ml-0 shrink-0">
              {/* Prev / Next Slider Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => swiperInstance?.slidePrev()}
                  disabled={isBeginning}
                  aria-label={`Previous products in ${collection.name}`}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isBeginning
                      ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                      : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-900 hover:text-white hover:border-slate-900 shadow-xs active:scale-95 cursor-pointer"
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => swiperInstance?.slideNext()}
                  disabled={isEnd}
                  aria-label={`Next products in ${collection.name}`}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isEnd
                      ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                      : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-900 hover:text-white hover:border-slate-900 shadow-xs active:scale-95 cursor-pointer"
                  }`}
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <Link
                href={collectionHref}
                className="inline-flex items-center gap-1.5 h-9 sm:h-10 px-4 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200/90 hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] shadow-2xs transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>View All</span>
                <ArrowRight
                  className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>

        {/* 5-Card Responsive Interactive Product Slider */}
        <div className="relative -mx-2 px-2 min-w-0">
          <Swiper
            key={`${collection.id}-${activeCategory}`}
            modules={[Navigation, A11y]}
            loop={false}
            autoplay={false}
            speed={prefersReducedMotion ? 0 : 520}
            spaceBetween={14}
            slidesPerView={1.45}
            grabCursor={true}
            watchSlidesProgress={true}
            breakpoints={{
              320: { slidesPerView: 1.45, spaceBetween: 12, slidesPerGroup: 1 },
              480: { slidesPerView: 2.15, spaceBetween: 12, slidesPerGroup: 1 },
              640: { slidesPerView: 2.8, spaceBetween: 14, slidesPerGroup: 1 },
              768: { slidesPerView: 3.3, spaceBetween: 14, slidesPerGroup: 1 },
              1024: { slidesPerView: 4, spaceBetween: 16, slidesPerGroup: 1 },
              1280: { slidesPerView: 5, spaceBetween: 16, slidesPerGroup: 1 },
            }}
            onSwiper={(swiper) => {
              setSwiperInstance(swiper);
              syncSwiperMetrics(swiper);
            }}
            onSlideChange={syncSwiperMetrics}
            onSnapGridLengthChange={syncSwiperMetrics}
            onResize={syncSwiperMetrics}
            onReachBeginning={() => setIsBeginning(true)}
            onReachEnd={() => setIsEnd(true)}
            onFromEdge={syncSwiperMetrics}
            className="!py-2 !px-1 select-none overflow-hidden"
          >
            {filteredProducts.map((product, idx) => (
              <SwiperSlide key={product.id} className="!h-auto flex">
                <div className="w-full h-full">
                  <ProductCard
                    product={product}
                    index={idx}
                    onAddToCart={onAddToCart}
                    onToggleWishlist={onToggleWishlist}
                    isWishlisted={wishlistIds.has(product.id)}
                    variant="compact"
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Minimal Clickable Slide Progress Pill Dots */}
        {snapCount > 1 && (
          <div
            role="tablist"
            aria-label={`${collection.name} slide positions`}
            className="mt-4 flex items-center justify-center gap-1.5"
          >
            {Array.from({ length: snapCount }).map((_, idx) => {
              const active = idx === activeSnap;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Slide position ${idx + 1} of ${snapCount}`}
                  onClick={() => swiperInstance?.slideTo(idx)}
                  className="py-2 px-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-full"
                >
                  <span
                    className={`block h-2 rounded-full transition-all duration-300 ${
                      active
                        ? "w-7 bg-slate-900"
                        : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

interface SingleCollectionSectionProps {
  collection: PublicHomeCollection;
  sectionIndex: number;
  onAddToCart: (product: Product) => void;
  onToggleWishlist?: (productId: string) => void;
  wishlistIds?: Set<string>;
}

function CollectionSectionDispatcher({
  collection,
  sectionIndex,
  onAddToCart,
  onToggleWishlist,
  wishlistIds = new Set(),
}: SingleCollectionSectionProps) {
  const products: Product[] = useMemo(() => {
    if (!Array.isArray(collection.products)) return [];
    return collection.products.map((item) =>
      typeof item.category === "string" && !item.primaryImage
        ? (item as unknown as Product)
        : mapSummaryToProduct(item)
    );
  }, [collection.products]);

  if (products.length === 0) {
    return null;
  }

  // 1-based odd items (1st, 3rd, 5th => sectionIndex % 2 === 0) use #F8FAFC; even items (2nd, 4th => sectionIndex % 2 === 1) use white
  const isOddItem = (sectionIndex + 1) % 2 === 1;
  const sectionBgClass = isOddItem ? "bg-[#F8FAFC]" : "bg-white";
  const template = collection.designTemplate || "default";

  if (template === "collection-1") {
    return (
      <CollectionTemplateOne
        collection={collection}
        products={products}
        sectionBgClass={sectionBgClass}
        onAddToCart={onAddToCart}
        onToggleWishlist={onToggleWishlist}
        wishlistIds={wishlistIds}
      />
    );
  }

  if (template === "collection-2") {
    return (
      <CollectionTemplateTwo
        collection={collection}
        products={products}
        sectionBgClass={sectionBgClass}
        onAddToCart={onAddToCart}
        onToggleWishlist={onToggleWishlist}
        wishlistIds={wishlistIds}
      />
    );
  }

  return (
    <CollectionDefaultSlider
      collection={collection}
      products={products}
      sectionBgClass={sectionBgClass}
      onAddToCart={onAddToCart}
      onToggleWishlist={onToggleWishlist}
      wishlistIds={wishlistIds}
    />
  );
}

interface HomeCollectionSliderSectionProps {
  collections?: PublicHomeCollection[] | null;
  onAddToCart: (product: Product) => void;
  onToggleWishlist?: (productId: string) => void;
  wishlistIds?: Set<string>;
}

export function HomeCollectionSliderSection({
  collections,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
}: HomeCollectionSliderSectionProps) {
  const visibleCollections = useMemo(
    () =>
      [...(collections || [])]
        .filter((col) => Array.isArray(col.products) && col.products.length > 0)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [collections]
  );

  if (visibleCollections.length === 0) {
    return null;
  }

  return (
    <>
      {visibleCollections.map((collection, index) => (
        <CollectionSectionDispatcher
          key={collection.id}
          collection={collection}
          sectionIndex={index}
          onAddToCart={onAddToCart}
          onToggleWishlist={onToggleWishlist}
          wishlistIds={wishlistIds}
        />
      ))}
    </>
  );
}
