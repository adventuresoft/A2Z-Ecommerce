/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CollectionItem } from "@/services/collections";
import styles from "../collections.module.css";

interface CollectionsTableProps {
  collections: CollectionItem[];
  loading: boolean;
  onDelete: (col: CollectionItem) => void;
  onToggleHomePage?: (col: CollectionItem) => void;
  togglingHomeId?: string | null;
  onToggleActive?: (col: CollectionItem) => void;
  togglingActiveId?: string | null;
  onUpdateSortOrder?: (col: CollectionItem, newSortOrder: number) => void;
  updatingOrderId?: string | null;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
).replace(/\/api\/v1\/?$/, "");

const STORE_URL = (
  process.env.NEXT_PUBLIC_STORE_URL ||
  process.env.NEXT_PUBLIC_STOREFRONT_URL ||
  "http://localhost:3000"
).replace(/\/$/, "");

function resolveBannerUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}

function getTemplateLabel(template?: string): string {
  if (template === "collection-1") return "Spotlight 4-Card Slider";
  if (template === "collection-2") return "Tabbed 5-Card Slider";
  return "Default";
}

function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getScheduleInfo(col: CollectionItem) {
  const now = Date.now();
  const start = col.startDate ? new Date(col.startDate).getTime() : null;
  const end = col.endDate ? new Date(col.endDate).getTime() : null;

  if (!start && !end) {
    return {
      label: "Evergreen",
      tone: "neutral" as const,
      detail: "Always visible when active",
    };
  }

  if (end && end < now) {
    return {
      label: "Ended",
      tone: "ended" as const,
      detail: `Ended ${formatShortDate(col.endDate)}`,
    };
  }

  if (start && start > now) {
    return {
      label: "Scheduled",
      tone: "scheduled" as const,
      detail: end
        ? `${formatShortDate(col.startDate)} – ${formatShortDate(col.endDate)}`
        : `Starts ${formatShortDate(col.startDate)}`,
    };
  }

  if (end) {
    return {
      label: "Live timer",
      tone: "live" as const,
      detail: `Ends ${formatShortDate(col.endDate)}`,
    };
  }

  return {
    label: "Live",
    tone: "live" as const,
    detail: `Since ${formatShortDate(col.startDate)}`,
  };
}

