"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  collectionsService,
  CollectionItem,
  CollectionDesignTemplate,
} from "../../../services/collections";
import { CollectionsTable } from "./components/CollectionsTable";
import { CollectionDeleteModal } from "./components/CollectionDeleteModal";
import styles from "./collections.module.css";

export default function CollectionsPage() {
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [homeFilter, setHomeFilter] = useState("");
  const [templateFilter, setTemplateFilter] = useState<"" | CollectionDesignTemplate>("");

  // Inline mutation states
  const [togglingHomeId, setTogglingHomeId] = useState<string | null>(null);
  const [togglingActiveId, setTogglingActiveId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [collectionToDelete, setCollectionToDelete] = useState<CollectionItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Alerts
  const [alert, setAlert] = useState<{
    type: "success" | "danger" | "info";
    text: string;
  } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await collectionsService.getCollections({
        page,
        limit,
        search: debouncedSearch || undefined,
        isActive: statusFilter === "" ? undefined : statusFilter === "true",
        showOnHomePage: homeFilter === "" ? undefined : homeFilter === "true",
        designTemplate: templateFilter || undefined,
      });
      setCollections(res.data || []);
      setTotal(res.meta?.total || 0);
      setTotalPages(res.meta?.totalPages || 1);
    } catch (err: any) {
      setAlert({
        type: "danger",
        text: err?.message || "Failed to load collections.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, homeFilter, templateFilter]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const handleToggleHomePage = async (col: CollectionItem) => {
    const nextVal = !col.showOnHomePage;
    setTogglingHomeId(col.id);
    try {
      await collectionsService.updateCollection(col.id, {
        showOnHomePage: nextVal,
      });
      setCollections((prev) =>
        prev.map((item) =>
          item.id === col.id ? { ...item, showOnHomePage: nextVal } : item
        )
      );
      setAlert({
        type: "success",
        text: nextVal
          ? `"${col.name}" is now shown on the Home Page.`
          : `"${col.name}" was removed from the Home Page.`,
      });
    } catch (err: any) {
      setAlert({
        type: "danger",
        text: err?.message || "Failed to update Home Page visibility.",
      });
    } finally {
      setTogglingHomeId(null);
    }
  };

  const handleToggleActive = async (col: CollectionItem) => {
    const nextVal = !col.isActive;
    setTogglingActiveId(col.id);
    try {
      await collectionsService.updateCollection(col.id, {
        isActive: nextVal,
      });
      setCollections((prev) =>
        prev.map((item) =>
          item.id === col.id ? { ...item, isActive: nextVal } : item
        )
      );
      setAlert({
        type: "success",
        text: nextVal
          ? `"${col.name}" published as Active.`
          : `"${col.name}" moved to Draft.`,
      });
    } catch (err: any) {
      setAlert({
        type: "danger",
        text: err?.message || "Failed to update collection status.",
      });
    } finally {
      setTogglingActiveId(null);
    }
  };

  const handleUpdateSortOrder = async (col: CollectionItem, newSortOrder: number) => {
    setUpdatingOrderId(col.id);
    try {
      await collectionsService.updateCollection(col.id, {
        sortOrder: newSortOrder,
      });
      setCollections((prev) =>
        [...prev]
          .map((item) =>
            item.id === col.id ? { ...item, sortOrder: newSortOrder } : item
          )
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      );
      setAlert({
        type: "success",
        text: `Updated display order for "${col.name}" to ${newSortOrder}.`,
      });
    } catch (err: any) {
      setAlert({
        type: "danger",
        text: err?.message || "Failed to update display order.",
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeletePrompt = (col: CollectionItem) => {
    setCollectionToDelete(col);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!collectionToDelete) return;
    setDeleteLoading(true);
    try {
      await collectionsService.deleteCollection(collectionToDelete.id);
      setAlert({
        type: "success",
        text: `Collection "${collectionToDelete.name}" deleted.`,
      });
      setDeleteModalOpen(false);
      setCollectionToDelete(null);
      fetchCollections();
    } catch (err: any) {
      setAlert({
        type: "danger",
        text: err?.message || "Failed to delete collection.",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchTerm || statusFilter || homeFilter || templateFilter
  );

  const handleResetFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setStatusFilter("");
    setHomeFilter("");
    setTemplateFilter("");
    setPage(1);
  };

  return (
    <div className="container-fluid p-4">
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
        <div>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-1 text-muted small">
              <li className="breadcrumb-item">
                <Link href="/catalog/products" className="text-decoration-none text-muted">
                  Catalog
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Collections
              </li>
            </ol>
          </nav>
          <div className="d-flex align-items-center gap-2.5 flex-wrap">
            <h1 className="h4 fw-bold text-dark mb-0">Curated Collections</h1>
            <span
              className={`${styles.badgePill} ${styles.templatePill} ${styles.tabular}`}
            >
              {total} {total === 1 ? "collection" : "collections"}
            </span>
          </div>
          <p className="text-muted small mb-0 mt-1">
            Organize campaign landing pages with hybrid product rules, schedules, and storefront placement.
          </p>
        </div>

        <Link
          href="/catalog/collections/new"
          className="btn btn-primary d-inline-flex align-items-center gap-2 rounded-3 px-3 py-2 fw-medium"
        >
          <i className="bi bi-plus-lg" />
          <span>New collection</span>
        </Link>
      </div>

      {/* Alert Banner */}
      {alert && (
        <div
          className={`alert alert-${alert.type} alert-dismissible fade show rounded-3 py-2.5 px-3 mb-3 d-flex align-items-center gap-2`}
          role="alert"
        >
          <i
            className={`bi ${
              alert.type === "success"
                ? "bi-check-circle-fill text-success"
                : "bi-exclamation-triangle-fill text-danger"
            }`}
          />
          <div className="small flex-grow-1">{alert.text}</div>
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert(null)}
            aria-label="Close"
          />
        </div>
      )}

      {/* Unified Toolbar + Table Surface */}
      <div className={styles.surface}>
        <div className={styles.toolbar}>
          <div className="row g-2 align-items-center">
            <div className="col-12 col-lg-4">
              <div className={styles.searchInputWrap}>
                <i className={`bi bi-search ${styles.searchIcon}`} aria-hidden="true" />
                <input
                  type="text"
                  className={`form-control ${styles.searchInput}`}
                  placeholder="Search collection name or slug..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search collections"
                />
                {searchTerm && (
                  <button
                    className={styles.searchClear}
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear search"
                  >
                    <i className="bi bi-x-lg" style={{ fontSize: "0.75rem" }} />
                  </button>
                )}
              </div>
            </div>

            <div className="col-6 col-sm-4 col-lg-2">
              <select
                className={`form-select ${styles.filterSelect}`}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                <option value="true">Active only</option>
                <option value="false">Draft only</option>
              </select>
            </div>

            <div className="col-6 col-sm-4 col-lg-3">
              <select
                className={`form-select ${styles.filterSelect}`}
                value={homeFilter}
                onChange={(e) => {
                  setHomeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by home page visibility"
              >
                <option value="">All placements</option>
                <option value="true">Shown on Home Page</option>
                <option value="false">Hidden from Home Page</option>
              </select>
            </div>

            <div className="col-12 col-sm-4 col-lg-3 d-flex align-items-center gap-2">
              <select
                className={`form-select ${styles.filterSelect}`}
                value={templateFilter}
                onChange={(e) => {
                  setTemplateFilter(e.target.value as "" | CollectionDesignTemplate);
                  setPage(1);
                }}
                aria-label="Filter by design template"
              >
                <option value="">All templates</option>
                <option value="default">Default</option>
                <option value="collection-1">Spotlight 4-Card Slider</option>
                <option value="collection-2">Tabbed 5-Card Slider</option>
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn btn-sm btn-outline-secondary rounded-3 text-nowrap"
                  style={{ height: 36 }}
                  title="Reset all filters"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <CollectionsTable
          collections={collections}
          loading={loading}
          onDelete={handleDeletePrompt}
          onToggleHomePage={handleToggleHomePage}
          togglingHomeId={togglingHomeId}
          onToggleActive={handleToggleActive}
          togglingActiveId={togglingActiveId}
          onUpdateSortOrder={handleUpdateSortOrder}
          updatingOrderId={updatingOrderId}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className={`${styles.footer} d-flex align-items-center justify-content-between`}>
            <div className={`text-muted small ${styles.tabular}`}>
              Page {page} of {totalPages}
            </div>
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      <CollectionDeleteModal
        isOpen={deleteModalOpen}
        collection={collectionToDelete}
        loading={deleteLoading}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
