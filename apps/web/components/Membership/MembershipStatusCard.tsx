import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  isExpiringSoon,
  type MembershipStatus,
} from '../../lib/membership-client';

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function MembershipStatusCard({ membership }: { membership: MembershipStatus }) {
  if (!membership.isActive || !membership.subscription) {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#0F172A]">Free Explorer Account</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                No active plan
              </span>
            </div>
            <p className="mt-1 max-w-prose text-sm text-slate-600">
              Choose a membership plan below to unlock phone numbers and direct messaging with
              verified professionals.
            </p>
          </div>
        </div>
        <Link
          href="/hire"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <span>Browse pros</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const soon = isExpiringSoon(membership);
  return (
    <div
      className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] sm:flex-row sm:items-center sm:p-6 ${
        soon
          ? 'border-orange-200 bg-gradient-to-r from-orange-50 via-amber-50/60 to-white'
          : 'border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-white'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            soon ? 'bg-orange-100 text-[#EA580C]' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {soon ? (
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              Active Membership
              {membership.subscription.plan?.name ? ` — ${membership.subscription.plan.name}` : ''}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                soon
                  ? 'bg-orange-100 text-[#C2410C]'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {membership.daysRemaining} {membership.daysRemaining === 1 ? 'day' : 'days'} left
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-700">
            Valid until <strong className="text-[#0F172A]">{dateFmt(membership.subscription.expiresAt)}</strong>.
            {soon && ' Renew below to keep uninterrupted access to phone numbers and messages.'}
          </p>
        </div>
      </div>

      <Link
        href="/hire"
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
      >
        <span>Find Experts</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
