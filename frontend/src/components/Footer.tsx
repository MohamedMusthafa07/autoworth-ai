import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#1d222b] bg-[#0a0c0f] mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="w-7 h-7" />
              <span className="font-bold text-[#f3f4f6]">
                AutoWorth <span className="text-[#d4a853]">AI</span>
              </span>
            </div>
            <p className="text-sm text-[#8a93a2] leading-relaxed max-w-sm">
              Transparent used-car valuation intelligence for India, built for{" "}
              <span className="text-[#d1d5db]">SAM AI Technologies — Internship Task 1</span>.
              Powered by genuine CarDekho datasets and openly licensed Wikimedia Commons photography.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ca3af]">
              Explore
            </h3>
            <div className="grid grid-cols-2 gap-2 text-sm text-[#8a93a2]">
              <Link href="/predict" className="hover:text-[#f3f4f6] transition-colors">Price Estimator</Link>
              <Link href="/vehicles" className="hover:text-[#f3f4f6] transition-colors">Vehicle Catalog</Link>
              <Link href="/compare" className="hover:text-[#f3f4f6] transition-colors">Compare Cars</Link>
              <Link href="/models" className="hover:text-[#f3f4f6] transition-colors">Model Benchmark</Link>
              <Link href="/analytics" className="hover:text-[#f3f4f6] transition-colors">EDA Analytics</Link>
              <Link href="/history" className="hover:text-[#f3f4f6] transition-colors">Saved & History</Link>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ca3af]">
              Data & Honesty Notice
            </h3>
            <p className="text-xs text-[#707988] leading-relaxed">
              Valuations reflect historical Indian market listings (15,240 cleaned core records + 2,056 v4 records with ownership & city). They do not replace physical inspection, service verification, or local RTO tax calculations. API Budget: ₹0.
            </p>
            <Link href="/about" className="inline-block text-xs text-[#d4a853] hover:underline">
              View methodology, licences & requirements →
            </Link>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-[#181c23] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#646d7a]">
          <span>© 2026 AutoWorth AI · Built with Next.js, FastAPI & scikit-learn</span>
          <span>No paid APIs · No synthetic images · Reproducible ML pipeline</span>
        </div>
      </div>
    </footer>
  );
}
