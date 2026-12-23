"use client";

import { getEmbedUrl, providerLabel } from "@/lib/media-embed";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { IEventGalleryItem } from "@/models/Event";
import SafeImage from "@/components/SafeImage";

const FILTER_TABS = [
  "All Photos",
  "Event Moments",
  "Community Booths",
  "Family Activities",
] as const;

type FilterTab = (typeof FILTER_TABS)[number];

interface GalleryClientProps {
  eventTitle: string;
  items: IEventGalleryItem[];
  fallbackBanner?: string;
}

function resolveCategory(item: IEventGalleryItem): Exclude<FilterTab, "All Photos"> {
  if (
    item.category === "Event Moments" ||
    item.category === "Community Booths" ||
    item.category === "Family Activities"
  ) {
    return item.category;
  }

  const text = `${item.caption || ""} ${item.alt || ""}`.toLowerCase();
  if (/booth|exhibitor|vendor|station|grab|sponsor|table/.test(text)) {
    return "Community Booths";
  }
  if (/family|families|kid|child|activity|activities|bounce|game|face/.test(text)) {
    return "Family Activities";
  }
  return "Event Moments";
}

export default function GalleryClient({
  eventTitle,
  items,
  fallbackBanner = "/walk_run.jpg",
}: GalleryClientProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>("All Photos");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filteredItems = useMemo(() => {
    if (activeTab === "All Photos") return items;
    return items.filter((item) => resolveCategory(item) === activeTab);
  }, [activeTab, items]);

  const activeItem =
    lightboxIndex !== null && filteredItems[lightboxIndex]
      ? filteredItems[lightboxIndex]
      : null;

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || filteredItems.length === 0
        ? null
        : (prev - 1 + filteredItems.length) % filteredItems.length,
    );
  }, [filteredItems.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || filteredItems.length === 0
        ? null
        : (prev + 1) % filteredItems.length,
    );
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, showPrev, showNext]);

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % FILTER_TABS.length;
    if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + FILTER_TABS.length) % FILTER_TABS.length;
    if (e.key === "Home") nextIndex = 0;
    if (e.key === "End") nextIndex = FILTER_TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = FILTER_TABS[nextIndex];
      setActiveTab(nextTab);
      setLightboxIndex(null);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="space-y-10">
      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter event gallery by category"
        className="mini-custom-scrollbar flex flex-nowrap items-center justify-start sm:justify-center gap-2 sm:gap-3 overflow-x-auto whitespace-nowrap max-w-full pb-1 sm:pb-0"
      >
        {FILTER_TABS.map((tab, index) => {
          const isSelected = activeTab === tab;
          return (
            <button
              key={tab}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              role="tab"
              id={`tab-${index}`}
              aria-selected={isSelected}
              aria-controls="gallery-tabpanel"
              tabIndex={isSelected ? 0 : -1}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setLightboxIndex(null);
              }}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 sm:px-5 sm:py-2 text-[11px] sm:text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16] focus-visible:ring-offset-2 ${
                isSelected
                  ? "bg-[#0f1f16] text-white"
                  : "bg-[#e9f2ec] text-[#0f1f16] hover:bg-[#d7e8dd]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Responsive 3-Column Photo Grid */}
      <div
        id="gallery-tabpanel"
        role="tabpanel"
        aria-labelledby={`tab-${FILTER_TABS.indexOf(activeTab)}`}
      >
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 py-16 px-6 text-center">
            <p className="text-base font-bold text-[#0f1f16]">
              No photos in {activeTab} yet
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Select &ldquo;All Photos&rdquo; to browse all moments from{" "}
              {eventTitle}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => {
              const altText =
                item.alt?.trim() ||
                item.caption?.trim() ||
                `${eventTitle} — ${resolveCategory(item)} photo ${idx + 1}`;
              const captionText =
                item.caption?.trim() || resolveCategory(item);

              return (
                <article
                  key={`${item.fileUrl || item.externalUrl}-${idx}`}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Open ${altText}`}
                    className="group relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f1f16]"
                  >
                    {item.mediaType === "image" && item.fileUrl ? (
                      <SafeImage
                        src={item.fileUrl}
                        fallbackSrc={fallbackBanner}
                        alt={altText}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : item.mediaType === "video" &&
                      item.videoSource === "external" ? (
                      <>
                        {item.thumbnail ? (
                          <img
                            src={item.thumbnail}
                            alt={altText}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#0f1f16] text-sm font-bold text-[#f5c451]">
                            {providerLabel(item.provider as any) || "Video"}
                          </div>
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#0f1f16] shadow">
                            ▶
                          </span>
                        </span>
                      </>
                    ) : (
                      <>
                        <video
                          src={item.fileUrl}
                          muted
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#0f1f16] shadow">
                            ▶
                          </span>
                        </span>
                      </>
                    )}
                  </button>

                  <div className="px-4 py-3 border-t border-slate-100">
                    <p className="text-sm font-semibold text-[#0f1f16] line-clamp-2">
                      {captionText}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Accessible Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={
            activeItem.alt || activeItem.caption || `${eventTitle} media viewer`
          }
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video w-full bg-black">
              {activeItem.mediaType === "image" && activeItem.fileUrl ? (
                <img
                  src={activeItem.fileUrl}
                  alt={
                    activeItem.alt ||
                    activeItem.caption ||
                    `${eventTitle} photo`
                  }
                  className="h-full w-full object-contain"
                />
              ) : activeItem.videoSource === "upload" ? (
                <video
                  src={activeItem.fileUrl}
                  controls
                  className="h-full w-full bg-black"
                />
              ) : (
                (() => {
                  const embedUrl = getEmbedUrl(
                    activeItem.externalUrl,
                    activeItem.provider as any,
                  );
                  return embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={activeItem.caption || `${eventTitle} video`}
                      className="h-full w-full"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <a
                      href={activeItem.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-full w-full items-center justify-center bg-slate-100 text-sm font-bold text-[#0f1f16]"
                    >
                      Watch on {providerLabel(activeItem.provider as any)} ↗
                    </a>
                  );
                })()
              )}
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4 bg-white">
              <p className="text-sm font-semibold text-[#0f1f16]">
                {activeItem.caption || resolveCategory(activeItem)}
              </p>
              {filteredItems.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={showPrev}
                    aria-label="Previous photo"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0f1f16] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photo"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0f1f16] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery viewer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-sm font-bold text-[#0f1f16] shadow hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0a500]"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
