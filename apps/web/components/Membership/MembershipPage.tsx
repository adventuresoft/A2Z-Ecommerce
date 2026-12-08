'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, PhoneCall, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  membershipClient,
  type MembershipHistory,
  type MembershipPlan,
} from '../../lib/membership-client';
import { useMembership } from '../../lib/useMembership';
import { PricingSection } from './PricingSection';
import { MembershipStatusCard } from './MembershipStatusCard';
import { PaymentHistory } from './PaymentHistory';
import { ErrorState, PageSkeleton } from '../Marketplace/States';

const MEMBERSHIP_HIGHLIGHTS = [
  {
    icon: PhoneCall,
    title: 'Direct Phone Reveal',
    desc: 'View verified contact numbers instantly',
  },
  {
    icon: MessageSquare,
    title: 'Unlimited In-App Chat',
    desc: 'Message local experts with zero friction',
  },
  {
    icon: ShieldCheck,
    title: '0% Platform Commission',
    desc: '100% NID-verified pros, pay directly',
  },
];

export function MembershipPage() {
  const { isAuthenticated } = useAuth();
  const {
    membership,
    isMember,
    isLoading: membershipLoading,
    error: membershipError,
    refresh,
  } = useMembership();

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [history, setHistory] = useState<MembershipHistory | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      const data = await membershipClient.getPlans();
      setPlans([...data].filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
    } catch (err: any) {
      setPlansError(err?.message || 'Could not load plans.');
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (!isAuthenticated) {
      setHistory(null);
      return;
    }
    membershipClient
      .getHistory()
      .then((h) => {
        setHistory(h);
        setHistoryError(null);
      })
      .catch((err: any) => setHistoryError(err?.message || 'Could not load your payments.'));
  }, [isAuthenticated]);

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8FAFC] to-[#F8FAFC]">
      {/* Subtle studio grid & ambient depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-tech-grid-light opacity-75 [mask-image:linear-gradient(to_bottom,black_30%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-96 rounded-full bg-[#1D4ED8]/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-1/4 h-64 w-80 rounded-full bg-[#F97316]/[0.06] blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Editorial Hero Header */}
        <header className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
            A2Z Pro Access Membership
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Connect directly with verified local professionals
          </h1>
          <p className="mt-3.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Browsing the directory is always free. Upgrade to unlock direct phone numbers,
            instant messaging, and priority hiring across Bangladesh.
          </p>
        </header>

        {/* Value Proposition Strip */}
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {MEMBERSHIP_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3.5 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)] backdrop-blur-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active / Current Membership Status Banner */}
        {isAuthenticated && (
          <section aria-label="Your membership" className="mx-auto mt-8 max-w-4xl">
            {membershipLoading ? (
              <PageSkeleton rows={1} />
            ) : membershipError ? (
              <ErrorState message={membershipError} onRetry={refresh} />
            ) : (
              membership && <MembershipStatusCard membership={membership} />
            )}
          </section>
        )}

        {/* Choose a Plan — Modern Card Grid */}
        <section id="plans" aria-labelledby="plans-h" className="mt-12 scroll-mt-6 sm:mt-14">
          <div className="mb-8 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2
                id="plans-h"
                className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl"
              >
                {isMember ? 'Renew or extend your plan' : 'Choose a plan'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Simple one-time payment — no hidden auto-renewals or platform commissions.
              </p>
            </div>
            {plans.length > 1 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#EA580C] ring-1 ring-inset ring-orange-200">
                Longer plans save more per month
              </span>
            )}
          </div>

          {plansLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[380px] animate-pulse rounded-[24px] border border-slate-200 bg-white p-7"
                >
                  <div className="h-5 w-28 rounded bg-slate-200" />
                  <div className="mt-6 h-10 w-36 rounded bg-slate-200" />
                  <div className="mt-8 space-y-3">
                    <div className="h-4 w-full rounded bg-slate-100" />
                    <div className="h-4 w-5/6 rounded bg-slate-100" />
                    <div className="h-4 w-4/6 rounded bg-slate-100" />
                  </div>
                  <div className="mt-10 h-12 w-full rounded-xl bg-slate-200" />
                </div>
              ))}
            </div>
          ) : (
            <PricingSection
              plans={plans}
              isMember={isMember}
              error={plansError}
              onRetry={loadPlans}
            />
          )}
        </section>

        {/* Payment History */}
        {isAuthenticated && (
          <section aria-labelledby="history-h" className="mt-14 sm:mt-16">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="history-h" className="text-xl font-bold tracking-tight text-[#0F172A]">
                  Payment history
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Receipts and transaction status for your membership purchases.
                </p>
              </div>
            </div>
            {historyError ? (
              <ErrorState message={historyError} />
            ) : history ? (
              <PaymentHistory history={history} />
            ) : (
              <PageSkeleton rows={2} />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
