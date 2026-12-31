"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { formatLakhs } from "@/lib/format";

interface EdaData {
  summary: {
    total_clean_records: number;
    v4_clean_records: number;
    unique_brands: number;
    unique_models: number;
    mean_price_inr: number;
    median_price_inr: number;
    avg_km_driven: number;
    avg_vehicle_age: number;
    avg_mileage_kmpl: number;
    year_min: number;
    year_max: number;
  };
  preprocessing: {
    core: { initial_rows: number; duplicates_removed: number; total_invalid_removed: number; clean_rows: number };
    v4: { initial_rows: number; duplicates_removed: number; total_invalid_removed: number; clean_rows: number };
  };
  price_distribution: { label: string; count: number }[];
  top_brands: { brand: string; count: number; median_price: number }[];
  fuel_breakdown: { label: string; count: number; median_price: number }[];
  transmission_breakdown: { label: string; count: number; median_price: number }[];
  age_depreciation: { vehicle_age: number; count: number; median_price: number }[];
  km_price_curve: { bucket: string; count: number; median_price: number }[];
  correlation_matrix: { target_correlations: { feature: string; correlation: number }[] };
  v4_insights: {
    owner_breakdown: { label: string; count: number; median_price: number }[];
    top_cities: { label: string; count: number; median_price: number }[];
  };
  key_findings: string[];
}

export default function AnalyticsPage() {
  const [eda, setEda] = useState<EdaData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<EdaData>("/api/analytics/eda")
      .then(setEda)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load EDA analytics."));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-xl border border-[#f87171]/40 bg-[#2a1518] p-4 text-sm text-[#fecaca]">{error}</div>
      </div>
    );
  }

  if (!eda) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-6">
        <div className="h-10 w-64 rounded bg-[#181c24] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="surface-card h-72 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const depData = eda.age_depreciation.map((d) => ({
    age: `${d.vehicle_age}y`,
    lakhs: Number((d.median_price / 100000).toFixed(2)),
    count: d.count,
  }));

  const brandData = eda.top_brands.slice(0, 10).reverse();
  const ownerData = eda.v4_insights.owner_breakdown.map((o) => ({
    ...o,
    lakhs: Number((o.median_price / 100000).toFixed(2)),
  }));
  const cityData = eda.v4_insights.top_cities.slice(0, 10).map((c) => ({
    ...c,
    lakhs: Number((c.median_price / 100000).toFixed(2)),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Exploratory Data Analysis</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
          Indian Used Car Market Analytics
        </h1>
        <p className="text-sm text-[#9ca3af] mt-2 max-w-2xl">
          Data quality audits, depreciation trends, brand dominance, correlations, and ownership/city dynamics directly computed from our cleaned CarDekho datasets.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          ["Core Cleaned Rows", eda.summary.total_clean_records.toLocaleString("en-IN"), `${eda.preprocessing.core.duplicates_removed} dupes · ${eda.preprocessing.core.total_invalid_removed} invalid dropped`],
          ["Median Selling Price", formatLakhs(eda.summary.median_price_inr), `Mean ${formatLakhs(eda.summary.mean_price_inr)}`],
          ["Avg Odometer", `${eda.summary.avg_km_driven.toLocaleString("en-IN")} km`, `Avg age ${eda.summary.avg_vehicle_age} yrs`],
          ["Avg Fuel Economy", `${eda.summary.avg_mileage_kmpl} kmpl`, `${eda.summary.year_min}–${eda.summary.year_max} span`],
        ].map(([label, val, sub]) => (
          <div key={label} className="surface-card p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#707988]">{label}</p>
            <p className="font-mono text-2xl font-bold text-[#f3f4f6] tabular-nums">{val}</p>
            <p className="text-[11px] text-[#8a93a2]">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Selling Price Distribution (₹ Lakhs)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eda.price_distribution}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Listings" fill="#d4a853" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Age Depreciation Curve (Median Price)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={depData}>
                <defs>
                  <linearGradient id="ageFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="age" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `₹${v}L`} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} formatter={(v) => `₹${v}L`} />
                <Area type="monotone" dataKey="lakhs" stroke="#38bdf8" strokeWidth={2.2} fill="url(#ageFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Top 10 Manufacturers by Volume</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brandData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis type="category" dataKey="brand" width={95} tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Listings" fill="#34d399" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Correlation With Selling Price</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eda.correlation_matrix.target_correlations} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[-1, 1]} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis type="category" dataKey="feature" width={95} tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="correlation" name="Pearson r" radius={[0, 4, 4, 0]}>
                  {eda.correlation_matrix.target_correlations.map((c) => (
                    <Cell key={c.feature} fill={c.correlation >= 0 ? "#34d399" : "#f87171"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Ownership Tier Impact (CarDekho v4)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ownerData}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `₹${v}L`} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} formatter={(v) => `₹${v}L`} />
                <Bar dataKey="lakhs" name="Median Price" fill="#d4a853" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f3f4f6]">Top Indian Cities Median Price (v4)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityData} margin={{ bottom: 26 }}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" interval={0} angle={-28} textAnchor="end" height={48} tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `₹${v}L`} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} formatter={(v) => `₹${v}L`} />
                <Bar dataKey="lakhs" name="Median Price" fill="#38bdf8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Key Findings */}
      <div className="surface-card p-6 space-y-3">
        <h2 className="text-base font-bold text-[#f3f4f6]">Key Empirical Findings</h2>
        <ul className="space-y-2 text-sm text-[#cbd5e1]">
          {eda.key_findings.map((finding, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="text-[#d4a853] font-mono">0{i + 1}.</span>
              <span>{finding}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
