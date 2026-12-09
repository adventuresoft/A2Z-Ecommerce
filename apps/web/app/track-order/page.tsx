"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Truck,
  Package,
  CheckCircle2,
  MapPin,
  Clock,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { StorefrontShell } from "../../components/Shell/StorefrontShell";
import {
  InfoPageHero,
  SupportContactStrip,
} from "../../components/Support/InfoPageHero";
import { apiClient } from "../../lib/api-client";

interface TrackingEvent {
  status?: string;
  location?: string | null;
  note?: string | null;
  timestamp?: string;
  createdAt?: string;
}

interface PublicTrackingData {
  trackingNumber: string;
  orderNumber?: string;
  status: string;
  carrierName?: string | null;
  courierName?: string | null;
  estimatedDelivery?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  events?: TrackingEvent[];
  history?: TrackingEvent[];
}

const PROGRESS_STEPS = ["PENDING", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"];

function getStepIndex(status?: string) {
  const normalized = (status || "").toUpperCase();
  if (normalized === "DELIVERED") return 4;
  if (normalized === "OUT_FOR_DELIVERY") return 3;
  if (normalized === "IN_TRANSIT" || normalized === "SHIPPED") return 2;
  if (normalized === "PICKED_UP" || normalized === "PROCESSING") return 1;
  return 0;
}

export default function TrackOrderPage() {
  const [trackingInput, setTrackingInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackingData | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackingInput.trim();
    if (!cleaned) {
      setError("Enter your courier tracking or consignment number.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await apiClient.get<PublicTrackingData>(
        `/shipments/track/${encodeURIComponent(cleaned)}`,
        { skipAuth: true },
      );
      setResult(data);
    } catch (err: any) {
      setError(
        err?.message ||
          "No shipment found for that tracking number. Double-check the code from your SMS or view your account orders.",
      );
    } finally {
      setLoading(false);
    }
  };

  const timeline = result?.events ?? result?.history ?? [];
  const activeStep = getStepIndex(result?.status);

  return (
    <StorefrontShell>
      <main>
        <InfoPageHero
          title="Track Your Order"
          description="Enter your courier tracking or consignment number to check live parcel milestones across Bangladesh."
          breadcrumbs={[{ label: "Track Your Order" }]}
        >
          <form
            onSubmit={handleTrack}
            className="flex flex-col sm:flex-row gap-3 max-w-2xl"
          >
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="tracking-number-input" className="sr-only">
                Tracking or consignment number
              </label>
              <input
                id="tracking-number-input"
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="e.g. AZ-TRK-2026001 or courier consignment ID"
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-12 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
            >
              {loading ? "Checking..." : "Track Shipment"}
            </button>
          </form>
        </InfoPageHero>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {error ? (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 border border-rose-200 p-5 flex items-start gap-3 max-w-2xl"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-rose-900">Shipment not found</p>
                <p className="mt-1 text-sm text-rose-700">{error}</p>
              </div>
            </div>
          ) : null}

          {result ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-xs font-medium text-slate-500">Tracking Number</p>
                  <h2 className="text-xl font-black text-[#0F172A] tabular-nums mt-0.5">
                    {result.trackingNumber}
                  </h2>
                  {result.orderNumber ? (
                    <p className="text-xs text-slate-600 mt-1">
                      Order: <span className="font-semibold tabular-nums">{result.orderNumber}</span>
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold">
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    {result.status.replace(/_/g, " ")}
                  </span>
                  {result.carrierName || result.courierName ? (
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
                      {result.carrierName || result.courierName}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Milestone Stepper */}
              <ol className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = idx <= activeStep;
                  return (
                    <li
                      key={step}
                      className={`rounded-xl p-3.5 border ${
                        completed
                          ? "bg-[#EFF6FF]/60 border-[#1D4ED8]/30 text-[#0F172A]"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 mb-2 ${
                          completed ? "text-[#1D4ED8]" : "text-slate-300"
                        }`}
                        aria-hidden="true"
                      />
                      <p className="text-xs font-bold capitalize">
                        {step.toLowerCase().replace(/_/g, " ")}
                      </p>
                    </li>
                  );
                })}
              </ol>

              {timeline.length > 0 ? (
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] mb-4">
                    Shipment updates
                  </h3>
                  <ul className="space-y-4 border-l-2 border-slate-200 pl-5">
                    {timeline.map((ev, i) => (
                      <li key={i} className="relative">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] absolute -left-[27px] top-1.5"
                        />
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {ev.status || "Status update"}
                        </p>
                        {ev.note ? (
                          <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>
                        ) : null}
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          {ev.location ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" aria-hidden="true" />
                              {ev.location}
                            </span>
                          ) : null}
                          {ev.timestamp || ev.createdAt ? (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {new Date(ev.timestamp || ev.createdAt || "").toLocaleString()}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-4">
                  <Package className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  Signed in? Track all orders in one place
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  View live order status, courier consignment numbers, and downloadable invoices directly inside your account dashboard.
                </p>
                <Link
                  href="/account/orders"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  <span>Go to My Orders</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
                <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center mb-4">
                  <Truck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  Where to find your tracking number
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  We send your tracking ID via SMS and email as soon as your parcel is handed over to our courier partner—typically within 24 hours of order confirmation.
                </p>
              </div>
            </div>
          )}
        </section>

        <SupportContactStrip />
      </main>
    </StorefrontShell>
  );
}
