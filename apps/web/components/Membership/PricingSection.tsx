'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, CreditCard, Loader2, Lock, Sparkles, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import {
  durationLabel,
  formatBdt,
  membershipClient,
  perMonthPrice,
  planFeatureList,
  type MembershipPlan,
} from '../../lib/membership-client';
import { loginUrlFor } from '../../lib/useRequireAuth';
import { useSafeReducedMotion } from '../../lib/useSafeReducedMotion';
import { EmptyState, ErrorState } from '../Marketplace/States';

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PricingSection({
  plans,
  isMember,
  error,
  onRetry,
}: {
  plans: MembershipPlan[];
  isMember: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const prefersReducedMotion = useSafeReducedMotion();
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const { bestValueId, highestMonthlyRate } = useMemo(() => {
    if (plans.length === 0) {
      return { bestValueId: undefined, highestMonthlyRate: 0 };
    }
    const sortedByMonthly = [...plans].sort((a, b) => perMonthPrice(a) - perMonthPrice(b));
    return {
      bestValueId: sortedByMonthly[0]?.id,
      highestMonthlyRate: perMonthPrice(sortedByMonthly[sortedByMonthly.length - 1]!),
    };
  }, [plans]);

  const hasMultiplePlans = plans.length > 1;

  const buy = async (plan: MembershipPlan) => {
    if (!isAuthenticated) {
      router.push(loginUrlFor('/membership'));
      return;
    }
    setBusyPlan(plan.id);
    setCheckoutError(null);
    try {
      const res = await membershipClient.checkout(plan.id);
      window.location.assign(res.paymentUrl);
    } catch (err: any) {
      setCheckoutError(err?.message || 'Could not start the payment.');
      setBusyPlan(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  if (plans.length === 0) {
    return (
      <EmptyState
        title="Plans are not available yet"
        body="Membership plans will appear here soon. You can still browse professionals for free."
        action={{ label: 'Browse professionals', href: '/hire' }}
      />
    );
  }

  const gridColsClass =
    plans.length === 1
      ? 'max-w-md mx-auto grid-cols-1'
      : plans.length === 2
        ? 'max-w-4xl mx-auto grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div>
      {checkoutError && (
        <div className="mb-6">
          <ErrorState message={checkoutError} />
        </div>
      )}

      <div className={`grid gap-6 lg:gap-7 items-stretch ${gridColsClass}`}>
        {plans.map((plan, idx) => {
          const features = planFeatureList(plan);
          const isFeatured = hasMultiplePlans && plan.id === bestValueId;
          const monthlyRate = perMonthPrice(plan);
          const savePct =
            hasMultiplePlans && highestMonthlyRate > monthlyRate
              ? Math.round(((highestMonthlyRate - monthlyRate) / highestMonthlyRate) * 100)
              : 0;
          const isBusy = busyPlan === plan.id;

          return (
            <motion.article
              key={plan.id}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 20, scale: 0.985 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.5,
                delay: prefersReducedMotion ? 0 : idx * 0.08,
                ease: EDITORIAL_EASE,
              }}
              className={`group relative overflow-hidden flex flex-col justify-between rounded-[24px] p-6 sm:p-7 transition-all duration-300 ${
                isFeatured
                  ? 'bg-slate-900 text-white border-2 border-[#1D4ED8] shadow-[0_24px_56px_-18px_rgba(29,78,216,0.38)] hover:-translate-y-1.5'
                  : 'bg-white text-[#0F172A] border border-slate-200/90 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.1),0_2px_8px_-2px_rgba(15,23,42,0.04)] hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_22px_44px_-16px_rgba(15,23,42,0.16)]'
              }`}
            >
              {/* Clipped subtle ambient glow inside featured card */}
              {isFeatured && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#1D4ED8]/35 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-[#F97316]/20 blur-3xl"
                  />
                </>
              )}

              <div className="relative z-10">
                {/* Dedicated Top Badge Row (keeps all 3 card titles & prices aligned) */}
                <div className="mb-4 flex min-h-7 flex-wrap items-center gap-2">
                  {isFeatured ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316] px-3 py-1 text-[11px] font-bold text-white shadow-xs">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Best Value
                      </span>
                      {savePct > 0 && (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/35">
                          Save {savePct}%
                        </span>
                      )}
                    </>
                  ) : savePct > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Save {savePct}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      Starter
                    </span>
                  )}
                </div>

                {/* Plan Title & Duration */}
                <h3
                  className={`text-xl font-extrabold tracking-tight leading-snug ${
                    isFeatured ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  {plan.name}
                </h3>
                <p
                  className={`mt-1 text-xs font-medium ${
                    isFeatured ? 'text-blue-200/85' : 'text-slate-500'
                  }`}
                >
                  {durationLabel(plan.durationDays)} full access
                </p>

                {/* Price Block */}
                <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span
                    className={`text-4xl font-black tracking-tight tabular-nums ${
                      isFeatured ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {formatBdt(plan.price)}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isFeatured ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    / {durationLabel(plan.durationDays).toLowerCase()}
                  </span>
                </div>

                {/* Monthly breakdown */}
                {hasMultiplePlans && (
                  <p
                    className={`mt-1.5 text-xs font-medium tabular-nums ${
                      isFeatured ? 'text-blue-200' : 'text-slate-500'
                    }`}
                  >
                    ≈ {formatBdt(monthlyRate)} per month
                  </p>
                )}

                {/* Divider */}
                <div
                  className={`my-6 h-px ${
                    isFeatured ? 'bg-white/15' : 'bg-slate-200/80'
                  }`}
                />

                {/* Features List */}
                <p
                  className={`mb-3.5 text-xs font-semibold ${
                    isFeatured ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  What&apos;s included:
                </p>
                <ul className="space-y-3">
                  {(features.length > 0
                    ? features
                    : [
                        'Unlock verified phone numbers',
                        'Direct in-app messaging with pros',
                        'Zero commission on bookings',
                      ]
                  ).map((feature) => (
                    <li
                      key={feature}
                      className={`flex items-start gap-2.5 text-sm leading-snug ${
                        isFeatured ? 'text-slate-100' : 'text-slate-700'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          isFeatured
                            ? 'bg-blue-500/25 text-sky-300 ring-1 ring-sky-400/35'
                            : 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80'
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA Button */}
              <div className="relative z-10 mt-8">
                <button
                  type="button"
                  onClick={() => buy(plan)}
                  disabled={busyPlan !== null}
                  className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isFeatured
                      ? 'bg-[#F97316] text-white shadow-[0_10px_24px_-6px_rgba(249,115,22,0.55)] hover:bg-[#EA580C] active:scale-[0.99] focus-visible:ring-[#F97316] focus-visible:ring-offset-slate-900'
                      : 'bg-[#0F172A] text-white shadow-sm hover:bg-[#1D4ED8] active:scale-[0.99] focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-white'
                  }`}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Starting payment…</span>
                    </>
                  ) : (
                    <>
                      <span>{isMember ? 'Renew Plan' : 'Get Started'}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Renewal Notice & Payment Trust Footer */}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-5 py-3.5 text-xs text-slate-600 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
            Secured by PayStation
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <Zap className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            Instant activation
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <CreditCard className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            bKash, Nagad &amp; Cards supported
          </span>
        </div>
        {isMember && (
          <p className="text-center font-medium text-[#1D4ED8] sm:text-right">
            Renewing extends your current term — you never lose remaining days.
          </p>
        )}
      </div>
    </div>
  );
}