function SortOrderCell({
  collection,
  isUpdating,
  onCommit,
}: {
  collection: CollectionItem;
  isUpdating: boolean;
  onCommit?: (col: CollectionItem, newOrder: number) => void;
}) {
  const [value, setValue] = useState<string>(String(collection.sortOrder ?? 0));

  useEffect(() => {
    setValue(String(collection.sortOrder ?? 0));
  }, [collection.sortOrder]);

  const commitChange = () => {
    const parsed = parseInt(value, 10);
    const normalized = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setValue(String(normalized));
    if (normalized !== (collection.sortOrder ?? 0)) {
      onCommit?.(collection, normalized);
    }
  };

  return (
    <div className="d-inline-flex align-items-center position-relative">
      <input
        type="number"
        min={0}
        className={styles.orderInput}
        style={{ paddingRight: isUpdating ? 20 : undefined }}
        value={value}
        disabled={isUpdating}
        aria-label={`Display order for ${collection.name}`}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commitChange}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          } else if (e.key === "Escape") {
            setValue(String(collection.sortOrder ?? 0));
          }
        }}
      />
      {isUpdating && (
        <span
          className="spinner-border spinner-border-sm text-primary position-absolute"
          style={{ right: 5, width: "0.75rem", height: "0.75rem" }}
          role="status"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function RuleChips({ collection }: { collection: CollectionItem }) {
  const catCount = collection._count?.categories || 0;
  const tagCount = collection._count?.tags || 0;
  const prodCount = collection._count?.products || 0;

  if (catCount === 0 && tagCount === 0 && prodCount === 0) {
    return <span className="text-muted small">All active products</span>;
  }

  return (
    <div className="d-flex flex-wrap gap-1">
      {catCount > 0 && (
        <span className={styles.ruleChip}>
          <i className="bi bi-folder2 text-secondary" />
          {catCount} {catCount === 1 ? "category" : "categories"}
        </span>
      )}
      {tagCount > 0 && (
        <span className={styles.ruleChip}>
          <i className="bi bi-tag text-primary" />
          {tagCount} {tagCount === 1 ? "tag" : "tags"}
        </span>
      )}
      {prodCount > 0 && (
        <span className={styles.ruleChip}>
          <i className="bi bi-pin-angle text-warning" />
          {prodCount} pinned
        </span>
      )}
    </div>
  );
}

function ScheduleBadge({ collection }: { collection: CollectionItem }) {
  const schedule = getScheduleInfo(collection);
  const badgeToneClass =
    schedule.tone === "live"
      ? "bg-danger-subtle text-danger border-danger-subtle"
      : schedule.tone === "scheduled"
      ? "bg-warning-subtle text-warning-emphasis border-warning-subtle"
      : schedule.tone === "ended"
      ? "bg-secondary-subtle text-secondary border-secondary-subtle"
      : "bg-light text-secondary border";

  return (
    <div>
      <span className={`${styles.badgePill} ${badgeToneClass}`}>
        {schedule.tone === "live" && <i className="bi bi-stopwatch" />}
        {schedule.tone === "scheduled" && <i className="bi bi-calendar-event" />}
        {schedule.tone === "ended" && <i className="bi bi-calendar-x" />}
        {schedule.label}
      </span>
      <div className={`text-muted mt-1 ${styles.tabular}`} style={{ fontSize: "0.75rem" }}>
        {schedule.detail}
      </div>
    </div>
  );
}

function StatusToggleButton({
  collection,
  isToggling,
  onToggle,
}: {
  collection: CollectionItem;
  isToggling: boolean;
  onToggle?: (col: CollectionItem) => void;
}) {
  return (
    <button
      type="button"
      disabled={isToggling}
      onClick={() => onToggle?.(collection)}
      className={`${styles.statusToggle} ${
        collection.isActive ? styles.statusActive : styles.statusDraft
      }`}
      title={collection.isActive ? "Click to set as Draft" : "Click to publish Active"}
      aria-label={`Toggle status for ${collection.name}`}
    >
      {isToggling ? (
        <span
          className="spinner-border spinner-border-sm"
          style={{ width: "0.7rem", height: "0.7rem" }}
          role="status"
          aria-hidden="true"
        />
      ) : (
        <span
          className={styles.statusDot}
          style={{ backgroundColor: collection.isActive ? "#059669" : "#94a3b8" }}
        />
      )}
      <span>{collection.isActive ? "Active" : "Draft"}</span>
    </button>
  );
}

function HomeSwitch({
  collection,
  isToggling,
  onToggle,
  idPrefix,
}: {
  collection: CollectionItem;
  isToggling: boolean;
  onToggle?: (col: CollectionItem) => void;
  idPrefix: string;
}) {
  const inputId = `${idPrefix}-home-${collection.id}`;
  return (
    <div className="d-inline-flex align-items-center gap-1.5">
      <div className="form-check form-switch m-0">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id={inputId}
          checked={Boolean(collection.showOnHomePage)}
          disabled={isToggling}
          onChange={() => onToggle?.(collection)}
          aria-label={`Show ${collection.name} on Home Page`}
          style={{ cursor: "pointer" }}
        />
      </div>
      <label
        htmlFor={inputId}
        className={`small mb-0 ${
          collection.showOnHomePage ? "text-primary fw-semibold" : "text-muted"
        }`}
        style={{ cursor: "pointer", fontSize: "0.76rem" }}
      >
        Home
      </label>
    </div>
  );
}

export function CollectionsTable({
  collections,
  loading,
  onDelete,
  onToggleHomePage,
  togglingHomeId,
  onToggleActive,
  togglingActiveId,
  onUpdateSortOrder,
  updatingOrderId,
  hasActiveFilters = false,
  onResetFilters,
}: CollectionsTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopySlug = async (col: CollectionItem) => {
    const url = `${STORE_URL}/collections/${col.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(col.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === col.id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable in non-secure context; ignore silently
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
        <span className="small">Loading collections...</span>
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div className="text-center py-5 px-3">
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
          style={{ width: 48, height: 48, backgroundColor: "#f1f5f9", color: "#64748b" }}
        >
          <i className="bi bi-collection fs-5" />
        </div>
        <h3 className="h6 fw-semibold text-dark mb-1">
          {hasActiveFilters ? "No matching collections" : "No collections created yet"}
        </h3>
        <p className="text-muted small mb-3">
          {hasActiveFilters
            ? "Try adjusting your search query or clearing the active filters."
            : "Create your first curated collection to group products for campaigns and home sliders."}
        </p>
        {hasActiveFilters && onResetFilters ? (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-3"
            onClick={onResetFilters}
          >
            Clear filters
          </button>
        ) : (
          <Link href="/catalog/collections/new" className="btn btn-sm btn-primary rounded-3">
            <i className="bi bi-plus-lg me-1" />
            New collection
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="d-none d-md-block table-responsive">
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: "28%" }}>Collection</th>
              <th style={{ width: "18%" }}>Storefront URL</th>
              <th style={{ width: "17%" }}>Rules</th>
              <th style={{ width: "13%" }}>Schedule</th>
              <th style={{ width: "12%" }}>Placement</th>
              <th style={{ width: "12%" }} className="text-end">
                Status &amp; Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {collections.map((col) => {
              const bannerSrc = resolveBannerUrl(col.bannerUrl);
              const storefrontLink = `${STORE_URL}/collections/${col.slug}`;
              const isCopied = copiedId === col.id;

              return (
                <tr key={col.id}>
                  <td>
                    <div className="d-flex align-items-start gap-2.5">
                      <div className={styles.thumb}>
                        {bannerSrc ? (
                          <img src={bannerSrc} alt={`${col.name} banner`} />
                        ) : (
                          <i className="bi bi-image" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0 flex-grow-1">
                        <div className="d-flex align-items-center gap-1.5 flex-wrap">
                          <Link
                            href={`/catalog/collections/${col.id}/edit`}
                            className={styles.titleLink}
                          >
                            {col.name}
                          </Link>
                          <span className={`${styles.badgePill} ${styles.templatePill}`}>
                            {getTemplateLabel(col.designTemplate)}
                          </span>
                          {col.badgeText && (
                            <span className={`${styles.badgePill} ${styles.promoBadge}`}>
                              {col.badgeText}
                            </span>
                          )}
                        </div>
                        {col.description && (
                          <div
                            className="text-muted text-truncate mt-0.5"
                            style={{ fontSize: "0.78rem", maxWidth: 260 }}
                          >
                            {col.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className={styles.slugBox}>
                      <code className={styles.slugCode} title={`/collections/${col.slug}`}>
                        /{col.slug}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopySlug(col)}
                        className={`${styles.iconBtn} ${
                          isCopied ? styles.iconBtnSuccess : ""
                        }`}
                        title={isCopied ? "Copied!" : "Copy storefront URL"}
                        aria-label={`Copy URL for ${col.name}`}
                      >
                        <i className={`bi ${isCopied ? "bi-check2" : "bi-copy"}`} />
                      </button>
                      <a
                        href={storefrontLink}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.iconBtn}
                        title="Open on storefront"
                        aria-label={`Open ${col.name} on storefront`}
                      >
                        <i className="bi bi-box-arrow-up-right" />
                      </a>
                    </div>
                  </td>

                  <td>
                    <RuleChips collection={col} />
                  </td>

                  <td>
                    <ScheduleBadge collection={col} />
                  </td>

                  <td>
                    <div className="d-flex align-items-center gap-2.5 flex-wrap">
                      <SortOrderCell
                        collection={col}
                        isUpdating={updatingOrderId === col.id}
                        onCommit={onUpdateSortOrder}
                      />
                      <HomeSwitch
                        collection={col}
                        isToggling={togglingHomeId === col.id}
                        onToggle={onToggleHomePage}
                        idPrefix="desktop"
                      />
                    </div>
                  </td>

                  <td className="text-end">
                    <div className="d-inline-flex align-items-center justify-content-end gap-1.5">
                      <StatusToggleButton
                        collection={col}
                        isToggling={togglingActiveId === col.id}
                        onToggle={onToggleActive}
                      />
                      <Link
                        href={`/catalog/collections/${col.id}/edit`}
                        className={styles.iconBtn}
                        title="Edit collection"
                        aria-label={`Edit ${col.name}`}
                      >
                        <i className="bi bi-pencil" />
                      </Link>
                      <button
                        type="button"
                        className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                        onClick={() => onDelete(col)}
                        title="Delete collection"
                        aria-label={`Delete ${col.name}`}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="d-md-none">
        {collections.map((col) => {
          const bannerSrc = resolveBannerUrl(col.bannerUrl);
          const storefrontLink = `${STORE_URL}/collections/${col.slug}`;
          const isCopied = copiedId === col.id;

          return (
            <div key={col.id} className={styles.mobileCard}>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div className="d-flex align-items-start gap-2.5 min-w-0">
                  <div className={styles.thumb}>
                    {bannerSrc ? (
                      <img src={bannerSrc} alt={`${col.name} banner`} />
                    ) : (
                      <i className="bi bi-image" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/catalog/collections/${col.id}/edit`}
                      className={`${styles.titleLink} d-block text-truncate`}
                    >
                      {col.name}
                    </Link>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      <span className={`${styles.badgePill} ${styles.templatePill}`}>
                        {getTemplateLabel(col.designTemplate)}
                      </span>
                      {col.badgeText && (
                        <span className={`${styles.badgePill} ${styles.promoBadge}`}>
                          {col.badgeText}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <StatusToggleButton
                  collection={col}
                  isToggling={togglingActiveId === col.id}
                  onToggle={onToggleActive}
                />
              </div>

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 border-top border-bottom my-2">
                <div className={styles.slugBox}>
                  <code className={styles.slugCode}>/{col.slug}</code>
                  <button
                    type="button"
                    onClick={() => handleCopySlug(col)}
                    className={`${styles.iconBtn} ${isCopied ? styles.iconBtnSuccess : ""}`}
                    aria-label={`Copy URL for ${col.name}`}
                  >
                    <i className={`bi ${isCopied ? "bi-check2" : "bi-copy"}`} />
                  </button>
                  <a
                    href={storefrontLink}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.iconBtn}
                    aria-label={`Open ${col.name} on storefront`}
                  >
                    <i className="bi bi-box-arrow-up-right" />
                  </a>
                </div>
                <ScheduleBadge collection={col} />
              </div>

              <div className="mb-2">
                <RuleChips collection={col} />
              </div>

              <div className="d-flex align-items-center justify-content-between gap-2 pt-1">
                <div className="d-flex align-items-center gap-2.5">
                  <SortOrderCell
                    collection={col}
                    isUpdating={updatingOrderId === col.id}
                    onCommit={onUpdateSortOrder}
                  />
                  <HomeSwitch
                    collection={col}
                    isToggling={togglingHomeId === col.id}
                    onToggle={onToggleHomePage}
                    idPrefix="mobile"
                  />
                </div>
                <div className="d-flex align-items-center gap-1.5">
                  <Link
                    href={`/catalog/collections/${col.id}/edit`}
                    className={styles.iconBtn}
                    aria-label={`Edit ${col.name}`}
                  >
                    <i className="bi bi-pencil" />
                  </Link>
                  <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                    onClick={() => onDelete(col)}
                    aria-label={`Delete ${col.name}`}
                  >
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
