"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { SettingsService, resolveSettingMediaUrl } from "../../services/settings";

export interface HeroBannerSlide {
  id: string;
  altText?: string;
  title?: string;
  imageUrl: string;
  tabletImageUrl?: string;
  mobileImageUrl?: string;
  linkUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface HeroSideBannerSlot {
  id: string;
  imageUrl: string;
  altText?: string;
  linkUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

interface HeroBannersManagerProps {
  bannersJson?: string;
  sideBannersJson?: string;
  onChange: (updatedJson: string) => void;
  onSideBannersChange: (updatedJson: string) => void;
  onSave?: () => void;
  saving?: boolean;
}

type PreviewDevice = "desktop" | "tablet" | "mobile";
type UploadTarget = "desktop" | "tablet" | "mobile" | "side-0" | "side-1";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB (supports animated GIFs)
const ACCEPTED_MIME = /^image\/(jpeg|jpg|png|webp|svg\+xml|gif)$/i;

const DEFAULT_SLIDE: Omit<HeroBannerSlide, "id"> = {
  altText: "",
  imageUrl: "",
  tabletImageUrl: "",
  mobileImageUrl: "",
  linkUrl: "",
  sortOrder: 0,
  isActive: true,
};

const QUICK_LINKS = [
  { label: "Flash Sale", value: "/flash-sale" },
  { label: "Shop All", value: "/shop" },
  { label: "Categories", value: "/categories" },
  { label: "Hire Pros", value: "/hire" },
];

const isGifUrl = (url?: string) => !!url && /\.gif(\?.*)?$/i.test(url.trim());

const resolveSlideForDevice = (
  slide: HeroBannerSlide,
  device: PreviewDevice,
): { url: string; fallbackFrom?: string } => {
  if (device === "mobile") {
    if (slide.mobileImageUrl?.trim()) return { url: slide.mobileImageUrl.trim() };
    if (slide.tabletImageUrl?.trim())
      return { url: slide.tabletImageUrl.trim(), fallbackFrom: "Tablet" };
    return { url: slide.imageUrl.trim(), fallbackFrom: "Desktop" };
  }
  if (device === "tablet") {
    if (slide.tabletImageUrl?.trim()) return { url: slide.tabletImageUrl.trim() };
    return { url: slide.imageUrl.trim(), fallbackFrom: "Desktop" };
  }
  return { url: slide.imageUrl.trim() };
};

export function HeroBannersManager({
  bannersJson = "[]",
  sideBannersJson = "[]",
  onChange,
  onSideBannersChange,
  onSave,
  saving = false,
}: HeroBannersManagerProps) {
  const [editingBanner, setEditingBanner] = useState<HeroBannerSlide | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Omit<HeroBannerSlide, "id">>(DEFAULT_SLIDE);
  const [uploadingField, setUploadingField] = useState<UploadTarget | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sideUploadError, setSideUploadError] = useState<string | null>(null);

  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [previewIndex, setPreviewIndex] = useState(0);
  const [isPreviewPaused, setIsPreviewPaused] = useState(false);

  const desktopFileRef = useRef<HTMLInputElement>(null);
  const tabletFileRef = useRef<HTMLInputElement>(null);
  const mobileFileRef = useRef<HTMLInputElement>(null);
  const sideFileRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Parse hero slider banners
  const banners = useMemo<HeroBannerSlide[]>(() => {
    try {
      const parsed = JSON.parse(bannersJson || "[]");
      if (Array.isArray(parsed)) {
        return [...parsed]
          .filter((item) => item && typeof item === "object")
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      }
    } catch {
      // ignore invalid JSON
    }
    return [];
  }, [bannersJson]);

  // Parse 2 fixed side banner slots
  const sideBanners = useMemo<[HeroSideBannerSlot, HeroSideBannerSlot]>(() => {
    let parsed: HeroSideBannerSlot[] = [];
    try {
      const raw = JSON.parse(sideBannersJson || "[]");
      if (Array.isArray(raw)) {
        parsed = raw.filter((item) => item && typeof item === "object");
      }
    } catch {
      // ignore invalid JSON
    }
    const slot0: HeroSideBannerSlot = parsed[0]
      ? {
          id: parsed[0].id || "side-banner-1",
          imageUrl: parsed[0].imageUrl || "",
          altText: parsed[0].altText || "",
          linkUrl: parsed[0].linkUrl || "",
          sortOrder: 0,
          isActive: parsed[0].isActive !== false,
        }
      : {
          id: "side-banner-1",
          imageUrl: "",
          altText: "",
          linkUrl: "",
          sortOrder: 0,
          isActive: true,
        };

    const slot1: HeroSideBannerSlot = parsed[1]
      ? {
          id: parsed[1].id || "side-banner-2",
          imageUrl: parsed[1].imageUrl || "",
          altText: parsed[1].altText || "",
          linkUrl: parsed[1].linkUrl || "",
          sortOrder: 1,
          isActive: parsed[1].isActive !== false,
        }
      : {
          id: "side-banner-2",
          imageUrl: "",
          altText: "",
          linkUrl: "",
          sortOrder: 1,
          isActive: true,
        };

    return [slot0, slot1];
  }, [sideBannersJson]);

  const activeBanners = useMemo(
    () => banners.filter((b) => b.isActive !== false && b.imageUrl?.trim()),
    [banners],
  );

  const activeSideBanners = useMemo(
    () => sideBanners.filter((b) => b.isActive !== false && b.imageUrl?.trim()),
    [sideBanners],
  );

  const safePreviewIndex =
    activeBanners.length > 0 ? previewIndex % activeBanners.length : 0;
  const currentPreviewSlide = activeBanners[safePreviewIndex];

  useEffect(() => {
    if (isPreviewPaused || activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setPreviewIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPreviewPaused, activeBanners.length]);

  const updateBanners = (next: HeroBannerSlide[]) => {
    const normalized = next.map((b, idx) => ({ ...b, sortOrder: idx * 10 }));
    onChange(JSON.stringify(normalized));
  };

  const updateSideSlot = (
    slotIndex: 0 | 1,
    patch: Partial<HeroSideBannerSlot>,
  ) => {
    const next: HeroSideBannerSlot[] = sideBanners.map((slot, idx) =>
      idx === slotIndex ? { ...slot, ...patch, sortOrder: idx } : slot,
    );
    // Only persist slots that have an imageUrl (or keep empty array if both empty)
    const serialized = next.filter((s) => s.imageUrl.trim().length > 0);
    onSideBannersChange(JSON.stringify(serialized));
  };

  const validateFile = (file: File): string | null => {
    if (!file.type.match(ACCEPTED_MIME)) {
      return "Only JPG, PNG, WEBP, GIF, or SVG files are allowed.";
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return "File exceeds 10MB limit. Please compress your image or GIF.";
    }
    return null;
  };

  const handleUploadSlideImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "desktop" | "tablet" | "mobile",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file);
    if (err) {
      setUploadError(err);
      return;
    }
    setUploadError(null);
    setUploadingField(target);
    try {
      const res = await SettingsService.uploadHeroBannerImage(file);
      setFormData((prev) => {
        if (target === "desktop") return { ...prev, imageUrl: res.imageUrl };
        if (target === "tablet") return { ...prev, tabletImageUrl: res.imageUrl };
        return { ...prev, mobileImageUrl: res.imageUrl };
      });
    } catch (uploadErr: unknown) {
      setUploadError(
        uploadErr instanceof Error ? uploadErr.message : "Failed to upload banner media.",
      );
    } finally {
      setUploadingField(null);
      if (target === "desktop" && desktopFileRef.current) desktopFileRef.current.value = "";
      if (target === "tablet" && tabletFileRef.current) tabletFileRef.current.value = "";
      if (target === "mobile" && mobileFileRef.current) mobileFileRef.current.value = "";
    }
  };

