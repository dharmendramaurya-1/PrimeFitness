"use client";

import { getEmbedUrl, providerLabel } from "@/lib/media-embed";
import { useEffect, useState } from "react";

import type { IEventGalleryItem } from "@/models/Event";
import Link from "next/link";

interface Props {
  gallery: IEventGalleryItem[];
  viewAllHref?: string;
  maxPreview?: number;
}

export function EventGallery({ gallery, viewAllHref, maxPreview }: Props) {
  const [active, setActive] = useState<IEventGalleryItem | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!gallery?.length) return null;

  const items = maxPreview ? gallery.slice(0, maxPreview) : gallery;

  return (
    <div className="">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div className="flex flex-col">
          <h2 className="text-xl font-black uppercase mb-2 tracking-tight">
            Gallery
          </h2>
          <div className="w-20 h-0.5 bg-[#f0a500]" />
        </div>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-sm font-bold text-[#0f1f16] hover:text-[#195224] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16] rounded px-1"
          >
            View Full Gallery →
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {items.map((item, i) => (
          <GalleryCard key={i} item={item} onOpen={() => setActive(item)} />
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setActive(null)}
          role="dialog"
          aria-modal="true"
          aria-label={active.alt || active.caption || "Gallery media preview"}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <GalleryMedia item={active} large />
            {active.caption && (
              <p className="p-4 text-sm text-slate-700 font-medium">
                {active.caption}
              </p>
            )}
            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="Close preview"
              className="absolute top-4 right-4 bg-white/95 rounded-full w-8 h-8 text-slate-800 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GalleryCard({
  item,
  onOpen,
}: {
  item: IEventGalleryItem;
  onOpen: () => void;
}) {
  const altText = item.alt || item.caption || "Event gallery photo";

  if (item.mediaType === "video" && item.videoSource === "external") {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={altText}
        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
      >
        {item.thumbnail ? (
          <img
            src={item.thumbnail}
            alt={altText}
            loading="lazy"
            className="object-cover w-full h-full"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-xs text-slate-600">
            {providerLabel(item.provider as any)}
          </div>
        )}
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center text-slate-800">
            ▶
          </span>
        </div>
        <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide">
          {providerLabel(item.provider as any)}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={altText}
      className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
    >
      {item.mediaType === "image" ? (
        <img
          src={item.fileUrl}
          alt={altText}
          loading="lazy"
          className="object-cover w-full h-full"
        />
      ) : (
        <video
          src={item.fileUrl}
          className="object-cover w-full h-full"
          muted
        />
      )}
    </button>
  );
}

function GalleryMedia({
  item,
  large,
}: {
  item: IEventGalleryItem;
  large?: boolean;
}) {
  const cls = large ? "w-full aspect-video" : "w-full h-full";

  const altText = item.alt || item.caption || "Event gallery photo";

  if (item.mediaType === "image") {
    return (
      <img
        src={item.fileUrl}
        alt={altText}
        className={cls + " object-cover"}
      />
    );
  }

  if (item.videoSource === "upload") {
    return (
      <video
        src={item.fileUrl}
        controls
        className={cls + " bg-black"}
      />
    );
  }

  const embedUrl = getEmbedUrl(item.externalUrl, item.provider as any);
  if (embedUrl) {
    return (
      <div className={cls + " bg-black"}>
        <iframe
          src={embedUrl}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <a
      href={item.externalUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center w-full aspect-video bg-slate-100 text-sm font-semibold text-slate-600"
    >
      Watch on {providerLabel(item.provider as any)} ↗
    </a>
  );
}
