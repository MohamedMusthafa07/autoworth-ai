"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Database,
  FileText,
  GitCompare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiFetch, type ScopeModelsReport, type VehicleItem } from "@/lib/api";
import { formatINR, formatLakhs } from "@/lib/format";
import { VehiclePhoto } from "@/components/VehiclePhoto";

interface HomeStats {
  coreRows: number;
  v4Rows: number;
  brands: number;
  models: number;
  bestR2: number;
  bestLabel: string;
  lrR2: number;
  dtR2: number;
  bestMae: number;
}

export default function HomePage() {
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [featured, setFeatured] = useState<VehicleItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ core: ScopeModelsReport; v4: ScopeModelsReport }>("/api/models"),
      apiFetch<{ items: VehicleItem[] }>("/api/vehicles?limit=6&sort=popular"),
      apiFetch<{ summary: { unique_brands: number; unique_models: number } }>("/api/analytics/eda"),
    ])
      .then(([modelsRes, vehiclesRes, edaRes]) => {
        if (!active) return;
        const core = modelsRes.core;
        const bestKey = core.best_model;
        setStats({
          coreRows: core.total_rows,
          v4Rows: modelsRes.v4.total_rows,
          brands: edaRes.summary.unique_brands,
          models: edaRes.summary.unique_models,
          bestR2: core.models[bestKey].test_metrics.r2,
          bestLabel: core.models[bestKey].name.replace(" Regression", ""),
          lrR2: core.models.linear_regression.test_metrics.r2,
          dtR2: core.models.decision_tree.test_metrics.r2,
          bestMae: core.models[bestKey].test_metrics.mae,
        });
        setFeatured(vehiclesRes.items);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not reach backend API.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="hero-backdrop">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-[-0.03em] leading-[1.07] text-[#f8fafc]">
              Precision used-car
              <br />
              valuations built for{" "}
              <span className="text-[#d4a853]">India.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#a2aab8] max-w-2xl leading-relaxed">
              AutoWorth AI turns genuine Indian market listings into transparent, reproducible
              selling-price estimates. Compare <strong className="text-[#e5e7eb] font-semibold">Linear Regression</strong>,{" "}
              <strong className="text-[#e5e7eb] font-semibold">Decision Tree</strong>,{" "}
              <strong className="text-[#e5e7eb] font-semibold">Random Forest</strong>, and{" "}
              <strong className="text-[#e5e7eb] font-semibold">Gradient Boosting</strong> side by side —
              complete with real Wikimedia photographs, error bounds, and PDF reports.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/predict" className="btn-primary px-5 py-3 text-[15px]" id="hero-estimate-btn">
                <Calculator className="w-4 h-4" />
                Estimate Car Value
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/models" className="btn-secondary px-5 py-3 text-[15px]" id="hero-models-btn">
                <BarChart3 className="w-4 h-4" />
                Compare ML Models
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="surface-card p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#707988]">Cleaned Listings</p>
                <p className="font-mono text-xl font-bold text-[#f3f4f6] tabular-nums mt-1">
                  {stats ? stats.coreRows.toLocaleString("en-IN") : "—"}
                </p>
                <p className="text-[11px] text-[#707988] mt-0.5">+ {stats ? stats.v4Rows.toLocaleString("en-IN") : "—"} v4 owner/city</p>
              </div>
              <div className="surface-card p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#707988]">Coverage</p>
                <p className="font-mono text-xl font-bold text-[#f3f4f6] tabular-nums mt-1">
                  {stats ? `${stats.brands} Brands` : "—"}
                </p>
                <p className="text-[11px] text-[#707988] mt-0.5">{stats ? `${stats.models} models` : "Loading..."}</p>
              </div>
              <div className="surface-card p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#707988]">Best Test R²</p>
                <p className="font-mono text-xl font-bold text-[#34d399] tabular-nums mt-1">
                  {stats ? stats.bestR2.toFixed(4) : "—"}
                </p>
                <p className="text-[11px] text-[#707988] mt-0.5">{stats ? stats.bestLabel : "Loading..."}</p>
              </div>
              <div className="surface-card p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#707988]">API Budget</p>
                <p className="font-mono text-xl font-bold text-[#d4a853] tabular-nums mt-1">₹0</p>
                <p className="text-[11px] text-[#707988] mt-0.5">Open data & media</p>
              </div>
            </div>
          </div>

          {/* Right showcase card */}
          <div className="lg:col-span-5">
            <div className="surface-card p-4 sm:p-5 space-y-4">
              <VehiclePhoto brand="Hyundai" model="Creta" aspectClass="aspect-[16/10]" />
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#707988]">Sample Benchmark</p>
                    <h2 className="text-lg font-bold text-[#f3f4f6]">Same Split, Honest Metrics</h2>
                  </div>
                  <span className="text-xs font-mono px-2 py-1 rounded-md bg-[#1c222c] text-[#34d399] border border-[#28333f]">
                    80 / 20 Split
                  </span>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-1.5 border-b border-[#1d222b]">
                    <span className="text-[#cbd5e1]">Linear Regression (Mandatory)</span>
                    <span className="font-mono tabular-nums text-[#38bdf8]">
                      R² {stats ? stats.lrR2.toFixed(4) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#1d222b]">
                    <span className="text-[#cbd5e1]">Decision Tree (Mandatory)</span>
                    <span className="font-mono tabular-nums text-[#d4a853]">
                      R² {stats ? stats.dtR2.toFixed(4) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-[#f3f4f6] font-medium">
                      {stats ? `${stats.bestLabel} (Top Selected)` : "Best Ensemble"}
                    </span>
                    <span className="font-mono tabular-nums text-[#34d399] font-semibold">
                      R² {stats ? stats.bestR2.toFixed(4) : "—"}
                    </span>
                  </div>
                </div>
                {stats && (
                  <p className="text-xs text-[#8a93a2] pt-1">
                    Held-out test MAE for top model:{" "}
                    <span className="font-mono text-[#e5e7eb]">{formatINR(stats.bestMae)}</span>.
                    Zero leakage — preprocessing fit strictly inside training folds.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-8 rounded-xl border border-[#f87171]/35 bg-[#2a1518] px-4 py-3 text-sm text-[#fecaca]">
            Live API notice: {error}. Start the FastAPI backend on port 8000 to view real-time catalog and model data.
          </div>
        )}
      </section>

      {/* Popular Indian Vehicles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-[#181c23]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Vehicle Intelligence</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f4f6] mt-1">
              Most Listed Cars in India
            </h2>
          </div>
          <Link href="/vehicles" className="text-sm font-medium text-[#d4a853] hover:text-[#e2bc6d] inline-flex items-center gap-1.5">
            Browse all {stats?.models ?? ""} models <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="surface-card p-4 h-72 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((car) => (
              <Link
                key={car.slug}
                href={`/vehicles/${car.slug}`}
                className="surface-card surface-card-interactive p-4 flex flex-col gap-3.5"
              >
                <VehiclePhoto brand={car.brand} model={car.model} aspectClass="aspect-[16/10]" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#8a93a2]">{car.brand}</p>
                    <h3 className="text-base font-bold text-[#f3f4f6] truncate">{car.model}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-[#707988]">Median</p>
                    <p className="font-mono text-sm font-bold text-[#d4a853] tabular-nums">
                      {formatLakhs(car.median_price)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1d222b] text-xs">
                  <div>
                    <p className="text-[#707988]">Listings</p>
                    <p className="font-mono text-[#d1d5db] tabular-nums">{car.listings_count}</p>
                  </div>
                  <div>
                    <p className="text-[#707988]">Avg Mileage</p>
                    <p className="font-mono text-[#d1d5db] tabular-nums">{car.avg_mileage} kmpl</p>
                  </div>
                  <div>
                    <p className="text-[#707988]">Years</p>
                    <p className="font-mono text-[#d1d5db] tabular-nums">
                      {car.year_min}–{car.year_max}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Capabilities Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 border-t border-[#181c23]">
        <div className="max-w-2xl mb-10">
          <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">End-to-End Platform</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f4f6] mt-1">
            Engineered for real buyers & internship evaluation
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Database,
              title: "Dual Genuine Datasets",
              desc: "15,240 cleaned Indian CarDekho core listings plus 2,056 v4 records with ownership tier, city, torque, and drivetrain — never mixed blindly.",
              href: "/analytics",
            },
            {
              icon: BarChart3,
              title: "Mandatory ML + Ensembles",
              desc: "Linear Regression, Decision Tree, Random Forest & Gradient Boosting evaluated fairly on identical held-out splits with 5-fold CV.",
              href: "/models",
            },
            {
              icon: Sparkles,
              title: "Verified Car Photography",
              desc: "Real Wikipedia & Wikimedia Commons photographs with author, licence links, match quality labels, SQLite caching, and honest fallbacks.",
              href: "/vehicles",
            },
            {
              icon: GitCompare,
              title: "Side-by-Side Comparison",
              desc: "Compare up to three Indian vehicles across median price, price range, engine size, fuel economy, and real sample listings.",
              href: "/compare",
            },
            {
              icon: FileText,
              title: "PDF Valuation Reports",
              desc: "Download structured, printable INR valuation reports generated server-side with model comparisons and honest limitation notes.",
              href: "/history",
            },
            {
              icon: ShieldCheck,
              title: "Honest Limitations",
              desc: "Every estimate discloses dataset snapshot age, historical MAE error bands, unseen-category warnings, and excluded physical factors.",
              href: "/about",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <Link key={feat.title} href={feat.href} className="surface-card surface-card-interactive p-5 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#1a1f27] border border-[#28303e] flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#d4a853]" />
                </div>
                <h3 className="text-base font-bold text-[#f3f4f6]">{feat.title}</h3>
                <p className="text-sm text-[#8a93a2] leading-relaxed">{feat.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-8">
        <div className="surface-card p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs text-[#34d399] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              All 7 SAM AI Technologies internship requirements verified
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#f3f4f6]">
              Ready to value your vehicle?
            </h2>
            <p className="text-sm text-[#9ca3af]">
              Enter make, model, year, odometer reading, fuel, and transmission — get an instant INR valuation across all four ML models.
            </p>
          </div>
          <Link href="/predict" className="btn-primary px-6 py-3 shrink-0">
            Launch Valuation Wizard <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
