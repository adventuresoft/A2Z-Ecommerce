"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  ChevronDown,
  ChevronRight,
  Flame,
  Cpu,
  Shirt,
  Home,
  HeartPulse,
  Dumbbell,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Package,
  Briefcase,
  Crown,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CategoryTreeNode,
  fetchCategoryTree,
  getCategoryStyleTheme,
  FALLBACK_CATEGORY_TREE,
} from "../../lib/categories";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";

function CategoryIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "Cpu":
      return <Cpu className={className} aria-hidden="true" />;
    case "Shirt":
      return <Shirt className={className} aria-hidden="true" />;
    case "Home":
      return <Home className={className} aria-hidden="true" />;
    case "HeartPulse":
      return <HeartPulse className={className} aria-hidden="true" />;
    case "Dumbbell":
      return <Dumbbell className={className} aria-hidden="true" />;
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}

export function MainNav() {
  const pathname = usePathname();
  const prefersReducedMotion = useSafeReducedMotion();

  const [categories, setCategories] = useState<CategoryTreeNode[]>(FALLBACK_CATEGORY_TREE);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string>("");

  const navRef = useRef<HTMLElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const switchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // GSAP ScrollTrigger for scroll-reactive sticky glass elevation
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 40,
        end: "max",
        onEnter: () => setIsScrolled(true),
        onLeaveBack: () => setIsScrolled(false),
      });
    }, navRef);

    return () => ctx.revert();
  }, []);

  const isActiveRoute = (href: string) => {
    if (!pathname) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Load category tree from backend API
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const tree = await fetchCategoryTree();
        if (isMounted && tree.length > 0) {
          setCategories(tree);
          setActiveSlug(tree[0]?.slug || "");
        }
      } catch (err) {
        console.warn("Failed to load category tree:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    void loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Ensure a valid default activeSlug
  useEffect(() => {
    if (categories.length > 0 && !activeSlug && categories[0]) {
      setActiveSlug(categories[0].slug);
    }
  }, [categories, activeSlug]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      if (switchTimeoutRef.current) clearTimeout(switchTimeoutRef.current);
    };
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const handleMenuOpen = useCallback(() => {
    cancelClose();
    setIsOpen(true);
  }, [cancelClose]);

  const handleMenuScheduleClose = useCallback(() => {
    cancelClose();
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 220);
  }, [cancelClose]);

  // 55ms hover-intent delay prevents diagonal mouse movement from accidentally switching categories
  const handleCategoryHover = useCallback((slug: string) => {
    if (switchTimeoutRef.current) {
      clearTimeout(switchTimeoutRef.current);
    }
    switchTimeoutRef.current = setTimeout(() => {
      setActiveSlug(slug);
    }, 55);
  }, []);

  const handleCategoryImmediate = useCallback((slug: string) => {
    if (switchTimeoutRef.current) {
      clearTimeout(switchTimeoutRef.current);
      switchTimeoutRef.current = null;
    }
    setActiveSlug(slug);
  }, []);

  // Close on Escape or outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const activeCategory =
    categories.find((cat) => cat.slug === activeSlug) || categories[0] || null;
  const activeTheme = activeCategory
    ? getCategoryStyleTheme(activeCategory.slug, activeCategory.name)
    : null;

  return (
    <nav
      ref={navRef}
      aria-label="Primary Storefront Navigation"
      className={`relative z-30 hidden lg:block border-b transition-all duration-300 ${
        isScrolled
          ? "bg-white/90 backdrop-blur-xl border-slate-200/80 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.16)]"
          : "bg-white border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      }`}
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-[height] duration-300 ${
          isScrolled ? "h-[50px]" : "h-[54px]"
        }`}
      >
        <div className="flex items-center gap-5 h-full min-w-0">
          {/* ALL CATEGORIES Trigger & Mega Menu Container */}
          <div
            ref={menuContainerRef}
            onMouseEnter={handleMenuOpen}
            onMouseLeave={handleMenuScheduleClose}
            className="relative h-full flex items-center shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                cancelClose();
                setIsOpen((prev) => !prev);
              }}
              aria-expanded={isOpen}
              aria-haspopup="true"
              className={`h-9 px-4 rounded-lg font-semibold text-[13px] whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                isOpen
                  ? "bg-blue-700 text-white shadow-sm"
                  : "bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
              }`}
            >
              <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>All Categories</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Mega Dropdown Panel with invisible top hover bridge */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 6 }
                  }
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  onMouseEnter={cancelClose}
                  onMouseLeave={handleMenuScheduleClose}
                  className="absolute top-full left-0 z-50 pt-2"
                >
                  <div
                    role="menu"
                    aria-label="Category Navigation"
                    className="flex w-[min(1040px,calc(100vw-2rem))] bg-white rounded-2xl border border-slate-200/90 shadow-[0_28px_70px_-20px_rgba(15,23,42,0.22),0_4px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden ring-1 ring-slate-900/[0.04]"
                  >
                    {/* Left Column: Department Rail */}
                    <div className="w-72 bg-[#F8FAFC] border-r border-slate-200/80 py-3.5 flex flex-col justify-between shrink-0">
                      <div className="px-2.5 overflow-y-auto max-h-[450px] space-y-1">
                        <div className="px-3 pb-2 text-[11px] font-bold text-slate-400">
                          Departments
                        </div>

                        {isLoading ? (
                          <div className="space-y-2 px-1">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                              <div
                                key={i}
                                className="h-10 bg-slate-200/70 rounded-xl animate-pulse"
                              />
                            ))}
                          </div>
                        ) : (
                          categories.map((cat) => {
                            const theme = getCategoryStyleTheme(cat.slug, cat.name);
                            const isSelected = activeSlug === cat.slug;
                            const hasChildren = Boolean(cat.children && cat.children.length > 0);

                            return (
                              <div
                                key={cat.id}
                                onMouseEnter={() => handleCategoryHover(cat.slug)}
                                className={`relative w-full group rounded-xl transition-all duration-150 flex items-center justify-between px-3 py-2.5 text-[13px] select-none ${
                                  isSelected
                                    ? "bg-white text-[#1D4ED8] font-bold shadow-[0_4px_14px_-6px_rgba(15,23,42,0.12)] border border-slate-200/90"
                                    : "text-slate-700 font-medium border border-transparent hover:bg-white/75 hover:text-[#0F172A]"
                                }`}
                              >
                                {/* Crisp Left Active Indicator Bar */}
                                {isSelected && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#1D4ED8]"
                                  />
                                )}

                                <Link
                                  href={`/category/${cat.slug}`}
                                  onFocus={() => handleCategoryImmediate(cat.slug)}
                                  onClick={() => setIsOpen(false)}
                                  className="flex items-center gap-3 flex-1 min-w-0 focus-visible:outline-none"
                                >
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 shrink-0 ${
                                      isSelected
                                        ? "bg-[#1D4ED8] text-white shadow-xs"
                                        : `${theme.badgeBg} group-hover:scale-105`
                                    }`}
                                  >
                                    <CategoryIcon name={theme.iconName} className="w-4 h-4" />
                                  </div>
                                  <span className="truncate">{cat.name}</span>
                                </Link>

                                {hasChildren && (
                                  <ChevronRight
                                    className={`w-4 h-4 transition-transform duration-150 shrink-0 ml-1.5 ${
                                      isSelected
                                        ? "text-[#1D4ED8] translate-x-0.5"
                                        : "text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5"
                                    }`}
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Left Column Bottom Promo Pill */}
                      <div className="px-3 pt-3 mt-2 border-t border-slate-200/80">
                        <Link
                          href="/collections/flash-sale"
                          onClick={() => setIsOpen(false)}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF7ED] to-orange-50 hover:from-orange-100 hover:to-orange-100/80 border border-orange-200/70 text-[#EA580C] text-xs font-bold transition-colors group"
                        >
                          <span className="flex items-center gap-2">
                            <Flame className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
                            Live Flash Deals
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>

                    {/* Right Panel: Subcategories Canvas */}
                    <div className="flex-1 bg-white p-6 flex flex-col justify-between overflow-y-auto max-h-[520px]">
                      {activeCategory ? (
                        <motion.div
                          key={activeCategory.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, x: 6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                        >
                          {/* Active Category Header */}
                          <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-100">
                            <div className="flex items-center gap-3.5 min-w-0">
                              {activeCategory.imageUrl ? (
                                <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-50 shrink-0 shadow-2xs">
                                  <Image
                                    src={activeCategory.imageUrl}
                                    alt={activeCategory.name}
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                                  <CategoryIcon
                                    name={activeTheme?.iconName || "Layers"}
                                    className="w-5 h-5"
                                  />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <h3 className="text-lg font-extrabold text-[#0F172A] tracking-tight">
                                    {activeCategory.name}
                                  </h3>
                                  {activeCategory.children?.length > 0 && (
                                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] ring-1 ring-inset ring-blue-200/70">
                                      {activeCategory.children.length} categories
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">
                                  {activeTheme?.tagline ||
                                    "Verified authentic products with nationwide delivery"}
                                </p>
                              </div>
                            </div>

                            <Link
                              href={`/category/${activeCategory.slug}`}
                              onClick={() => setIsOpen(false)}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-white bg-blue-50 hover:bg-[#1D4ED8] px-3.5 py-2 rounded-xl border border-blue-100 hover:border-[#1D4ED8] transition-all duration-150 shrink-0 group"
                            >
                              <span>View All</span>
                              <ArrowRight
                                className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>

                          {/* Subcategories Structured Grid */}
                          {activeCategory.children && activeCategory.children.length > 0 ? (
                            <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                              {activeCategory.children.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="rounded-xl p-3 -m-1 hover:bg-[#F8FAFC] transition-colors duration-150 space-y-2"
                                >
                                  {/* Level 2 Subcategory Heading */}
                                  <Link
                                    href={`/category/${sub.slug}`}
                                    onClick={() => setIsOpen(false)}
                                    className="group/sub flex items-center justify-between text-[13px] font-bold text-[#0F172A] hover:text-[#1D4ED8] transition-colors"
                                  >
                                    <span className="truncate">{sub.name}</span>
                                    <ChevronRight
                                      className="w-3.5 h-3.5 text-slate-400 group-hover/sub:text-[#1D4ED8] group-hover/sub:translate-x-0.5 transition-all shrink-0"
                                      aria-hidden="true"
                                    />
                                  </Link>

                                  {/* Level 3 Children Items */}
                                  {sub.children && sub.children.length > 0 ? (
                                    <ul className="space-y-1.5 pt-0.5 border-t border-slate-100">
                                      {sub.children.map((leaf) => (
                                        <li key={leaf.id}>
                                          <Link
                                            href={`/category/${leaf.slug}`}
                                            onClick={() => setIsOpen(false)}
                                            className="text-xs font-medium text-slate-600 hover:text-[#1D4ED8] hover:translate-x-0.5 transition-all flex items-center gap-1.5 py-0.5"
                                          >
                                            <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                                            <span className="truncate">{leaf.name}</span>
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <Link
                                      href={`/category/${sub.slug}`}
                                      onClick={() => setIsOpen(false)}
                                      className="text-xs font-medium text-slate-500 hover:text-[#1D4ED8] inline-flex items-center gap-1 pt-0.5 transition-colors"
                                    >
                                      <span>Shop {sub.name}</span>
                                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                    </Link>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="py-12 text-center space-y-3">
                              <p className="text-sm font-semibold text-slate-700">
                                Explore all items in {activeCategory.name}
                              </p>
                              <Link
                                href={`/category/${activeCategory.slug}`}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                              >
                                Browse Catalog
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          )}
                        </motion.div>
                      ) : (
                        <div className="py-16 text-center text-xs text-slate-400">
                          Hover over any department on the left to explore categories
                        </div>
                      )}

                      {/* Bottom Trust Strip */}
                      <div className="mt-6 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                            100% Genuine
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                            Official Warranty
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                            <Truck className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
                            Fast Nationwide Delivery
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Modern Pill-Surface Horizontal Nav Links (Strictly Single-Line) */}
          <div className="flex items-center gap-1 text-[13.5px] font-semibold text-slate-700 h-full whitespace-nowrap">
            {/* Home */}
            <Link
              href="/"
              aria-current={isActiveRoute("/") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/") ? "text-[#1D4ED8]" : "text-slate-700 hover:text-[#1D4ED8]"
              }`}
            >
              <span
                className={`px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/")
                    ? "bg-blue-50/90 text-[#1D4ED8]"
                    : "hover:bg-slate-100/90"
                }`}
              >
                Home
              </span>
              {isActiveRoute("/") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#1D4ED8] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            {/* Flash Sale */}
            <Link
              href="/collections/flash-sale"
              aria-current={isActiveRoute("/collections/flash-sale") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/collections/flash-sale")
                  ? "text-[#EA580C]"
                  : "text-slate-700 hover:text-[#EA580C]"
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/collections/flash-sale")
                    ? "bg-orange-50 text-[#EA580C]"
                    : "hover:bg-orange-50/75"
                }`}
              >
                <span>Flash Sale</span>
                <span className="bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md inline-flex items-center leading-none shadow-2xs">
                  HOT
                </span>
              </span>
              {isActiveRoute("/collections/flash-sale") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#F97316] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            {/* New Arrivals */}
            <Link
              href="/collections/new-arrivals"
              aria-current={isActiveRoute("/collections/new-arrivals") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/collections/new-arrivals")
                  ? "text-[#1D4ED8]"
                  : "text-slate-700 hover:text-[#1D4ED8]"
              }`}
            >
              <span
                className={`px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/collections/new-arrivals")
                    ? "bg-blue-50/90 text-[#1D4ED8]"
                    : "hover:bg-slate-100/90"
                }`}
              >
                New Arrivals
              </span>
              {isActiveRoute("/collections/new-arrivals") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#1D4ED8] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            {/* Archive & Clearance */}
            <Link
              href="/collections/archive"
              aria-current={isActiveRoute("/collections/archive") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/collections/archive")
                  ? "text-[#1D4ED8]"
                  : "text-slate-700 hover:text-[#1D4ED8]"
              }`}
            >
              <span
                className={`px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/collections/archive")
                    ? "bg-blue-50/90 text-[#1D4ED8]"
                    : "hover:bg-slate-100/90"
                }`}
              >
                Archive &amp; Clearance
              </span>
              {isActiveRoute("/collections/archive") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#1D4ED8] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            {/* Subtle Visual Divider between Commerce & Services */}
            <span className="mx-1.5 h-5 w-px bg-slate-200/90 shrink-0" aria-hidden="true" />

            {/* Hire a Professional */}
            <Link
              href="/hire"
              aria-current={isActiveRoute("/hire") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/hire")
                  ? "text-[#1D4ED8]"
                  : "text-slate-700 hover:text-[#1D4ED8]"
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/hire")
                    ? "bg-blue-50/90 text-[#1D4ED8]"
                    : "hover:bg-slate-100/90"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Hire a Professional</span>
              </span>
              {isActiveRoute("/hire") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#1D4ED8] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            {/* Membership */}
            <Link
              href="/membership"
              aria-current={isActiveRoute("/membership") ? "page" : undefined}
              className={`relative h-full flex items-center px-1 whitespace-nowrap shrink-0 transition-colors ${
                isActiveRoute("/membership")
                  ? "text-[#1D4ED8]"
                  : "text-slate-700 hover:text-[#1D4ED8]"
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors duration-150 ${
                  isActiveRoute("/membership")
                    ? "bg-blue-50/90 text-[#1D4ED8]"
                    : "hover:bg-slate-100/90"
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-[#F97316]" aria-hidden="true" />
                <span>Membership</span>
              </span>
              {isActiveRoute("/membership") && (
                <span
                  className="absolute bottom-0 inset-x-3 h-[2.5px] bg-[#1D4ED8] rounded-t-full"
                  aria-hidden="true"
                />
              )}
            </Link>
          </div>
        </div>

        {/* Right Side Quick Utility Action */}
        <div className="hidden xl:flex items-center gap-2 shrink-0">
          <Link
            href="/track-order"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#0F172A] bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors"
          >
            <Package className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
            <span>Track Order</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
