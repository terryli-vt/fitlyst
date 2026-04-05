"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function AdjustmentTips({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-sm font-bold text-blue-900 dark:text-blue-300">Adjustment Tips</span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-blue-500 dark:text-blue-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-blue-500 dark:text-blue-400 shrink-0" />
        )}
      </button>

      {open && (
        <ul className="px-5 pb-5 space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong>Recalculate every 2–3 weeks</strong> to adjust your plan based on progress</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong>Bulking:</strong> Aim to gain <strong>0.25–0.5 kg/week</strong> (0.55–1.1 lb/week)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong>Cutting:</strong> Aim to lose <strong>0.3–0.7 kg/week</strong> (0.66–1.54 lb/week)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong>Slightly higher carbs on training days</strong> to support performance and recovery</span>
          </li>
        </ul>
      )}
    </div>
  );
}
