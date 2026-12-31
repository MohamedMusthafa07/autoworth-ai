"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Calculator } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { href: "/predict", label: "Predict" },
  { href: "/vehicles", label: "Vehicles" },
  { href: "/compare", label: "Compare" },
  { href: "/models", label: "ML Models" },
  { href: "/analytics", label: "Analytics" },
  { href: "/history", label: "History" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#1d222b] bg-[#0c0e11]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a853] rounded-lg"
          onClick={() => setOpen(false)}
        >
          <BrandLogo className="w-8 h-8" />
          <div className="leading-tight">
            <span className="font-bold tracking-tight text-[15px] text-[#f3f4f6]">
              AutoWorth <span className="text-[#d4a853]">AI</span>
            </span>
            <span className="hidden sm:block text-[10px] text-[#707988] tracking-wide uppercase">
              India Valuation Intelligence
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "text-[#f3f4f6] bg-[#1a1f27]"
                    : "text-[#9ca3af] hover:text-[#f3f4f6] hover:bg-[#151920]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <Link href="/predict" className="btn-primary text-sm py-2 px-3.5" id="nav-cta-predict">
            <Calculator className="w-4 h-4" />
            Estimate Price
          </Link>
        </div>

        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg border border-[#262c37] text-[#d1d5db] hover:bg-[#171b22]"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          id="mobile-menu-toggle"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[#1d222b] bg-[#0f1217] px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  active ? "bg-[#1b2029] text-[#d4a853]" : "text-[#d1d5db] hover:bg-[#161a21]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/predict"
            onClick={() => setOpen(false)}
            className="btn-primary w-full mt-2"
          >
            <Calculator className="w-4 h-4" />
            Estimate Price
          </Link>
        </div>
      )}
    </header>
  );
}