  const handleUploadSideImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotIndex: 0 | 1,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file);
    if (err) {
      setSideUploadError(err);
      return;
    }
    setSideUploadError(null);
    setUploadingField(`side-${slotIndex}`);
    try {
      const res = await SettingsService.uploadHeroBannerImage(file);
      updateSideSlot(slotIndex, { imageUrl: res.imageUrl, isActive: true });
    } catch (uploadErr: unknown) {
      setSideUploadError(
        uploadErr instanceof Error ? uploadErr.message : "Failed to upload side banner.",
      );
    } finally {
      setUploadingField(null);
      const ref = sideFileRefs[slotIndex]?.current;
      if (ref) ref.value = "";
    }
  };

  const openAddModal = () => {
    setEditingBanner(null);
    setUploadError(null);
    setFormData({
      ...DEFAULT_SLIDE,
      sortOrder: banners.length * 10,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (banner: HeroBannerSlide) => {
    setEditingBanner(banner);
    setUploadError(null);
    setFormData({
      altText: banner.altText || banner.title || "",
      imageUrl: banner.imageUrl || "",
      tabletImageUrl: banner.tabletImageUrl || "",
      mobileImageUrl: banner.mobileImageUrl || "",
      linkUrl: banner.linkUrl || "",
      sortOrder: banner.sortOrder ?? 0,
      isActive: banner.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl.trim()) {
      setUploadError("Desktop image or GIF is required.");
      return;
    }

    const cleaned: Omit<HeroBannerSlide, "id"> = {
      imageUrl: formData.imageUrl.trim(),
      tabletImageUrl: formData.tabletImageUrl?.trim() || undefined,
      mobileImageUrl: formData.mobileImageUrl?.trim() || undefined,
      altText: formData.altText?.trim() || undefined,
      linkUrl: formData.linkUrl?.trim() || undefined,
      sortOrder: Number(formData.sortOrder) || 0,
      isActive: formData.isActive,
    };

    if (editingBanner) {
      updateBanners(
        banners.map((b) => (b.id === editingBanner.id ? { ...cleaned, id: b.id } : b)),
      );
    } else {
      updateBanners([
        ...banners,
        {
          ...cleaned,
          id: `hero-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteSlide = (id: string) => {
    if (!window.confirm("Delete this hero slide?")) return;
    updateBanners(banners.filter((b) => b.id !== id));
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const copy = [...banners];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    updateBanners(copy);
  };

  const handleToggleSlideActive = (id: string) => {
    updateBanners(
      banners.map((b) => (b.id === id ? { ...b, isActive: b.isActive === false } : b)),
    );
  };

  const currentResolved = currentPreviewSlide
    ? resolveSlideForDevice(currentPreviewSlide, previewDevice)
    : null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Top Action Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 border-bottom">
        <div>
          <h5 className="mb-1 fw-bold text-dark d-flex align-items-center gap-2">
            <i className="bi bi-images text-primary"></i>
            Hero Slider &amp; Side Banners
            <span className="badge bg-primary-subtle text-primary rounded-pill fw-semibold" style={{ fontSize: "0.72rem" }}>
              Image &amp; GIF Only
            </span>
          </h5>
          <p className="text-muted small mb-0">
            Upload screen-specific images or animated GIFs (up to 10MB) with zero text overlays.
            Desktop, Tablet, and Mobile auto-fallback smoothly if optional sizes are omitted.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm px-3 d-flex align-items-center gap-2"
            onClick={openAddModal}
          >
            <i className="bi bi-plus-lg"></i>
            Add Hero Slide
          </button>
          {onSave && (
            <button
              type="button"
              className="btn btn-success btn-sm px-3 d-flex align-items-center gap-2"
              onClick={onSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" />
                  Saving...
                </>
              ) : (
                <>
                  <i className="bi bi-check2-circle"></i>
                  Save Banners
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* LIVE MULTI-DEVICE PREVIEW */}
      <div className="card border rounded-3 overflow-hidden bg-light">
        <div className="card-header bg-white py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="fw-semibold small text-dark">
              <i className="bi bi-eye me-1 text-primary"></i> Live Storefront Preview
            </span>
            <span className="badge bg-secondary-subtle text-secondary rounded-pill" style={{ fontSize: "0.7rem" }}>
              {activeBanners.length} active slide{activeBanners.length === 1 ? "" : "s"} ·{" "}
              {activeSideBanners.length}/2 side banners
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            {/* Device Switcher */}
            <div className="btn-group btn-group-sm" role="group" aria-label="Preview device">
              <button
                type="button"
                className={`btn ${previewDevice === "desktop" ? "btn-dark" : "btn-outline-secondary"}`}
                onClick={() => setPreviewDevice("desktop")}
              >
                <i className="bi bi-display me-1"></i>Desktop
              </button>
              <button
                type="button"
                className={`btn ${previewDevice === "tablet" ? "btn-dark" : "btn-outline-secondary"}`}
                onClick={() => setPreviewDevice("tablet")}
              >
                <i className="bi bi-tablet me-1"></i>Tablet
              </button>
              <button
                type="button"
                className={`btn ${previewDevice === "mobile" ? "btn-dark" : "btn-outline-secondary"}`}
                onClick={() => setPreviewDevice("mobile")}
              >
                <i className="bi bi-phone me-1"></i>Mobile
              </button>
            </div>

            {activeBanners.length > 1 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setIsPreviewPaused((p) => !p)}
                title={isPreviewPaused ? "Resume autoplay" : "Pause autoplay"}
              >
                <i className={`bi ${isPreviewPaused ? "bi-play-fill" : "bi-pause-fill"}`}></i>
              </button>
            )}
          </div>
        </div>

        <div className="card-body p-3 p-md-4">
          <div
            className="mx-auto transition-all"
            style={{
              maxWidth:
                previewDevice === "desktop"
                  ? "100%"
                  : previewDevice === "tablet"
                    ? "768px"
                    : "390px",
            }}
          >
            {previewDevice === "desktop" ? (
              <div className="row g-4 align-items-stretch">
                {/* Left 9 cols: Hero Slider (~2.5:1 compact 460px height) */}
                <div className="col-lg-9">
                  <div
                    className="position-relative rounded-4 overflow-hidden bg-dark shadow-sm"
                    style={{ height: 340 }}
                    onMouseEnter={() => setIsPreviewPaused(true)}
                    onMouseLeave={() => setIsPreviewPaused(false)}
                  >
                    {currentResolved?.url ? (
                      <img
                        src={resolveSettingMediaUrl(currentResolved.url)}
                        alt={currentPreviewSlide?.altText || "Hero preview"}
                        className="w-100 h-100"
                        style={{ objectFit: "cover", display: "block" }}
                      />
                    ) : (
                      <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white-50 p-4 text-center">
                        <i className="bi bi-image display-5 mb-2"></i>
                        <div className="fw-semibold">No Active Hero Slide</div>
                        <small>Click &ldquo;Add Hero Slide&rdquo; to upload a 1200×675 image or GIF.</small>
                      </div>
                    )}

                    {/* Clean Floating Dots Only */}
                    {activeBanners.length > 1 && (
                      <div
                        className="position-absolute bottom-0 start-50 translate-middle-x mb-2 px-2 py-1 rounded-pill d-flex align-items-center gap-1"
                        style={{ background: "rgba(15, 23, 42, 0.5)", backdropFilter: "blur(6px)" }}
                      >
                        {activeBanners.map((b, idx) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setPreviewIndex(idx)}
                            className="border-0 p-0 rounded-pill"
                            style={{
                              width: idx === safePreviewIndex ? 22 : 7,
                              height: 7,
                              backgroundColor:
                                idx === safePreviewIndex ? "#F97316" : "rgba(255,255,255,0.55)",
                              transition: "all 250ms ease",
                            }}
                            aria-label={`Go to slide ${idx + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 3 cols: 2 Stacked Side Banners matching exact slider height */}
                <div className="col-lg-3 d-flex flex-column gap-3" style={{ height: 340 }}>
                  {sideBanners.map((slot, idx) => (
                    <div
                      key={slot.id}
                      className="position-relative rounded-4 overflow-hidden bg-secondary-subtle flex-grow-1 shadow-sm"
                      style={{ minHeight: 0 }}
                    >
                      {slot.isActive && slot.imageUrl ? (
                        <img
                          src={resolveSettingMediaUrl(slot.imageUrl)}
                          alt={slot.altText || `Side banner ${idx + 1}`}
                          className="w-100 h-100"
                          style={{ objectFit: "cover", display: "block" }}
                        />
                      ) : (
                        <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-muted p-2 text-center">
                          <i className="bi bi-aspect-ratio fs-4 mb-1"></i>
                          <small className="fw-medium">Side Banner {idx + 1}</small>
                          <span style={{ fontSize: "0.7rem" }}>600×340 (16:9)</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Tablet (16:7) & Mobile (16:9) Preview Layout */
              <div className="d-flex flex-column gap-3">
                <div
                  className="position-relative rounded-4 overflow-hidden bg-dark shadow-sm"
                  style={{
                    aspectRatio: previewDevice === "tablet" ? "16 / 7" : "16 / 9",
                  }}
                >
                  {currentResolved?.url ? (
                    <>
                      <img
                        src={resolveSettingMediaUrl(currentResolved.url)}
                        alt={currentPreviewSlide?.altText || "Hero preview"}
                        className="w-100 h-100"
                        style={{ objectFit: "cover", display: "block" }}
                      />
                      {currentResolved.fallbackFrom && (
                        <span
                          className="badge position-absolute top-0 end-0 m-2"
                          style={{
                            backgroundColor: "rgba(15, 23, 42, 0.72)",
                            fontSize: "0.68rem",
                          }}
                        >
                          Fallback: {currentResolved.fallbackFrom} image
                        </span>
                      )}
                    </>
                  ) : (
                    <div className="w-100 h-100 d-flex align-items-center justify-content-center text-white-50 small">
                      No active hero slide
                    </div>
                  )}

                  {activeBanners.length > 1 && (
                    <div
                      className="position-absolute bottom-0 start-50 translate-middle-x mb-2 px-2 py-1 rounded-pill d-flex align-items-center gap-1"
                      style={{ background: "rgba(15, 23, 42, 0.5)", backdropFilter: "blur(6px)" }}
                    >
                      {activeBanners.map((b, idx) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setPreviewIndex(idx)}
                          className="border-0 p-0 rounded-pill"
                          style={{
                            width: idx === safePreviewIndex ? 18 : 6,
                            height: 6,
                            backgroundColor:
                              idx === safePreviewIndex ? "#F97316" : "rgba(255,255,255,0.55)",
                          }}
                          aria-label={`Slide ${idx + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* 2 Side Banners side-by-side below slider */}
                <div className="row g-2">
                  {sideBanners.map((slot, idx) => (
                    <div className="col-6" key={slot.id}>
                      <div
                        className="rounded-3 overflow-hidden bg-secondary-subtle shadow-sm"
                        style={{ aspectRatio: "16 / 9" }}
                      >
                        {slot.isActive && slot.imageUrl ? (
                          <img
                            src={resolveSettingMediaUrl(slot.imageUrl)}
                            alt={slot.altText || `Side banner ${idx + 1}`}
                            className="w-100 h-100"
                            style={{ objectFit: "cover", display: "block" }}
                          />
                        ) : (
                          <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted" style={{ fontSize: "0.72rem" }}>
                            Side {idx + 1}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1: HERO SLIDER SLIDES LIST */}
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h6 className="fw-bold mb-0 text-dark">
              1. Main Hero Slider Slides ({banners.length})
            </h6>
            <small className="text-muted">
              Screen-specific creatives: Desktop (1200×675), Tablet (1024×450), Mobile Web &amp; App (800×450).
            </small>
          </div>
        </div>

        {banners.length === 0 ? (
          <div className="border border-dashed rounded-3 p-5 text-center bg-light">
            <i className="bi bi-images display-5 text-secondary d-block mb-2"></i>
            <h6 className="fw-semibold text-dark">No hero slides configured yet</h6>
            <p className="text-muted small mb-3">
              Add your first image or GIF slide with Desktop, Tablet, and Mobile artwork.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
              <i className="bi bi-plus-lg me-1"></i> Add First Slide
            </button>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {banners.map((slide, index) => (
              <div
                key={slide.id}
                className={`card border rounded-3 shadow-sm ${slide.isActive === false ? "opacity-75 bg-light" : "bg-white"}`}
              >
                <div className="card-body p-3 d-flex flex-wrap align-items-center gap-3">
                  {/* Thumbnail */}
                  <div
                    className="rounded-3 overflow-hidden bg-dark flex-shrink-0 position-relative"
                    style={{ width: 144, aspectRatio: "16 / 9" }}
                  >
                    <img
                      src={resolveSettingMediaUrl(slide.imageUrl)}
                      alt={slide.altText || `Slide ${index + 1}`}
                      className="w-100 h-100"
                      style={{ objectFit: "cover", display: "block" }}
                    />
                    {isGifUrl(slide.imageUrl) && (
                      <span
                        className="badge bg-warning text-dark position-absolute top-0 start-0 m-1"
                        style={{ fontSize: "0.62rem" }}
                      >
                        GIF
                      </span>
                    )}
                  </div>

                  {/* Metadata & Device Coverage Pills */}
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                      <span className="fw-semibold text-dark text-truncate">
                        {slide.altText || slide.title || `Hero Slide #${index + 1}`}
                      </span>
                      <span
                        className={`badge rounded-pill ${slide.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}
                        style={{ fontSize: "0.7rem" }}
                      >
                        {slide.isActive !== false ? "Active" : "Hidden"}
                      </span>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle" style={{ fontSize: "0.7rem" }}>
                        <i className="bi bi-display me-1"></i>Desktop ✓
                      </span>
                      <span
                        className={`badge border ${
                          slide.tabletImageUrl
                            ? "bg-success-subtle text-success border-success-subtle"
                            : "bg-light text-muted"
                        }`}
                        style={{ fontSize: "0.7rem" }}
                      >
                        <i className="bi bi-tablet me-1"></i>
                        {slide.tabletImageUrl ? "Tablet ✓" : "Tablet (Auto-fallback)"}
                      </span>
                      <span
                        className={`badge border ${
                          slide.mobileImageUrl
                            ? "bg-success-subtle text-success border-success-subtle"
                            : "bg-light text-muted"
                        }`}
                        style={{ fontSize: "0.7rem" }}
                      >
                        <i className="bi bi-phone me-1"></i>
                        {slide.mobileImageUrl ? "Mobile ✓" : "Mobile (Auto-fallback)"}
                      </span>
                    </div>

                    <div className="small text-muted text-truncate">
                      <i className="bi bi-link-45deg me-1"></i>
                      {slide.linkUrl ? (
                        <code className="text-primary">{slide.linkUrl}</code>
                      ) : (
                        <span>Non-clickable (no link)</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      disabled={index === 0}
                      onClick={() => handleMoveSlide(index, -1)}
                      title="Move up"
                    >
                      <i className="bi bi-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      disabled={index === banners.length - 1}
                      onClick={() => handleMoveSlide(index, 1)}
                      title="Move down"
                    >
                      <i className="bi bi-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${slide.isActive !== false ? "btn-outline-warning" : "btn-outline-success"}`}
                      onClick={() => handleToggleSlideActive(slide.id)}
                      title={slide.isActive !== false ? "Hide slide" : "Show slide"}
                    >
                      <i className={`bi ${slide.isActive !== false ? "bi-eye-slash" : "bi-eye"}`}></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => openEditModal(slide)}
                      title="Edit slide"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDeleteSlide(slide.id)}
                      title="Delete slide"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: RIGHT SIDE BANNERS (2 FIXED SLOTS) */}
      <div className="pt-3 border-top">
        <div className="mb-3">
          <h6 className="fw-bold mb-0 text-dark">
            2. Right Side Promo Banners (2 Slots)
          </h6>
          <small className="text-muted">
            Single image or GIF per slot (recommended 380×222). Shown stacked on Desktop right,
            and side-by-side below the slider on Tablet, Mobile Web &amp; Mobile App.
          </small>
        </div>

        {sideUploadError && (
          <div className="alert alert-danger py-2 px-3 small mb-3 d-flex justify-content-between align-items-center">
            <span>{sideUploadError}</span>
            <button
              type="button"
              className="btn-close btn-sm"
              onClick={() => setSideUploadError(null)}
            />
          </div>
        )}

        <div className="row g-3">
          {([0, 1] as const).map((slotIndex) => {
            const slot = sideBanners[slotIndex];
            const isUploading = uploadingField === `side-${slotIndex}`;
            return (
              <div className="col-md-6" key={slot.id}>
                <div className="card border rounded-3 h-100 shadow-sm">
                  <div className="card-header bg-white py-2 px-3 d-flex justify-content-between align-items-center">
                    <span className="fw-semibold small text-dark">
                      Side Banner {slotIndex + 1}{" "}
                      <span className="text-muted fw-normal">
                        ({slotIndex === 0 ? "Top / Left" : "Bottom / Right"})
                      </span>
                    </span>
                    <div className="form-check form-switch m-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`side-active-${slotIndex}`}
                        checked={slot.isActive !== false}
                        onChange={(e) =>
                          updateSideSlot(slotIndex, { isActive: e.target.checked })
                        }
                      />
                      <label
                        className="form-check-label small text-muted"
                        htmlFor={`side-active-${slotIndex}`}
                      >
                        Active
                      </label>
                    </div>
                  </div>
                  <div className="card-body p-3 d-flex flex-column gap-3">
                    {/* 16:9 Upload Preview */}
                    <div
                      className="position-relative rounded-3 overflow-hidden border bg-light"
                      style={{ aspectRatio: "16 / 9" }}
                    >
                      {slot.imageUrl ? (
                        <>
                          <img
                            src={resolveSettingMediaUrl(slot.imageUrl)}
                            alt={slot.altText || `Side banner ${slotIndex + 1}`}
                            className="w-100 h-100"
                            style={{ objectFit: "cover", display: "block" }}
                          />
                          {isGifUrl(slot.imageUrl) && (
                            <span className="badge bg-warning text-dark position-absolute top-0 start-0 m-2">
                              GIF
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2 shadow-sm"
                            onClick={() => updateSideSlot(slotIndex, { imageUrl: "" })}
                            title="Remove image"
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>
                        </>
                      ) : (
                        <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-muted p-3 text-center">
                          <i className="bi bi-cloud-arrow-up fs-3 mb-1 text-primary"></i>
                          <div className="small fw-medium">Upload Image or GIF</div>
                          <span style={{ fontSize: "0.72rem" }}>Recommended: 380×222 · Max 10MB</span>
                        </div>
                      )}
                    </div>

                    {/* Upload + URL Input */}
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Image/GIF URL or upload →"
                        value={slot.imageUrl}
                        onChange={(e) =>
                          updateSideSlot(slotIndex, { imageUrl: e.target.value })
                        }
                      />
                      <input
                        ref={sideFileRefs[slotIndex]}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                        className="d-none"
                        onChange={(e) => handleUploadSideImage(e, slotIndex)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        disabled={isUploading}
                        onClick={() => sideFileRefs[slotIndex]?.current?.click()}
                      >
                        {isUploading ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <>
                            <i className="bi bi-upload me-1"></i>Upload
                          </>
                        )}
                      </button>
                    </div>

                    {/* Link & Alt */}
                    <div className="row g-2">
                      <div className="col-12">
                        <label className="form-label small fw-medium mb-1">
                          Click Link URL <span className="text-muted fw-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="/flash-sale or https://..."
                          value={slot.linkUrl || ""}
                          onChange={(e) =>
                            updateSideSlot(slotIndex, { linkUrl: e.target.value })
                          }
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-medium mb-1">
                          Alt Text <span className="text-muted fw-normal">(SEO / Accessibility)</span>
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="e.g., Mega Flash Deals 60% Off"
                          value={slot.altText || ""}
                          onChange={(e) =>
                            updateSideSlot(slotIndex, { altText: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ADD / EDIT HERO SLIDE MODAL */}
      {isModalOpen && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(15, 23, 42, 0.55)", zIndex: 1055 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form className="modal-content border-0 shadow-lg rounded-4" onSubmit={handleSaveModal}>
              <div className="modal-header border-bottom px-4 py-3">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    {editingBanner ? "Edit Hero Slide" : "Add New Hero Slide"}
                  </h5>
                  <small className="text-muted">
                    Pure image/GIF slide — no text overlays are rendered on the storefront.
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setIsModalOpen(false)}
                />
              </div>

              <div className="modal-body px-4 py-3 d-flex flex-column gap-4">
                {uploadError && (
                  <div className="alert alert-danger py-2 px-3 small mb-0">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {uploadError}
                  </div>
                )}

                {/* 3 Screen-Based Media Upload Cards */}
                <div className="row g-3">
                  {/* DESKTOP (Required) */}
                  <div className="col-12">
                    <div className="p-3 border rounded-3 bg-light">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="fw-semibold small mb-0 text-dark">
                          <i className="bi bi-display text-primary me-1"></i>
                          Desktop Image / GIF <span className="text-danger">*</span>
                        </label>
                        <span className="badge bg-primary-subtle text-primary" style={{ fontSize: "0.7rem" }}>
                          Wide · Recommended 1150×460 · Max 10MB
                        </span>
                      </div>

                      {formData.imageUrl && (
                        <div
                          className="rounded-3 overflow-hidden bg-dark mb-2 position-relative"
                          style={{ maxHeight: 200, aspectRatio: "16 / 9" }}
                        >
                          <img
                            src={resolveSettingMediaUrl(formData.imageUrl)}
                            alt="Desktop preview"
                            className="w-100 h-100"
                            style={{ objectFit: "cover", display: "block" }}
                          />
                        </div>
                      )}

                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Paste Desktop image/GIF URL or upload →"
                          value={formData.imageUrl}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, imageUrl: e.target.value }))
                          }
                          required
                        />
                        <input
                          ref={desktopFileRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                          className="d-none"
                          onChange={(e) => handleUploadSlideImage(e, "desktop")}
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={uploadingField === "desktop"}
                          onClick={() => desktopFileRef.current?.click()}
                        >
                          {uploadingField === "desktop" ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <>
                              <i className="bi bi-upload me-1"></i>Upload
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* TABLET (Optional) */}
                  <div className="col-md-6">
                    <div className="p-3 border rounded-3 bg-white h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="fw-semibold small mb-0 text-dark">
                          <i className="bi bi-tablet text-info me-1"></i>
                          Tablet Image / GIF
                        </label>
                        <span className="badge bg-light text-muted border" style={{ fontSize: "0.68rem" }}>
                          16:7 · 1024×450
                        </span>
                      </div>

                      {formData.tabletImageUrl ? (
                        <div
                          className="rounded-3 overflow-hidden bg-dark mb-2 position-relative"
                          style={{ aspectRatio: "16 / 7" }}
                        >
                          <img
                            src={resolveSettingMediaUrl(formData.tabletImageUrl)}
                            alt="Tablet preview"
                            className="w-100 h-100"
                            style={{ objectFit: "cover", display: "block" }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 py-0 px-1"
                            onClick={() =>
                              setFormData((prev) => ({ ...prev, tabletImageUrl: "" }))
                            }
                          >
                            <i className="bi bi-x"></i>
                          </button>
                        </div>
                      ) : (
                        <div className="small text-muted mb-2">
                          Optional — auto-uses Desktop image if left empty.
                        </div>
                      )}

                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Tablet image/GIF URL..."
                          value={formData.tabletImageUrl || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, tabletImageUrl: e.target.value }))
                          }
                        />
                        <input
                          ref={tabletFileRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                          className="d-none"
                          onChange={(e) => handleUploadSlideImage(e, "tablet")}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={uploadingField === "tablet"}
                          onClick={() => tabletFileRef.current?.click()}
                        >
                          {uploadingField === "tablet" ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <i className="bi bi-upload"></i>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* MOBILE WEB & APP (Optional) */}
                  <div className="col-md-6">
                    <div className="p-3 border rounded-3 bg-white h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="fw-semibold small mb-0 text-dark">
                          <i className="bi bi-phone text-success me-1"></i>
                          Mobile Web &amp; App
                        </label>
                        <span className="badge bg-light text-muted border" style={{ fontSize: "0.68rem" }}>
                          16:9 · 800×450
                        </span>
                      </div>

                      {formData.mobileImageUrl ? (
                        <div
                          className="rounded-3 overflow-hidden bg-dark mb-2 position-relative"
                          style={{ aspectRatio: "16 / 9" }}
                        >
                          <img
                            src={resolveSettingMediaUrl(formData.mobileImageUrl)}
                            alt="Mobile preview"
                            className="w-100 h-100"
                            style={{ objectFit: "cover", display: "block" }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 py-0 px-1"
                            onClick={() =>
                              setFormData((prev) => ({ ...prev, mobileImageUrl: "" }))
                            }
                          >
                            <i className="bi bi-x"></i>
                          </button>
                        </div>
                      ) : (
                        <div className="small text-muted mb-2">
                          Optional — auto-falls back to Tablet or Desktop.
                        </div>
                      )}

                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Mobile image/GIF URL..."
                          value={formData.mobileImageUrl || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, mobileImageUrl: e.target.value }))
                          }
                        />
                        <input
                          ref={mobileFileRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                          className="d-none"
                          onChange={(e) => handleUploadSlideImage(e, "mobile")}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={uploadingField === "mobile"}
                          onClick={() => mobileFileRef.current?.click()}
                        >
                          {uploadingField === "mobile" ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <i className="bi bi-upload"></i>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Click Link & Metadata */}
                <div className="row g-3">
                  <div className="col-md-7">
                    <label className="form-label small fw-semibold mb-1">
                      Click Link URL <span className="text-muted fw-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="/flash-sale, /products/slug, or https://..."
                      value={formData.linkUrl || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, linkUrl: e.target.value }))
                      }
                    />
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {QUICK_LINKS.map((q) => (
                        <button
                          key={q.value}
                          type="button"
                          className="btn btn-light border py-0 px-2"
                          style={{ fontSize: "0.7rem" }}
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, linkUrl: q.value }))
                          }
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="col-md-5">
                    <label className="form-label small fw-semibold mb-1">
                      Alt Text / Admin Label <span className="text-muted fw-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., Winter Tech Campaign"
                      value={formData.altText || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, altText: e.target.value }))
                      }
                    />
                    <div className="form-text" style={{ fontSize: "0.7rem" }}>
                      Used for SEO &amp; screen readers only (not shown on banner).
                    </div>
                  </div>

                  <div className="col-12 d-flex align-items-center justify-content-between pt-2 border-top">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="slide-active-toggle"
                        checked={formData.isActive}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, isActive: e.target.checked }))
                        }
                      />
                      <label className="form-check-label small fw-medium" htmlFor="slide-active-toggle">
                        Active on Storefront &amp; Mobile App
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-top px-4 py-3">
                <button
                  type="button"
                  className="btn btn-light btn-sm px-3"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm px-4"
                  disabled={!!uploadingField}
                >
                  {editingBanner ? "Update Slide" : "Add Slide"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
