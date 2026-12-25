"use client";

import React from "react";
import { Film, Tv, Sparkles, Video, Star, Gem } from "lucide-react";
import { cn, CONTENT_TYPE_LABELS } from "@/lib/utils";

interface PosterProps {
  title: string;
  contentType: string;
  releaseYear?: number;
  rating?: number;
  posterUrl?: string | null;
  accentFrom?: string;
  accentTo?: string;
  isHiddenGem?: boolean;
  className?: string;
  compact?: boolean;
  badgeText?: string;
}

export function PosterArtwork({
  title,
  contentType,
  releaseYear,
  rating,
  posterUrl,
  accentFrom = "#4C1D95",
  accentTo = "#1E3A8A",
  isHiddenGem,
  className,
  compact,
  badgeText,
}: PosterProps) {
  const TypeIcon =
    contentType === "ANIME"
      ? Sparkles
      : contentType === "TV"
      ? Tv
      : contentType === "DOCUMENTARY"
      ? Video
      : Film;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl aspect-[2/3] select-none flex flex-col justify-between p-3 text-white shadow-lg group",
        className
      )}
      style={{
        background: `linear-gradient(155deg, ${accentFrom} 0%, ${accentTo} 65%, #09090d 100%)`,
      }}
    >
      {posterUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterUrl}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <>
          {/* Cinematic ambient shapes */}
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
          <div className="absolute bottom-12 -left-8 w-28 h-28 rounded-full bg-purple-400/20 blur-2xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/15" />
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.12] pointer-events-none">
            <TypeIcon className={compact ? "w-14 h-14" : "w-24 h-24"} strokeWidth={1.2} />
          </div>
        </>
      )}

      {/* Overlay gradient for legibility */}
      {posterUrl && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/35" />
      )}

      {/* Top badges */}
      <div className="relative z-10 flex items-start justify-between gap-1.5">
        {badgeText ? (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-violet-600 to-blue-600 shadow">
            {badgeText}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-black/45 backdrop-blur-md border border-white/15">
            {CONTENT_TYPE_LABELS[contentType] ?? contentType}
          </span>
        )}
        {rating ? (
          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-black/55 backdrop-blur-md border border-white/10">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            {rating.toFixed(1)}
          </span>
        ) : null}
      </div>

      {/* Bottom typography */}
      <div className="relative z-10 space-y-1">
        {isHiddenGem && !compact && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-2 py-0.5">
            <Gem className="w-2.5 h-2.5" /> Hidden Gem
          </span>
        )}
        <h3
          className={cn(
            "font-bold leading-tight tracking-tight drop-shadow-sm line-clamp-3",
            compact ? "text-xs" : "text-sm sm:text-base"
          )}
        >
          {title}
        </h3>
        {releaseYear && !compact && (
          <p className="text-[11px] text-white/75 font-medium">{releaseYear}</p>
        )}
      </div>
    </div>
  );
}
