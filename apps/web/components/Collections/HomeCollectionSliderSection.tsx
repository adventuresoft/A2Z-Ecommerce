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
  ShieldCheck,
  Check,
  ShoppingCart,
  Star,
  Heart,
  Truck,
} from "lucide-react";
import { motion } from "motion/react";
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
 * Dedicated clean product column card for "collection-1" enclosed white showcase panel.
 */
function CollectionOneProductItem({
  product,
  index,
  onAddToCart,
  onToggleWishlist,
  isWishlisted = false,
}: {
  product: Product;
  index: number;
  onAddToCart: (product: Product) => void;
  onToggleWishlist?: (productId: string) => void;
  isWishlisted?: boolean;
}) {
  const [isAdded, setIsAdded] = useState(false);

  const discountPercent =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : product.regularPrice && product.regularPrice > product.price
        ? Math.round(
            ((product.regularPrice - product.price) / product.regularPrice) * 100
          )
        : 0;

  const showWarrantyCrest =
    product.inStock !== false && (product.price >= 5000 || Boolean(product.badge));

  const deliveryLabel =
    product.inStock === false
      ? "Currently Unavailable"
      : index % 3 === 0
        ? "Delivery by Tomorrow"
        : "Tentatively 2-3 Days";

  const productUrl = `/product/${product.slug || product.id}`;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAddToCart(product);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist?.(product.id);
  };

  const filledStars = Math.max(0, Math.min(5, Math.round(product.rating || 0)));

  return (
    <div className="group/item relative flex flex-col justify-between h-full px-3 sm:px-4 py-3.5 rounded-xl hover:bg-slate-50/75 transition-colors duration-200 select-none">
      <div>
        {/* 1. Top Micro-Header: Brand / Express Tag (Left) + Orange Discount Pill (Right) */}
        <div className="flex items-center justify-between gap-2 mb-2.5 min-h-[24px]">
          <span className="inline-flex items-center text-[10px] font-black italic tracking-tight text-[#0369A1] bg-sky-50 border border-sky-200/70 px-2 py-0.5 rounded uppercase truncate max-w-[120px]">
            {product.brand || "EXPRESS"}
          </span>

          {discountPercent > 0 ? (
            <span className="inline-flex items-center bg-[#F97316] text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shadow-2xs shrink-0">
              -{discountPercent}%
            </span>
          ) : product.badge ? (
            <span className="inline-flex items-center bg-[#0284C7] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
              {product.badge}
            </span>
          ) : null}
        </div>

        {/* 2. Product Image Stage + Optional Warranty Crest + Hover Wishlist */}
        <div className="relative w-full aspect-4/3 rounded-xl bg-[#F8FAFC] overflow-hidden mb-3.5 border border-slate-100 group-hover/item:border-slate-200/80 transition-colors">
          <Link
            href={productUrl}
            className="relative block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded-xl"
          >
            <Image
              src={product.image}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 60vw, (max-width: 1024px) 33vw, 280px"
              className="object-cover group-hover/item:scale-105 transition-transform duration-500 ease-out"
              loading="lazy"
            />
          </Link>

          {showWarrantyCrest && (
            <div
              aria-label="Official Warranty"
              className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 bg-[#0F172A]/92 text-amber-300 border border-amber-400/60 px-2 py-1 rounded-lg shadow-sm backdrop-blur-2xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="text-[9px] font-extrabold uppercase tracking-wider leading-none text-white">
                Official
              </span>
            </div>
          )}

          {onToggleWishlist && (
            <button
              type="button"
              onClick={handleWishlist}
              aria-pressed={isWishlisted}
              aria-label={
                isWishlisted
                  ? `Remove ${product.title} from wishlist`
                  : `Add ${product.title} to wishlist`
              }
              className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                isWishlisted
                  ? "bg-rose-50 border-rose-200 text-rose-600 opacity-100"
                  : "bg-white/90 border-slate-200/80 text-slate-400 hover:text-rose-600 opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${isWishlisted ? "fill-current text-rose-600" : ""}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* 3. Product Title (2-Line Clamp) */}
        <Link
          href={productUrl}
          className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
        >
          <h3 className="text-[13.5px] sm:text-[14px] font-bold text-[#0F172A] group-hover/item:text-[#0284C7] transition-colors line-clamp-2 leading-snug min-h-[2.45rem] mb-2">
            {product.title}
          </h3>
        </Link>

        {/* 4. Inline Blue Price + Muted Strikethrough Old Price */}
        <div className="flex items-baseline flex-wrap gap-2 mb-1.5">
          <span className="text-base sm:text-[17px] font-extrabold text-[#0284C7] tabular-nums tracking-tight leading-none">
            {formatBDT(product.price)}
          </span>
          {product.regularPrice && product.regularPrice > product.price && (
            <span className="text-xs font-medium text-slate-400 line-through tabular-nums leading-none">
              {formatBDT(product.regularPrice)}
            </span>
          )}
        </div>

        {/* 5. 5-Star Rating Row */}
        <div
          className="flex items-center gap-1.5 min-h-[18px] mb-3"
          aria-label={
            product.rating > 0
              ? `Rated ${product.rating.toFixed(1)} out of 5 stars from ${product.reviewsCount} reviews`
              : undefined
          }
        >
          {product.rating > 0 && (
            <>
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, starIdx) => (
                  <Star
                    key={starIdx}
                    className={`w-3 h-3 ${
                      starIdx < filledStars
                        ? "fill-amber-400 text-amber-400"
                        : "fill-slate-200 text-slate-200"
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-bold text-slate-800 tabular-nums leading-none">
                {Number.isInteger(product.rating)
                  ? product.rating
                  : product.rating.toFixed(1)}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums leading-none">
                ({product.reviewsCount})
              </span>
            </>
          )}
        </div>
      </div>

      {/* 6. Hairline Divider + Fast Delivery Info + Quick Add Cart */}
      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
        <div className="flex items-center gap-1.5 min-w-0">
          <Truck
            className={`w-3.5 h-3.5 shrink-0 ${
              product.inStock === false ? "text-slate-400" : "text-[#0284C7]"
            }`}
            aria-hidden="true"
          />
          <span
            className={`text-[11px] font-semibold truncate ${
              product.inStock === false ? "text-slate-400" : "text-slate-700"
            }`}
          >
            {deliveryLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={product.inStock === false}
          aria-label={
            isAdded ? `Added ${product.title} to cart` : `Add ${product.title} to cart`
          }
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 shrink-0 cursor-pointer disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
            isAdded
              ? "bg-emerald-600 text-white"
              : "bg-sky-50 text-[#0284C7] hover:bg-[#0284C7] hover:text-white"
          }`}
        >
          {isAdded ? (
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * Left-side 1st-product promotional spotlight poster for "collection-1".
 */
function CollectionOneSpotlightCard({
  product,
  badgeText,
  onAddToCart,
}: {
  product: Product;
  badgeText?: string | null;
  onAddToCart: (product: Product) => void;
}) {
  const prefersReducedMotion = useSafeReducedMotion();
  const [isAdded, setIsAdded] = useState(false);

  const productUrl = `/product/${product.slug || product.id}`;
  const discountPercent =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : product.regularPrice && product.regularPrice > product.price
        ? Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)
        : 0;

  const formattedBadge = useMemo(() => {
    const raw = badgeText?.trim();
    if (!raw) return null;
    if (raw === raw.toUpperCase() && /[A-Z]/.test(raw)) {
      return raw
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
    return raw;
  }, [badgeText]);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAddToCart(product);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  return (
    <div className="group/poster relative w-full rounded-2xl overflow-hidden flex flex-col justify-between bg-[#F1F5F9] border border-slate-200/90 shadow-[0_8px_28px_-10px_rgba(15,23,42,0.18)]">
      {/* Upper Deep Cobalt-to-Cerulean Studio Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[72%] bg-gradient-to-b from-[#061830] via-[#0B3E78] to-[#0284C7]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 right-0 w-44 h-44 rounded-full bg-sky-400/20 blur-2xl"
      />

      {/* Top Promotional Copy + Special Price Ribbon */}
      <div className="relative z-10 px-5 sm:px-6 pt-5 pb-3 text-center">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-black tracking-[0.16em] uppercase text-white/90 truncate">
            {product.brand || product.category}
          </span>
          {discountPercent > 0 && (
            <span className="inline-flex items-center bg-[#F97316] text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shadow-xs shrink-0">
              -{discountPercent}%
            </span>
          )}
        </div>

        {formattedBadge && (
          <p className="text-xs sm:text-[13px] font-extrabold text-[#FDE047] tracking-wide mb-1">
            {formattedBadge}
          </p>
        )}

        <Link
          href={productUrl}
          className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE047]"
        >
          <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug line-clamp-2 text-balance hover:text-sky-100 transition-colors">
            {product.title}
          </h3>
        </Link>

        {/* Signature Special Price Callout Tag + Strikethrough Regular Price */}
        <div className="mt-3.5 inline-flex items-stretch justify-center rounded-lg overflow-hidden shadow-md border border-white/15">
          <div className="bg-[#FDE047] text-[#0F172A] px-3.5 py-1.5 flex flex-col items-center justify-center">
            <span className="text-[9px] font-bold leading-none text-slate-800/85 mb-0.5">
              Special Price
            </span>
            <span className="text-lg sm:text-xl font-black leading-none tabular-nums tracking-tight">
              {formatBDT(product.price)}
            </span>
          </div>

          {product.regularPrice && product.regularPrice > product.price && (
            <div className="bg-[#081A33]/92 text-slate-200 px-3 py-1.5 flex items-center justify-center">
              <span className="text-xs sm:text-[13px] font-bold line-through tabular-nums">
                {formatBDT(product.regularPrice)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Center Grounded Product Stage (Bridging Blue Backdrop & Light Plinth) */}
      <div className="relative z-10 px-5 sm:px-6 my-2 flex-1 flex items-center justify-center">
        <Link
          href={productUrl}
          aria-label={`View ${product.title}`}
          className="relative block w-full aspect-4/3 rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.32)] ring-1 ring-slate-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 1024px) 100vw, 380px"
            className={`object-cover ${
              prefersReducedMotion
                ? ""
                : "group-hover/poster:scale-105 transition-transform duration-500 ease-out"
            }`}
          />
        </Link>
      </div>

      {/* Lower Light Studio Plinth: Trust Badges + Quick Action */}
      <div className="relative z-10 px-5 sm:px-6 pt-2.5 pb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 bg-white text-[#0F172A] border border-slate-300/90 px-2 py-1 rounded-md text-[10px] font-bold shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-hidden="true" />
            <span>Official Warranty</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-white text-[#0F172A] border border-slate-300/90 px-2 py-1 rounded-md text-[10px] font-bold shadow-2xs">
            <Truck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-hidden="true" />
            <span>Fast Delivery</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={product.inStock === false}
          aria-label={
            isAdded ? `Added ${product.title} to cart` : `Add ${product.title} to cart`
          }
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-bold transition-all duration-200 shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
            isAdded
              ? "bg-emerald-600 text-white"
              : "bg-[#0F172A] hover:bg-[#0284C7] text-white shadow-xs active:scale-95"
          }`}
        >
          {isAdded ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * Template: "collection-1" — 1st-Product Spotlight Poster (Left) + Enclosed White 3-Product Showcase Panel (Right)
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
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);

  const updateSliderState = useCallback((swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  }, []);

  const spotlightProduct = products[0]!;
  const sliderProducts = useMemo(
    () => (products.length > 1 ? products.slice(1) : products),
    [products]
  );

  const collectionHref = `/collections/${collection.slug}`;

  return (
    <section
      id={`collection-${collection.slug}`}
      aria-label={collection.name}
      className={`py-8 sm:py-10 ${sectionBgClass} border-b border-slate-200/80 scroll-mt-24 relative`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[365px_minmax(0,1fr)] 2xl:grid-cols-[400px_minmax(0,1fr)] gap-5 lg:gap-6 items-stretch">
          {/* LEFT PANEL: 1st Product Spotlight Poster */}
          <div className="flex">
            <CollectionOneSpotlightCard
              product={spotlightProduct}
              badgeText={collection.badgeText}
              onAddToCart={onAddToCart}
            />
          </div>

          {/* RIGHT PANEL: Unified White Rounded Card with Header + Edge Arrows + 3-Product Slider */}
          <div className="relative min-w-0 flex flex-col justify-between bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_16px_rgba(15,23,42,0.045)]">
            {/* Panel Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
                <h2 className="text-lg sm:text-xl lg:text-[22px] font-extrabold text-[#0F172A] tracking-tight">
                  {collection.name}
                </h2>
                <HomeCollectionCountdown
                  startDate={collection.startDate}
                  endDate={collection.endDate}
                />
              </div>

              <Link
                href={collectionHref}
                className="inline-flex items-center gap-1 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-[13px] font-bold px-4 py-2 rounded-lg shadow-2xs active:scale-[0.98] transition-all duration-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
              >
                <span>View All</span>
                <ChevronRight className="w-4 h-4 -mr-0.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Product Carousel Area + Edge-Straddling Circular Prev/Next Buttons */}
            <div className="relative flex-1 flex items-center px-2 sm:px-3 py-2">
              <button
                type="button"
                onClick={() => swiperInstance?.slidePrev()}
                disabled={isBeginning}
                aria-label={`Previous products in ${collection.name}`}
                className={`absolute left-1.5 sm:-left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                  isBeginning
                    ? "bg-white/90 text-slate-300 border-slate-200/80 shadow-2xs cursor-not-allowed"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#0284C7] hover:text-[#0284C7] shadow-[0_4px_14px_rgba(15,23,42,0.10)] active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="w-full min-w-0 overflow-hidden">
                <Swiper
                  modules={[Navigation, A11y]}
                  loop={false}
                  autoplay={false}
                  speed={prefersReducedMotion ? 0 : 480}
                  slidesPerView={1.25}
                  spaceBetween={8}
                  grabCursor={true}
                  watchSlidesProgress={true}
                  breakpoints={{
                    320: { slidesPerView: 1.3, spaceBetween: 6, slidesPerGroup: 1 },
                    480: { slidesPerView: 2, spaceBetween: 8, slidesPerGroup: 1 },
                    768: { slidesPerView: 2.6, spaceBetween: 10, slidesPerGroup: 1 },
                    1024: { slidesPerView: 3, spaceBetween: 10, slidesPerGroup: 1 },
                    1280: { slidesPerView: 3, spaceBetween: 14, slidesPerGroup: 1 },
                  }}
                  onSwiper={(swiper) => {
                    setSwiperInstance(swiper);
                    updateSliderState(swiper);
                  }}
                  onSlideChange={updateSliderState}
                  onResize={updateSliderState}
                  onReachBeginning={() => setIsBeginning(true)}
                  onReachEnd={() => setIsEnd(true)}
                  onFromEdge={updateSliderState}
                  className="select-none"
                >
                  {sliderProducts.map((item, idx) => (
                    <SwiperSlide key={item.id} className="!h-auto flex">
                      <div className="w-full h-full">
                        <CollectionOneProductItem
                          product={item}
                          index={idx}
                          onAddToCart={onAddToCart}
                          onToggleWishlist={onToggleWishlist}
                          isWishlisted={wishlistIds.has(item.id)}
                        />
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>

              <button
                type="button"
                onClick={() => swiperInstance?.slideNext()}
                disabled={isEnd}
                aria-label={`Next products in ${collection.name}`}
                className={`absolute right-1.5 sm:-right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                  isEnd
                    ? "bg-white/90 text-slate-300 border-slate-200/80 shadow-2xs cursor-not-allowed"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#0284C7] hover:text-[#0284C7] shadow-[0_4px_14px_rgba(15,23,42,0.10)] active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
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
    const counts = new Map<string, number>();
    for (const product of products) {
      const cat = product.category?.trim();
      if (cat) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
    return [
      { id: "all", label: "All Curated", count: products.length },
      ...Array.from(counts.entries()).map(([cat, count]) => ({
        id: cat,
        label: cat,
        count,
      })),
    ];
  }, [products]);

  const formattedBadgeText = useMemo(() => {
    const raw = collection.badgeText?.trim();
    if (!raw) return null;
    if (raw === raw.toUpperCase() && /[A-Z]/.test(raw)) {
      return raw
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
    return raw;
  }, [collection.badgeText]);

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
      className={`py-11 sm:py-14 ${sectionBgClass} border-b border-slate-200/80 scroll-mt-24 relative`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Two-Tier Editorial Header: Tier 1 (Title & Subtitle + View All) | Tier 2 (Category Tabs + Slider Controls) */}
        <div className="mb-7">
          {/* Tier 1: Architectural Title & Subtitle Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200/80">
            <div className="min-w-0 border-l-[3.5px] border-[#0284C7] pl-4 sm:pl-5">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <h2 className="text-2xl sm:text-[28px] lg:text-[32px] font-extrabold text-[#0F172A] tracking-[-0.025em] leading-[1.15] text-balance">
                  {collection.name}
                </h2>
                {formattedBadgeText && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-sky-50 text-[#0369A1] border border-sky-200/80 leading-none">
                    {formattedBadgeText}
                  </span>
                )}
                <HomeCollectionCountdown
                  startDate={collection.startDate}
                  endDate={collection.endDate}
                />
              </div>

              {collection.description && (
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mt-2 max-w-[64ch]">
                  {collection.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 self-start md:self-end shrink-0">
              <span className="hidden sm:inline-block text-xs font-semibold text-slate-500 tabular-nums">
                {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}
              </span>
              <Link
                href={collectionHref}
                className="inline-flex items-center gap-1.5 h-10 px-4.5 rounded-xl text-xs sm:text-[13px] font-bold bg-[#0F172A] text-white hover:bg-[#0284C7] shadow-xs active:scale-[0.98] transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
              >
                <span>View All</span>
                <ArrowRight
                  className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Tier 2: Reflow-Safe Category Filter Tabs + Slider Navigation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
            {categoryTabs.length > 1 ? (
              <div
                role="tablist"
                aria-label={`Filter ${collection.name} by category`}
                className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0"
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
                      className={`relative isolate inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-1 ${
                        isActive
                          ? "border-[#0F172A] text-white"
                          : "bg-white border-slate-200/90 text-slate-600 hover:text-[#0F172A] hover:border-slate-300"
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
                          className="absolute inset-0 bg-[#0F172A] rounded-[11px] shadow-xs z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                      <span
                        className={`relative z-10 text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md leading-none ${
                          isActive
                            ? "bg-white/15 text-slate-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            {/* Slider Prev / Next Controls */}
            <div className="flex items-center gap-2 ml-auto shrink-0">
              {snapCount > 1 && (
                <span
                  aria-live="polite"
                  className="text-xs font-semibold text-slate-500 tabular-nums mr-0.5"
                >
                  {String(activeSnap + 1).padStart(2, "0")} / {String(snapCount).padStart(2, "0")}
                </span>
              )}
              <button
                type="button"
                onClick={() => swiperInstance?.slidePrev()}
                disabled={isBeginning}
                aria-label={`Previous products in ${collection.name}`}
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                  isBeginning
                    ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                    : "bg-white text-slate-700 border-slate-200/90 hover:bg-[#0F172A] hover:text-white hover:border-[#0F172A] shadow-xs active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => swiperInstance?.slideNext()}
                disabled={isEnd}
                aria-label={`Next products in ${collection.name}`}
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                  isEnd
                    ? "opacity-35 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200"
                    : "bg-white text-slate-700 border-slate-200/90 hover:bg-[#0F172A] hover:text-white hover:border-[#0F172A] shadow-xs active:scale-95 cursor-pointer"
                }`}
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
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
