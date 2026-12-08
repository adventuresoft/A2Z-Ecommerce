import React from 'react';
import {
  formatBdt,
  type MembershipHistory,
  type MembershipPaymentStatus,
} from '../../lib/membership-client';
import { EmptyState } from '../Marketplace/States';

const STATUS_STYLE: Record<
  MembershipPaymentStatus,
  { label: string; cls: string; dot: string }
> = {
  PAID: {
    label: 'Paid',
    cls: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
    dot: 'bg-emerald-500',
  },
  PENDING: {
    label: 'Pending',
    cls: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    dot: 'bg-amber-500',
  },
  FAILED: {
    label: 'Failed',
    cls: 'bg-red-50 text-red-800 ring-red-600/25',
    dot: 'bg-red-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    cls: 'bg-slate-100 text-slate-700 ring-slate-500/25',
    dot: 'bg-slate-400',
  },
  REFUNDED: {
    label: 'Refunded',
    cls: 'bg-slate-100 text-slate-700 ring-slate-500/25',
    dot: 'bg-slate-400',
  },
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function PaymentHistory({ history }: { history: MembershipHistory }) {
  const payments = [...history.payments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  if (payments.length === 0) {
    return (
      <EmptyState
        title="No payments yet"
        body="Your payments will show here after you buy a plan."
        action={{ label: 'Choose a plan', href: '#plans' }}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <caption className="sr-only">Payment history, newest first</caption>
        <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
          <tr>
            <th scope="col" className="px-5 py-3.5">Date</th>
            <th scope="col" className="px-5 py-3.5">Plan</th>
            <th scope="col" className="px-5 py-3.5">Gateway</th>
            <th scope="col" className="px-5 py-3.5 text-right">Amount</th>
            <th scope="col" className="px-5 py-3.5 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {payments.map((p) => {
            const s = STATUS_STYLE[p.status] ?? STATUS_STYLE.PENDING;
            return (
              <tr key={p.id} className="transition-colors hover:bg-slate-50/70">
                <td className="px-5 py-4 text-slate-600">{fmt(p.paidAt ?? p.createdAt)}</td>
                <td className="px-5 py-4 font-semibold text-[#0F172A]">
                  {p.plan?.name ?? 'Membership'}
                </td>
                <td className="px-5 py-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                    PayStation
                  </span>
                </td>
                <td className="px-5 py-4 text-right font-bold tabular-nums text-[#0F172A]">
                  {formatBdt(p.amount)}
                </td>
                <td className="px-5 py-4 text-right">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${s.cls}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
                    {s.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
