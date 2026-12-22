"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { EVENT_FOLDER_GALLERY_ITEMS } from "@/constant-data/event-photos";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const FILTER_TABS = [
  "All Photos",
  "Event Moments",
  "Community Booths",
  "Family Activities",
] as const;

type FilterTab = (typeof FILTER_TABS)[number];

export default function WebsiteEventGallery() {
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<FilterTab>("All Photos");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const floatPosRef = useRef(0);

  // Individual event pages and dedicated gallery pages already render their own event galleries.
  const hideOnRoute =
    pathname.startsWith("/events/") && pathname !== "/events";

  const filteredItems = useMemo(() => {
    if (activeTab === "All Photos") return EVENT_FOLDER_GALLERY_ITEMS;
    return EVENT_FOLDER_GALLERY_ITEMS.filter(
      (item) => item.category === activeTab,
    );
  }, [activeTab]);

  // Duplicate items for seamless infinite horizontal auto-scrolling.
  const loopItems = useMemo(() => {
    if (filteredItems.length <= 1) return filteredItems;
    return [...filteredItems, ...filteredItems];
  }, [filteredItems]);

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

  useEffect(() => {
    if (hideOnRoute) return;
    if (typeof window !== "undefined") {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduced) setManualPaused(true);
    }
  }, [hideOnRoute]);

  const isAutoPaused =
    manualPaused || isHovered || isFocused || lightboxIndex !== null;

  useEffect(() => {
    if (hideOnRoute || isAutoPaused || filteredItems.length <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 55;

    const el = scrollContainerRef.current;
    if (el) {
      floatPosRef.current = el.scrollLeft;
    }

    const tick = (now: number) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const halfWidth = container.scrollWidth / 2;
      if (halfWidth > 0) {
        floatPosRef.current += speedPxPerSec * dt;
        if (floatPosRef.current >= halfWidth) {
          floatPosRef.current -= halfWidth;
        }
        container.scrollLeft = floatPosRef.current;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hideOnRoute, isAutoPaused, filteredItems.length]);

  const scrollRow = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const amount = Math.max(300, Math.round(el.clientWidth * 0.75));
    const halfWidth = el.scrollWidth / 2;
    let target = el.scrollLeft + (direction === "left" ? -amount : amount);
    if (halfWidth > 0) {
      if (target < 0) target += halfWidth;
      if (target >= halfWidth) target -= halfWidth;
    }
    el.scrollTo({ left: target, behavior: "smooth" });
    floatPosRef.current = target;
  };

  const selectTab = (tab: FilterTab) => {
    setActiveTab(tab);
    setLightboxIndex(null);
    floatPosRef.current = 0;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
  };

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
      selectTab(FILTER_TABS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  if (hideOnRoute) return null;

  return (
    <section
      id="event-gallery"
      aria-label="Prime Fitness Events & Gallery"
      className="relative overflow-hidden border-t border-slate-200 bg-gradient-to-b from-[#f3f8fc] via-white to-[#eef7f1] pt-14 pb-20 px-4 sm:px-6"
    >
      {/* Subtle Decorative Puzzle Silhouettes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="pointer-events-none absolute top-16 left-4 h-12 w-12 text-[#5dbd7c]/25"
        fill="currentColor"
      >
        <path d="M26 8a6 6 0 0 1 12 0h10v14a6 6 0 0 1 0 12v14H34a6 6 0 0 0-12 0H8V34a6 6 0 0 0 0-12V8h18z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="pointer-events-none absolute bottom-16 right-6 h-14 w-14 text-[#f0a500]/20"
        fill="currentColor"
      >
        <path d="M26 8a6 6 0 0 1 12 0h10v14a6 6 0 0 1 0 12v14H34a6 6 0 0 0-12 0H8V34a6 6 0 0 0 0-12V8h18z" />
      </svg>

      <div className="container relative z-10 mx-auto max-w-6xl space-y-8">
        {/* Top Header Row: Logo | Centered Event Title | Awareness Ribbon */}
        <div className="grid items-center gap-6 md:grid-cols-[180px_1fr_180px]">
          <div className="hidden md:flex items-center gap-3">
            <Image
              src="/logo.svg"
              alt="Prime Fitness Plus"
              width={56}
              height={56}
              className="h-12 w-12 object-contain"
            />
            <div className="leading-tight">
              <span className="block text-sm font-black uppercase tracking-tight text-[#0f1f16]">
                Prime
              </span>
              <span className="block text-xs font-extrabold uppercase tracking-wider text-[#195224]">
                Fitness Plus
              </span>
            </div>
          </div>

          <div className="text-center space-y-2.5">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-10 sm:w-16 bg-[#f0a500]" />
              <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.25em] text-[#0f1f16]">
                Events &amp; Gallery
              </span>
              <span className="h-px w-10 sm:w-16 bg-[#f0a500]" />
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#0f1f16] leading-tight">
              Walk/Run for{" "}
              <span className="text-[#195224]">Autism Awareness</span>
            </h2>

            <p className="text-base sm:text-lg font-bold text-[#0f1f16]">
              Together for a More Inclusive World
            </p>
            <p className="mx-auto max-w-xl text-xs sm:text-sm text-slate-600 leading-relaxed">
              A community on the move — raising awareness, promoting inclusion,
              and celebrating every ability.
            </p>
          </div>

          <div className="hidden md:flex justify-end">
            <Image
              src="/ribbon_1.png"
              alt="Autism Awareness Ribbon"
              width={84}
              height={100}
              className="h-24 w-auto object-contain drop-shadow-sm"
            />
          </div>
        </div>

        {/* Big Featured Rounded Hero Banner Card (Using DSC00072 1 WebP) */}
        <div className="relative min-h-[260px] sm:min-h-[320px] md:min-h-[360px] overflow-hidden rounded-2xl bg-[#0f1f16] shadow-xl">
          <div className="absolute inset-y-0 right-0 w-full md:w-[72%]">
            <Image
              src="/events/webp/family-celebration-at-photo-wall.webp"
              alt="Family wearing finisher medals smiling in front of the Prime Fitness Plus 1 Mile Walk/Run banner"
              fill
              loading="lazy"
              sizes="(max-width: 768px) 100vw, 830px"
              className="object-cover object-[center_42%]"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0f1f16] via-[#0f1f16]/85 to-[#0f1f16]/25 md:hidden"
          />
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, #0f1f16 0%, #0f1f16 28%, rgba(15, 31, 22, 0.78) 40%, rgba(15, 31, 22, 0) 56%)",
            }}
          />

          <div className="relative z-10 flex min-h-[260px] sm:min-h-[320px] md:min-h-[360px] flex-col justify-center px-7 py-10 sm:px-12 max-w-lg space-y-6">
            <h3 className="text-3xl sm:text-4xl md:text-5xl font-black italic tracking-tight text-white leading-[1.08] drop-shadow">
              Together We
              <br />
              Run for{" "}
              <span className="relative inline-block text-[#f5c451]">
                Inclusion
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 18"
                  className="absolute -bottom-2 left-0 w-full h-3 text-[#f0a500]"
                  fill="none"
                >
                  <path
                    d="M3 13C55 4 145 3 217 10"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h3>

            <div>
              <Link
                href="/events/walk-run-for-autism-awareness/gallery"
                className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-[#0f1f16]/50 backdrop-blur-sm px-6 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors hover:bg-white hover:text-[#0f1f16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1f16]"
              >
                View Event Photos <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Compact Category Filter & Auto-Scroll Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter event gallery photos"
            className="flex flex-wrap items-center gap-2"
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
                  id={`site-gallery-tab-${index}`}
                  aria-selected={isSelected}
                  aria-controls="site-gallery-panel"
                  tabIndex={isSelected ? 0 : -1}
                  type="button"
                  onClick={() => selectTab(tab)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-[#0f1f16] text-white"
                      : "bg-white/90 border border-slate-200 text-[#0f1f16] hover:bg-[#e9f2ec]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setManualPaused((prev) => !prev)}
              aria-label={
                manualPaused ? "Resume auto-scrolling" : "Pause auto-scrolling"
              }
              title={manualPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-[#0f1f16] shadow-sm transition-colors hover:bg-[#0f1f16] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
            >
              {manualPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => scrollRow("left")}
              aria-label="Scroll gallery left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-[#0f1f16] shadow-sm transition-colors hover:bg-[#0f1f16] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRow("right")}
              aria-label="Scroll gallery right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-[#0f1f16] shadow-sm transition-colors hover:bg-[#0f1f16] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Single-Line Auto-Scrolling Strip of Rounded Photo Cards */}
        <div
          id="site-gallery-panel"
          role="tabpanel"
          aria-labelledby={`site-gallery-tab-${FILTER_TABS.indexOf(activeTab)}`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsFocused(false);
            }
          }}
        >
          <div
            ref={scrollContainerRef}
            onScroll={(e) => {
              if (isAutoPaused) {
                floatPosRef.current = e.currentTarget.scrollLeft;
              }
            }}
            className="custom-scrollbar flex flex-nowrap gap-4 overflow-x-auto pb-3"
          >
            {loopItems.map((item, idx) => {
              const originalIndex = idx % filteredItems.length;
              const isDuplicate = idx >= filteredItems.length;
              const altText =
                item.alt?.trim() ||
                item.caption?.trim() ||
                `Prime Fitness event photo ${originalIndex + 1}`;
              return (
                <article
                  key={`${item.fileUrl}-${idx}`}
                  aria-hidden={isDuplicate}
                  className="w-[240px] sm:w-[265px] lg:w-[274px] shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-white shadow-md transition-shadow hover:shadow-lg flex flex-col"
                >
                  <button
                    type="button"
                    tabIndex={isDuplicate ? -1 : 0}
                    onClick={() => setLightboxIndex(originalIndex)}
                    aria-label={`Open ${altText}`}
                    className="group relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f1f16]"
                  >
                    <Image
                      src={item.fileUrl}
                      alt={altText}
                      fill
                      loading="lazy"
                      sizes="274px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="px-3.5 py-2.5">
                    <p className="text-xs font-bold text-[#0f1f16] line-clamp-1">
                      {item.caption || item.category}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom Centered Gold Pill Button */}
        <div className="flex justify-center pt-1">
          <Link
            href="/events/walk-run-for-autism-awareness/gallery"
            className="inline-flex items-center gap-2 rounded-full bg-[#f0a500] hover:bg-[#ffb81c] text-[#0f1f16] px-8 py-3.5 text-sm font-extrabold shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16] focus-visible:ring-offset-2"
          >
            Explore Our Events Gallery <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Bottom Curved Green & Gold Wave Accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 70"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-10 sm:h-14 w-full"
      >
        <path
          d="M0,25 C360,72 1080,-10 1440,35 L1440,70 L0,70 Z"
          fill="#f0a500"
        />
        <path
          d="M0,36 C380,80 1080,2 1440,46 L1440,70 L0,70 Z"
          fill="#0f1f16"
        />
      </svg>

      {/* Accessible Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.alt || activeItem.caption || "Event photo"}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video w-full bg-black">
              <img
                src={activeItem.fileUrl}
                alt={activeItem.alt || activeItem.caption || "Event photo"}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4 bg-white">
              <div>
                <p className="text-sm font-bold text-[#0f1f16]">
                  {activeItem.caption || activeItem.category}
                </p>
                {activeItem.category && (
                  <p className="text-xs text-slate-500">{activeItem.category}</p>
                )}
              </div>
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
              aria-label="Close photo viewer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-sm font-bold text-[#0f1f16] shadow hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0a500]"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
