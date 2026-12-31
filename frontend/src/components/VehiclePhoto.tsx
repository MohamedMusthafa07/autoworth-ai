"use client";

import { useEffect, useState } from "react";
import { CarFront, ExternalLink, ImageOff } from "lucide-react";
import { apiFetch, type VehicleImagesInfo } from "@/lib/api";
import { formatMatchLevel } from "@/lib/format";

interface VehiclePhotoProps {
  brand: string;
  model: string;
  year?: number;
  initialInfo?: VehicleImagesInfo | null;
  aspectClass?: string;
  showAttribution?: boolean;
  className?: string;
}

export function VehiclePhoto({
  brand,
  model,
  year,
  initialInfo = null,
  aspectClass = "aspect-[16/10]",
  showAttribution = true,
  className = "",
}: VehiclePhotoProps) {
  const [fetched, setFetched] = useState<{ key: string; info: VehicleImagesInfo | null } | null>(null);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  const reqKey = `${brand}|${model}|${year ?? "any"}`;

  useEffect(() => {
    if (initialInfo) return;
    let cancelled = false;
    const params = new URLSearchParams({ brand, model, max_images: "1" });
    if (year) params.set("year", String(year));
    apiFetch<VehicleImagesInfo>(`/api/images/search?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setFetched({ key: reqKey, info: res });
      })
      .catch(() => {
        if (!cancelled) setFetched({ key: reqKey, info: null });
      });
    return () => {
      cancelled = true;
    };
  }, [brand, model, year, initialInfo, reqKey]);

  const loading = !initialInfo && fetched?.key !== reqKey;
  const info = initialInfo ?? (fetched?.key === reqKey ? fetched.info : null);
  const photo = info?.images?.[0];
  const broken = Boolean(photo?.url && brokenUrl === photo.url);

  if (loading) {
    return (
      <div className={`${aspectClass} w-full rounded-xl bg-[#151920] border border-[#1f252f] animate-pulse flex items-center justify-center ${className}`}>
        <CarFront className="w-8 h-8 text-[#2c3340]" />
      </div>
    );
  }

  if (!photo || broken) {
    return (
      <div
        className={`${aspectClass} w-full rounded-xl bg-gradient-to-br from-[#161a22] to-[#0f1217] border border-[#232934] flex flex-col items-center justify-center px-4 text-center ${className}`}
      >
        <div className="w-11 h-11 rounded-full bg-[#1e242e] border border-[#2c3442] flex items-center justify-center mb-2.5">
          {broken ? <ImageOff className="w-5 h-5 text-[#707988]" /> : <CarFront className="w-5 h-5 text-[#707988]" />}
        </div>
        <p className="text-xs font-medium text-[#cbd5e1]">{brand} {model}</p>
        <p className="text-[11px] text-[#707988] mt-1 max-w-[240px]">
          {broken
            ? "External image failed to load — showing honest fallback instead of a substitute photo."
            : "No verified openly licensed photo matched yet."}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden rounded-xl bg-[#11141a] border border-[#232934] group ${className}`}>
      <img
        src={photo.url}
        alt={`${brand} ${model} photograph`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBrokenUrl(photo.url)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090b0f]/95 via-[#090b0f]/55 to-transparent p-2.5 pt-8 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-block text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#0c0e11]/80 border border-[#d4a853]/35 text-[#e5c170]">
            {formatMatchLevel(photo.match_level || info?.match_level || "")}
          </span>
          {showAttribution && (
            <p className="text-[10px] text-[#cbd5e1]/90 truncate mt-1">
              {photo.author} · {photo.license}
            </p>
          )}
        </div>
        {showAttribution && (
          <a
            href={photo.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 text-[10px] text-[#d1d5db] hover:text-[#d4a853] bg-[#0c0e11]/75 px-1.5 py-1 rounded border border-[#2a313e]"
            title="View image source and licence on Wikimedia Commons"
          >
            Source <ExternalLink className="w-2.5 h-2.5" />
          </a>
        )}
      </div>
    </div>
  );
}
