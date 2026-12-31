"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Calculator, ExternalLink } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, type VehicleImagesInfo, type VehicleItem } from "@/lib/api";
import { formatINR, formatLakhs, formatMatchLevel } from "@/lib/format";
import { VehiclePhoto } from "@/components/VehiclePhoto";

interface VehicleDetail extends VehicleItem {
  depreciation_series: { year: number; count: number; median_price: number }[];
  sample_listings: {
    year: number;
    vehicle_age: number;
    km_driven: number;
    fuel_type: string;
    transmission_type: string;
    seller_type: string;
    mileage: number;
    engine: number;
    max_power: number;
    selling_price: number;
  }[];
  v4_supplement: {
    sample_count: number;
    owners_seen: string[];
    cities_seen: string[];
    colors_seen: string[];
    drivetrains: string[];
  } | null;
  images_info?: VehicleImagesInfo;
}

export default function VehicleDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const [result, setResult] = useState<{ slug: string; detail: VehicleDetail | null; error: string | null } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    apiFetch<VehicleDetail>(`/api/vehicles/${slug}?include_images=true`)
      .then((res) => {
        if (!cancelled) setResult({ slug, detail: res, error: null });
      })
      .catch((e) => {
        if (!cancelled) setResult({ slug, detail: null, error: e instanceof Error ? e.message : "Vehicle not found." });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loading = Boolean(slug) && result?.slug !== slug;
  const detail = result?.slug === slug ? result.detail : null;
  const error = result?.slug === slug ? result.error : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-40 rounded bg-[#181c24] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 surface-card animate-pulse" />
          <div className="lg:col-span-5 h-80 surface-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#f3f4f6]">Vehicle Not Found</h1>
        <p className="text-sm text-[#9ca3af]">{error || "This model does not exist in our dataset catalog."}</p>
        <Link href="/vehicles" className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Back to Catalog
        </Link>
      </div>
    );
  }

  const chartData = detail.depreciation_series.map((d) => ({
    year: d.year,
    lakhs: Number((d.median_price / 100000).toFixed(2)),
    count: d.count,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/vehicles" className="inline-flex items-center gap-1.5 text-sm text-[#9ca3af] hover:text-[#f3f4f6]">
          <ArrowLeft className="w-4 h-4" /> Back to Catalog
        </Link>
        <Link
          href={`/predict?brand=${encodeURIComponent(detail.brand)}&model=${encodeURIComponent(detail.model)}`}
          className="btn-primary"
        >
          <Calculator className="w-4 h-4" /> Estimate This Car
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-7 space-y-4">
          <VehiclePhoto
            brand={detail.brand}
            model={detail.model}
            initialInfo={detail.images_info || null}
            aspectClass="aspect-[16/10]"
          />
          {detail.images_info && detail.images_info.images.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {detail.images_info.images.slice(1, 4).map((img) => (
                <a
                  key={img.url}
                  href={img.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative aspect-[16/10] rounded-lg overflow-hidden border border-[#232934] bg-[#11141a] group"
                >
                  <img src={img.url} alt={img.title} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                </a>
              ))}
            </div>
          )}
          {detail.images_info?.images[0] && (
            <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9ca3af]">
              <span>
                <strong className="text-[#e5e7eb]">Image Attribution:</strong>{" "}
                {detail.images_info.images[0].attribution} ({formatMatchLevel(detail.images_info.match_level)})
              </span>
              <a
                href={detail.images_info.images[0].license_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d4a853] hover:underline inline-flex items-center gap-1"
              >
                Licence Details <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 surface-card p-6 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">{detail.brand}</p>
            <h1 className="text-3xl font-bold text-[#f3f4f6] mt-0.5">{detail.model}</h1>
            <p className="text-xs text-[#8a93a2] mt-1">
              {detail.listings_count} cleaned listings · Years {detail.year_min}–{detail.year_max}
            </p>
          </div>

          <div className="rounded-xl bg-[#101319] border border-[#222834] p-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#707988]">Median Resale</p>
              <p className="font-mono text-2xl font-bold text-[#d4a853] tabular-nums mt-0.5">
                {formatLakhs(detail.median_price)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#707988]">Observed Range</p>
              <p className="font-mono text-sm font-semibold text-[#e5e7eb] tabular-nums mt-1.5">
                {formatLakhs(detail.min_price)} – {formatLakhs(detail.max_price)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Avg Mileage", `${detail.avg_mileage} kmpl`],
              ["Avg Engine", `${detail.avg_engine} cc`],
              ["Avg Power", `${detail.avg_max_power} bhp`],
              ["Avg Odometer", `${detail.avg_km.toLocaleString("en-IN")} km`],
              ["Fuel Types", detail.fuel_types.join(", ")],
              ["Transmissions", detail.transmissions.join(", ")],
              ["Seats", detail.seats.join(", ")],
              ["Avg Age", `${detail.avg_age} yrs`],
            ].map(([k, v]) => (
              <div key={k} className="py-2 border-b border-[#1c212b]">
                <p className="text-[11px] text-[#707988]">{k}</p>
                <p className="font-mono text-xs text-[#e5e7eb] mt-0.5">{v}</p>
              </div>
            ))}
          </div>

          {detail.v4_supplement && (
            <div className="rounded-xl bg-[#11191d] border border-[#38bdf8]/25 p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#7dd3fc]">
                CarDekho v4 Supplement ({detail.v4_supplement.sample_count} records)
              </p>
              <p className="text-[#9ca3af]">Cities: {detail.v4_supplement.cities_seen.join(", ")}</p>
              <p className="text-[#9ca3af]">Owners: {detail.v4_supplement.owners_seen.join(", ")}</p>
              {detail.v4_supplement.drivetrains.length > 0 && (
                <p className="text-[#9ca3af]">Drivetrain: {detail.v4_supplement.drivetrains.join(", ")}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Depreciation Chart */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[#f3f4f6]">Median Price by Model Year</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="depFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d4a853" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#d4a853" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `₹${v}L`} />
              <Tooltip
                contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }}
                formatter={(val) => [`₹${Number(val).toFixed(2)} L`, "Median Price"]}
              />
              <Area type="monotone" dataKey="lakhs" stroke="#d4a853" strokeWidth={2.2} fill="url(#depFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sample Listings */}
      <div className="surface-card p-6 space-y-4 overflow-x-auto">
        <h2 className="text-base font-bold text-[#f3f4f6]">Sample Genuine Listings</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#232934] text-[#707988] text-left">
              <th className="py-2 pr-3">Year</th>
              <th className="py-2 px-3">KM Driven</th>
              <th className="py-2 px-3">Fuel</th>
              <th className="py-2 px-3">Transmission</th>
              <th className="py-2 px-3">Engine / Power</th>
              <th className="py-2 px-3">Seller</th>
              <th className="py-2 pl-3 text-right">Selling Price</th>
            </tr>
          </thead>
          <tbody>
            {detail.sample_listings.map((row, i) => (
              <tr key={i} className="border-b border-[#181d25] text-[#d1d5db]">
                <td className="py-2.5 pr-3 font-mono">{row.year}</td>
                <td className="py-2.5 px-3 font-mono">{row.km_driven.toLocaleString("en-IN")} km</td>
                <td className="py-2.5 px-3">{row.fuel_type}</td>
                <td className="py-2.5 px-3">{row.transmission_type}</td>
                <td className="py-2.5 px-3 font-mono">{row.engine} cc / {row.max_power} bhp</td>
                <td className="py-2.5 px-3">{row.seller_type}</td>
                <td className="py-2.5 pl-3 text-right font-mono text-[#d4a853] font-semibold">
                  {formatINR(row.selling_price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
