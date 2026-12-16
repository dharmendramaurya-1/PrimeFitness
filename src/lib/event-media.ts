import {
  EVENT_FOLDER_GALLERY_ITEMS,
  EVENT_RECAP_DEFAULTS,
} from "@/constant-data/event-photos";
import type { IEventGalleryItem } from "@/models/Event";
import fs from "fs";
import path from "path";

export function isAccessibleAssetUrl(url?: string): boolean {
  if (!url) return false;
  if (/^https?:\/\//i.test(url)) return true;

  if (url.startsWith("/api/files/") || url.startsWith("/uploads/")) {
    const filename = path.basename(url);
    return fs.existsSync(path.join(process.cwd(), "public", "uploads", filename));
  }

  if (url.startsWith("/")) {
    const rel = url.slice(1).split("?")[0];
    return fs.existsSync(path.join(process.cwd(), "public", rel));
  }

  return false;
}

export function resolveEventGallery(event: any): IEventGalleryItem[] {
  const dbItems: IEventGalleryItem[] = (event?.gallery || []).filter(
    (item: IEventGalleryItem) => {
      if (item.mediaType === "video" && item.videoSource === "external") {
        return !!item.externalUrl;
      }
      return isAccessibleAssetUrl(item.fileUrl);
    },
  );

  const merged: IEventGalleryItem[] = [...EVENT_FOLDER_GALLERY_ITEMS];
  const seen = new Set(merged.map((g) => g.fileUrl));

  for (const item of dbItems) {
    if (item.fileUrl && seen.has(item.fileUrl)) continue;
    if (item.fileUrl) seen.add(item.fileUrl);
    merged.push(item);
  }

  return merged;
}

export function resolveEventRecapMedia(event: any) {
  const bannerImage = isAccessibleAssetUrl(event?.bannerImage)
    ? event.bannerImage
    : EVENT_RECAP_DEFAULTS.fallbackBanner;

  const heroImage = isAccessibleAssetUrl(event?.recap?.heroImage)
    ? event.recap.heroImage
    : EVENT_RECAP_DEFAULTS.heroImage;

  const heroImageAlt =
    event?.recap?.heroImageAlt?.trim() || EVENT_RECAP_DEFAULTS.heroImageAlt;

  const storyImage = isAccessibleAssetUrl(event?.recap?.storyImage)
    ? event.recap.storyImage
    : EVENT_RECAP_DEFAULTS.storyImage;

  const storyImageAlt =
    event?.recap?.storyImageAlt?.trim() || EVENT_RECAP_DEFAULTS.storyImageAlt;

  return {
    bannerImage,
    heroImage,
    heroImageAlt,
    storyImage,
    storyImageAlt,
  };
}
