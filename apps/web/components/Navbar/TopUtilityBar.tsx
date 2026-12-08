"use client";

import React from "react";
import { MapPin, PhoneCall } from "lucide-react";

interface TopUtilityBarProps {
  wishlistCount?: number;
  onOpenWishlist?: () => void;
}

export function TopUtilityBar(_props: TopUtilityBarProps) {
  return (
    <div className="bg-[#0A192F] text-slate-300 text-xs py-2 border-b border-slate-800 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Delivery Location */}
        <div className="flex items-center space-x-1.5 hover:text-white transition-colors">
          <MapPin className="w-3.5 h-3.5 text-[#F97316] shrink-0" aria-hidden="true" />
          <span>
            Deliver to: <strong className="text-white font-medium">Dhaka, Bangladesh</strong>
          </span>
        </div>

        {/* Right: Helpline & Support Hours */}
        <div className="flex items-center space-x-1.5 hover:text-white transition-colors">
          <PhoneCall className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span>
            Helpline: <strong className="text-white font-medium">09678-123456</strong>{" "}
            <span className="hidden sm:inline text-slate-400">(10 AM - 8 PM)</span>
          </span>
        </div>
      </div>
    </div>
  );
}
