"use client";

import React, { useEffect, useState } from "react";

interface HomeCollectionCountdownProps {
  startDate?: string | null;
  endDate?: string | null;
}

type CountdownPhase = "upcoming" | "live" | "urgent" | "ended";

interface CountdownSnapshot {
  phase: CountdownPhase;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeSnapshot(
  startDate?: string | null,
  endDate?: string | null
): CountdownSnapshot | null {
  const now = Date.now();
  const startMs = startDate ? new Date(startDate).getTime() : null;
  const endMs = endDate ? new Date(endDate).getTime() : null;

  const hasValidStart = startMs !== null && !Number.isNaN(startMs);
  const hasValidEnd = endMs !== null && !Number.isNaN(endMs);

  if (!hasValidStart && !hasValidEnd) {
    return null;
  }

  let targetMs: number;
  let phase: CountdownPhase;

  if (hasValidStart && startMs > now) {
    targetMs = startMs;
    phase = "upcoming";
  } else if (hasValidEnd) {
    if (endMs <= now) {
      return { phase: "ended", days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    targetMs = endMs;
    const diffHours = (endMs - now) / (1000 * 60 * 60);
    phase = diffHours < 24 ? "urgent" : "live";
  } else {
    // Only startDate existed and it is already in the past -> no active countdown needed
    return null;
  }

  const diff = Math.max(0, targetMs - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { phase, days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function TimeSegment({
  value,
  unit,
  tileClass,
  unitClass,
}: {
  value: number;
  unit: string;
  tileClass: string;
  unitClass: string;
}) {
  return (
    <div className={`inline-flex items-baseline gap-0.5 px-2 py-1 rounded-lg ${tileClass}`}>
      <span className="font-mono text-xs sm:text-[13px] font-bold leading-none tabular-nums">
        {pad2(value)}
      </span>
      <span className={`text-[10px] font-semibold leading-none ${unitClass}`}>
        {unit}
      </span>
    </div>
  );
}

export function HomeCollectionCountdown({
  startDate,
  endDate,
}: HomeCollectionCountdownProps) {
  const [mounted, setMounted] = useState(false);
  const [snapshot, setSnapshot] = useState<CountdownSnapshot | null>(null);

  useEffect(() => {
    setMounted(true);
    const update = () => setSnapshot(computeSnapshot(startDate, endDate));
    update();

    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startDate, endDate]);

  if (!startDate && !endDate) {
    return null;
  }

  // Reserve compact space before client hydration to avoid layout shift
  if (!mounted) {
    return <div className="h-[34px] w-44 rounded-xl bg-slate-100/70 animate-pulse" aria-hidden="true" />;
  }

  if (!snapshot || snapshot.phase === "ended") {
    return null;
  }

  const isUpcoming = snapshot.phase === "upcoming";
  const isUrgent = snapshot.phase === "urgent";

  const containerClass = isUrgent
    ? "bg-rose-50/80 border-rose-200/90 text-rose-900"
    : isUpcoming
      ? "bg-blue-50/70 border-blue-200/80 text-blue-900"
      : "bg-white border-slate-200/90 text-slate-800 shadow-xs";

  const dotClass = isUrgent
    ? "bg-rose-500 animate-pulse motion-reduce:animate-none"
    : isUpcoming
      ? "bg-blue-500"
      : "bg-emerald-500";

  const tileClass = isUrgent
    ? "bg-rose-600 text-white"
    : isUpcoming
      ? "bg-blue-600 text-white"
      : "bg-slate-900 text-white";

  const unitClass = isUrgent
    ? "text-rose-100"
    : isUpcoming
      ? "text-blue-100"
      : "text-slate-300";

  const separatorClass = isUrgent
    ? "text-rose-400"
    : isUpcoming
      ? "text-blue-400"
      : "text-slate-400";

  const label = isUpcoming ? "Starts in" : "Ends in";
  const accessibleSummary = `${label} ${snapshot.days > 0 ? `${snapshot.days} days, ` : ""
    }${snapshot.hours} hours, ${snapshot.minutes} minutes, ${snapshot.seconds} seconds`;

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={accessibleSummary}
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border ${containerClass}`}
    >
      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap pl-0.5">
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
        <span>{label}</span>
      </span>

      <div className="inline-flex items-center gap-1">
        {snapshot.days > 0 && (
          <>
            <TimeSegment
              value={snapshot.days}
              unit="d"
              tileClass={tileClass}
              unitClass={unitClass}
            />
            <span className={`font-bold text-xs ${separatorClass}`} aria-hidden="true">
              :
            </span>
          </>
        )}
        <TimeSegment
          value={snapshot.hours}
          unit="h"
          tileClass={tileClass}
          unitClass={unitClass}
        />
        <span className={`font-bold text-xs ${separatorClass}`} aria-hidden="true">
          :
        </span>
        <TimeSegment
          value={snapshot.minutes}
          unit="m"
          tileClass={tileClass}
          unitClass={unitClass}
        />
        <span className={`font-bold text-xs ${separatorClass}`} aria-hidden="true">
          :
        </span>
        <TimeSegment
          value={snapshot.seconds}
          unit="s"
          tileClass={tileClass}
          unitClass={unitClass}
        />
      </div>
    </div>
  );
}
