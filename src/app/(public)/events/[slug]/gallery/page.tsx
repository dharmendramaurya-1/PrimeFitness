import { Event } from "@/models/Event";
import GalleryClient from "./GalleryClient";
import Link from "next/link";
import type { Metadata } from "next";
import { connectDB } from "@/lib/mongoose";
import { notFound } from "next/navigation";
import {
  resolveEventGallery,
  resolveEventRecapMedia,
} from "@/lib/event-media";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connectDB();
  const { slug } = await params;
  const event = (await Event.findOne({ slug, published: true }).lean()) as any;
  if (!event) return {};

  const baseUrl = "https://primefitnessplusllc.com";
  const pageUrl = `${baseUrl}/events/${event.slug}/gallery`;
  const title = `Moments That Made the Event Special | ${event.title} Gallery`;
  const description = `Explore event photos, community exhibitors, and family activities from ${event.title} hosted by Prime Fitness Plus LLC.`;

  const { heroImage } = resolveEventRecapMedia(event);
  const rawOg = heroImage;
  const ogImage = rawOg
    ? rawOg.startsWith("http")
      ? rawOg
      : `${baseUrl}${rawOg.startsWith("/") ? "" : "/"}${rawOg}`
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: `${event.title} photo gallery`,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : [],
    },
  };
}

export default async function EventGalleryPage({ params }: Props) {
  await connectDB();
  const { slug } = await params;
  const event = (await Event.findOne({ slug, published: true }).lean()) as any;
  if (!event) notFound();

  const galleryItems = JSON.parse(JSON.stringify(resolveEventGallery(event)));
  const { bannerImage: fallbackBanner } = resolveEventRecapMedia(event);

  return (
    <main className="min-h-screen bg-white text-slate-900 pt-24 md:pt-28 pb-16">
      <div className="container mx-auto max-w-6xl px-6 space-y-12">
        <div className="space-y-6">
          <div>
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0f1f16] hover:text-[#195224] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f1f16] rounded px-1"
            >
              ← Back to {event.title}
            </Link>
          </div>

          <header className="text-center space-y-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0f1f16] tracking-tight">
              Moments That Made the Event Special
            </h1>
            <div className="mx-auto h-0.5 w-24 bg-[#f0a500]" />
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
              Highlights and community memories from {event.title}.
            </p>
          </header>
        </div>

        {/* Category Filter Tabs + 3-Column Photo Grid */}
        <GalleryClient
          eventTitle={event.title}
          items={galleryItems}
          fallbackBanner={fallbackBanner}
        />

        {/* Closing Thank-You Banner */}
        <section
          aria-label="Closing thank you message"
          className="rounded-xl bg-[#0f1f16] px-6 py-10 sm:py-12 text-center shadow-sm"
        >
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Thank You for Walking With Us
          </h2>
          <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-slate-200 leading-relaxed">
            To every participant, family, volunteer and supporter — thank you
            for being part of a meaningful day of inclusion and community.
          </p>
          <div className="mt-6">
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-2 rounded-md bg-[#f0a500] hover:bg-[#ffb81c] text-[#0f1f16] px-6 py-2.5 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1f16]"
            >
              ← Back to Event
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
