"use client";

import type { ReactNode } from "react";

export function MobileMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details
      className="relative lg:hidden"
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
          event.currentTarget.open = false;
        }
      }}
    >
      <summary className="btn-secondary cursor-pointer list-none px-3 py-2 text-xs">
        {label}
      </summary>
      <div className="absolute left-0 top-11 z-30 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-xl">
        {children}
      </div>
    </details>
  );
}
