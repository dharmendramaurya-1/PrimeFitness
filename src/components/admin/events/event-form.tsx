"use client";

import {
  CORE_VALUES,
  Core,
  DEFAULT_RECAP,
  EMPTY_GALLERY_ITEM,
  EMPTY_TIER,
  EventDetail,
  EventFormData,
  EventRecap,
  Faq,
  GALLERY_CATEGORIES,
  GalleryCategory,
  GalleryItem,
  GalleryMediaType,
  GalleryVideoSource,
  HIGHLIGHT_OPTIONS,
  Highlight,
  Props,
  SponsorTier,
  decodeQrImage,
  extractHostedButtonId,
  formatDisplayDate,
  inputCls,
  slugify,
} from "./types";
import {
  detectProvider,
  getAutoThumbnail,
  getEmbedUrl,
  providerLabel,
} from "@/lib/media-embed";
import { useEffect, useState } from "react";

import { RichTextEditor } from "@/components/admin/blogs/rich-text-editor";
import { useRouter } from "next/navigation";

export function EventForm({ initialData, mode }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState(
    initialData?.bannerImage || "",
  );
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [qrPreview, setQrPreview] = useState(initialData?.paypalQrImage || "");
  const [uploadingQr, setUploadingQr] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState<
    Record<number, boolean>
  >({});
  const [recapUploading, setRecapUploading] = useState<{
    hero?: boolean;
    story?: boolean;
  }>({});

  const [tagsInput, setTagsInput] = useState(
    (initialData?.tags || []).join(", "),
  );

  const [form, setForm] = useState<EventFormData>({
    bannerImage: initialData?.bannerImage || "",
    paypalQrImage: initialData?.paypalQrImage || "",
    paypalHostedButtonId: initialData?.paypalHostedButtonId || "",
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    subtitle: initialData?.subtitle || "",
    recap: initialData?.recap
      ? { ...DEFAULT_RECAP, ...initialData.recap }
      : { ...DEFAULT_RECAP },
    eventDetails: initialData?.eventDetails || {
      date: "",
      time: "",
      location: "",
      distance: "",
    },
    about: initialData?.about || "",
    highlights: initialData?.highlights?.length ? initialData.highlights : [],
    coreValues: initialData?.coreValues?.length ? initialData.coreValues : [],
    faqs: initialData?.faqs?.length
      ? initialData.faqs
      : [{ question: "", answer: "" }],
    sponsorTiers: initialData?.sponsorTiers?.length
      ? initialData.sponsorTiers
      : [{ ...EMPTY_TIER }],
    gallery: initialData?.gallery?.length ? initialData.gallery : [],
    published: initialData?.published ?? false,

    tags: initialData?.tags || [],
    metaTitle: initialData?.metaTitle || "",
    canonicalUrl: initialData?.canonicalUrl || "",
    metaDescription: initialData?.metaDescription || "",
  });

  const set = (key: keyof EventFormData, value: any) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleTitleChange = (title: string) => {
    setForm((prev) => ({
      ...prev,
      title,
      ...(mode === "create" ? { slug: slugify(title) } : {}),
    }));
  };

  const setDetail = (key: keyof EventDetail, value: string) =>
    setForm((prev) => ({
      ...prev,
      eventDetails: { ...prev.eventDetails, [key]: value },
    }));

  const setRecapField = <K extends keyof EventRecap>(
    key: K,
    value: EventRecap[K],
  ) =>
    setForm((prev) => ({
      ...prev,
      recap: { ...prev.recap, [key]: value },
    }));

  const handleRecapImageUpload = async (
    target: "hero" | "story",
    file: File,
  ) => {
    setRecapUploading((prev) => ({ ...prev, [target]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) throw new Error("Upload failed");
      setRecapField(target === "hero" ? "heroImage" : "storyImage", data.url);
    } catch {
      alert("Recap image upload failed. Please try again.");
    } finally {
      setRecapUploading((prev) => ({ ...prev, [target]: false }));
    }
  };

  const toggleHighlight = (option: Highlight) => {
    const exists = form.highlights.some((h) => h.icon === option.icon);
    set(
      "highlights",
      exists
        ? form.highlights.filter((h) => h.icon !== option.icon)
        : [...form.highlights, option],
    );
  };

  const toggleCoreValues = (option: Core) => {
    const exists = form.coreValues.some(
      (h) => h.icon.toLowerCase() === option.icon.toLowerCase(),
    );
    set(
      "coreValues",
      exists
        ? form.coreValues.filter(
            (h) => h.icon.toLowerCase() !== option.icon.toLowerCase(),
          )
        : [...form.coreValues, option],
    );
  };

  const updateFaq = (i: number, field: keyof Faq, value: string) => {
    set(
      "faqs",
      form.faqs.map((f, idx) => (idx === i ? { ...f, [field]: value } : f)),
    );

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[`faq-${i}-question`];
      delete copy[`faq-${i}-answer`];
      return copy;
    });
  };
  const addFaq = () =>
    set("faqs", [...form.faqs, { question: "", answer: "" }]);
  const removeFaq = (i: number) =>
    set(
      "faqs",
      form.faqs.length > 1
        ? form.faqs.filter((_, idx) => idx !== i)
        : form.faqs,
    );

  // Sponsor tiers
  const updateTier = (i: number, field: keyof SponsorTier, value: any) =>
    set(
      "sponsorTiers",
      form.sponsorTiers.map((t, idx) =>
        idx === i ? { ...t, [field]: value } : t,
      ),
    );
  const updatePerk = (tierIdx: number, perkIdx: number, value: string) => {
    const tiers = form.sponsorTiers.map((t, i) => {
      if (i !== tierIdx) return t;
      const perks = t.perks.map((p, j) => (j === perkIdx ? value : p));
      return { ...t, perks };
    });
    set("sponsorTiers", tiers);
  };
  const addPerk = (tierIdx: number) =>
    set(
      "sponsorTiers",
      form.sponsorTiers.map((t, i) =>
        i === tierIdx ? { ...t, perks: [...t.perks, ""] } : t,
      ),
    );
  const removePerk = (tierIdx: number, perkIdx: number) =>
    set(
      "sponsorTiers",
      form.sponsorTiers.map((t, i) =>
        i === tierIdx
          ? { ...t, perks: t.perks.filter((_, j) => j !== perkIdx) }
          : t,
      ),
    );
  const addTier = () =>
    set("sponsorTiers", [...form.sponsorTiers, { ...EMPTY_TIER }]);
  const removeTier = (i: number) =>
    set(
      "sponsorTiers",
      form.sponsorTiers.filter((_, idx) => idx !== i),
    );

  // Gallery

  const updateGalleryItem = (i: number, patch: Partial<GalleryItem>) =>
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g, idx) =>
        idx === i ? { ...g, ...patch } : g,
      ),
    }));
  const addGalleryItem = () =>
    setForm((prev) => ({
      ...prev,
      gallery: [...prev.gallery, { ...EMPTY_GALLERY_ITEM }],
    }));
  const removeGalleryItem = (i: number) =>
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, idx) => idx !== i),
    }));
  const handleGalleryFileUpload = async (i: number, file: File) => {
    const previewUrl = URL.createObjectURL(file);
    updateGalleryItem(i, { fileUrl: previewUrl });
    setGalleryUploading((prev) => ({ ...prev, [i]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) throw new Error("Upload failed");
      URL.revokeObjectURL(previewUrl);
      updateGalleryItem(i, { fileUrl: data.url });
    } catch {
      URL.revokeObjectURL(previewUrl);
      alert("Upload failed. Please try again.");
    } finally {
      setGalleryUploading((prev) => ({ ...prev, [i]: false }));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setPreviewObjectUrl(previewUrl);
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) throw new Error("Upload failed");
      set("bannerImage", data.url);
      setImagePreview(data.url);
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        setPreviewObjectUrl(null);
      }
    } catch {
      alert("Image upload failed. Please try again.");
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  useEffect(() => {
    if (!initialData) return;
    setForm((prev) => ({
      ...prev,
      metaTitle: initialData.metaTitle || prev.metaTitle,
      canonicalUrl: initialData.canonicalUrl || prev.canonicalUrl,
      metaDescription: initialData.metaDescription || prev.metaDescription,
      coreValues: initialData.coreValues?.length
        ? initialData.coreValues
        : prev.coreValues,
      highlights: initialData.highlights?.length
        ? initialData.highlights
        : prev.highlights,
      gallery: initialData.gallery?.length ? initialData.gallery : prev.gallery,
      paypalQrImage: initialData.paypalQrImage || prev.paypalQrImage,
      paypalHostedButtonId:
        initialData.paypalHostedButtonId || prev.paypalHostedButtonId,
      recap: initialData.recap
        ? { ...DEFAULT_RECAP, ...initialData.recap }
        : prev.recap,
    }));
    if (initialData.paypalQrImage) setQrPreview(initialData.paypalQrImage);
    if (initialData.tags) setTagsInput(initialData.tags.join(", "));
  }, [initialData]);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const errorList = Object.values(errors);

  const validateForm = (published: boolean) => {
    const newErrors: Record<string, string> = {};

    if (published) {
      if (!form.bannerImage)
        newErrors.bannerImage = "Banner image is required.";

      if (!form.title.trim()) newErrors.title = "Title is required.";

      if (!form.slug.trim()) newErrors.slug = "Slug is required.";

      if (!form.about.trim() || form.about === "<p></p>")
        newErrors.about = "About event is required.";

      if (!form.eventDetails.date) newErrors.date = "Date is required.";

      if (!form.eventDetails.time.trim()) newErrors.time = "Time is required.";

      if (!form.eventDetails.location.trim())
        newErrors.location = "Location is required.";

      if (!form.metaTitle.trim())
        newErrors.metaTitle = "Meta title should be 60 characters or less.";

      if (!form.metaDescription.trim())
        newErrors.metaDescription =
          "Meta description should be 160 characters or less.";

      form.faqs.forEach((faq, index) => {
        const hasQuestion = faq.question.trim() !== "";
        const hasAnswer = faq.answer.trim() !== "";

        // If either field is filled, require both
        if (hasQuestion && !hasAnswer) {
          newErrors[`faq-${index}-answer`] = "Answer is required.";
        }

        if (hasAnswer && !hasQuestion) {
          newErrors[`faq-${index}-question`] = "Question is required.";
        }
      });

      form.gallery.forEach((item, index) => {
        if (item.mediaType === "image" && !item.fileUrl) {
          newErrors[`gallery-${index}`] =
            "Upload an image or remove this item.";
        }
        if (item.mediaType === "video") {
          if (item.videoSource === "upload" && !item.fileUrl) {
            newErrors[`gallery-${index}`] =
              "Upload a video file or remove this item.";
          }
          if (item.videoSource === "external" && !item.externalUrl.trim()) {
            newErrors[`gallery-${index}`] =
              "Paste a video URL or remove this item.";
          }
        }
      });
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (published: boolean) => {
    if (!validateForm(published)) return;
    if (
      Object.values(galleryUploading).some(Boolean) ||
      uploadingImage ||
      recapUploading.hero ||
      recapUploading.story
    ) {
      alert("Please wait for uploads to finish before saving.");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      published,
      faqs: form.faqs.filter((f) => f.question.trim() || f.answer.trim()),
      sponsorTiers: form.sponsorTiers.filter((t) => t.level.trim()),
      gallery: form.gallery
        .filter((g) =>
          g.mediaType === "image"
            ? !!g.fileUrl && !g.fileUrl.startsWith("blob:")
            : g.videoSource === "upload"
              ? !!g.fileUrl && !g.fileUrl.startsWith("blob:")
              : g.externalUrl.trim(),
        )
        .map((g) => {
          if (
            g.mediaType === "video" &&
            g.videoSource === "external" &&
            g.externalUrl
          ) {
            const provider = detectProvider(g.externalUrl);
            return {
              ...g,
              provider,
              thumbnail:
                g.thumbnail || getAutoThumbnail(g.externalUrl, provider) || "",
            };
          }
          return g;
        }),
    };
    const url =
      mode === "edit" ? `/api/events/${initialData?._id}` : "/api/events";
    const method = mode === "edit" ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) router.push("/admin/events");
    else alert("Failed to save. Please try again.");
  };

  const clearError = (field: string) => {
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  return (
    <div className="space-y-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-black uppercase tracking-tight text-green-600">
          {mode === "create" ? "New Event" : "Edit Event"}
        </h2>
        <div className="flex gap-3">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            disabled={saving}
            onClick={() => handleSubmit(true)}
            className="px-5 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Publish"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          {errorList.length > 0 && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-5">
              <h3 className="mb-2 text-sm font-bold text-red-700">
                Please fix the following errors before publishing:
              </h3>

              <ul className="list-disc space-y-1 pl-5 text-sm text-red-600">
                {errorList.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}
          {/* <div className="border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              PayPal QR Code
            </h3>
            {qrPreview && (
              <div className="relative w-40 h-40 rounded-lg overflow-hidden border border-slate-200">
                <img
                  src={qrPreview}
                  alt="QR Preview"
                  className="object-cover w-full h-full"
                />
                <button
                  onClick={() => {
                    set("paypalQrImage", "");
                    setQrPreview("");
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded"
                >
                  Remove
                </button>
              </div>
            )}
            <label className="block">
              <span className="block text-xs text-slate-500 mb-1">
                Upload QR Code Image
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setQrPreview(URL.createObjectURL(file));
                  setUploadingQr(true);
                  try {
                    const qrText = await decodeQrImage(file);
                    if (qrText) {
                      const detectedId = extractHostedButtonId(qrText);
                      if (detectedId) {
                        set("paypalHostedButtonId", detectedId);
                      } else {
                        console.warn(
                          "QR decoded but no button ID pattern found:",
                          qrText,
                        );
                      }
                    } else {
                      console.warn("Could not decode QR code from image.");
                    }

                    const fd = new FormData();
                    fd.append("file", file);
                    const res = await fetch("/api/upload", {
                      method: "POST",
                      body: fd,
                    });
                    const data = await res.json();
                    if (!res.ok || !data?.url) throw new Error();
                    set("paypalQrImage", data.url);
                    setQrPreview(data.url);
                  } catch {
                    alert("QR upload failed.");
                  } finally {
                    setUploadingQr(false);
                  }
                }}
                className="block w-full text-sm text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
              />
              {uploadingQr && (
                <span className="text-xs text-slate-400 mt-1 block">
                  Uploading...
                </span>
              )}
            </label>
            <div className="mt-3">
              <label className="block text-xs text-slate-500 mb-1">
                PayPal Hosted Button ID
              </label>
              <input
                value={form.paypalHostedButtonId}
                onChange={(e) => set("paypalHostedButtonId", e.target.value)}
                placeholder="e.g. ATKQKS8R3QXX6"
                className={inputCls()}
              />
              <p className="text-xs text-slate-400 mt-1">
                {form.paypalHostedButtonId
                  ? "Auto-detected from QR code — you can edit it if it looks wrong."
                  : "Upload a QR code above to auto-fill, or enter it manually."}
              </p>
            </div>
          </div> */}

          <div className="border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Banner Image
            </h3>
            {imagePreview && (
              <div className="relative w-full h-52 rounded-lg overflow-hidden border border-slate-200">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="object-cover w-full h-full"
                />
                <button
                  onClick={() => {
                    set("bannerImage", "");
                    clearError("bannerImage");
                    setImagePreview("");
                    if (previewObjectUrl) {
                      URL.revokeObjectURL(previewObjectUrl);
                      setPreviewObjectUrl(null);
                    }
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded"
                >
                  Remove
                </button>
              </div>
            )}
            <label className={"block"}>
              <span className={"block text-xs text-slate-500 mb-1"}>
                Upload Banner
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-sm text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
              />
              {uploadingImage && (
                <span className="text-xs text-slate-400 mt-1 block">
                  Uploading...
                </span>
              )}
            </label>

            {errors.bannerImage && (
              <p className="mt-1 text-xs text-red-500">{errors.bannerImage}</p>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Core Details
            </h3>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Event Title *
              </label>

              <input
                value={form.title}
                onChange={(e) => {
                  handleTitleChange(e.target.value);
                  clearError("title");
                }}
                placeholder="Walk/Run for Autism Awareness"
                className={inputCls(!!errors.title)}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Slug *
              </label>
              <input
                value={form.slug}
                onChange={(e) => {
                  set("slug", e.target.value);
                  clearError("slug");
                }}
                placeholder="walk-run-autism-awareness-2026"
                className={inputCls(!form.slug) + " font-mono text-slate-600"}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Subtitle
              </label>
              <input
                value={form.subtitle}
                onChange={(e) => {
                  set("subtitle", e.target.value);
                  clearError("subtitle");
                }}
                placeholder="One Mile. One Community. Endless Possibilities."
                className={inputCls(!!errors.subtitle)}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Tags <span className="text-slate-400">(comma separated)</span>
              </label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                onBlur={(e) =>
                  set(
                    "tags",
                    e.target.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  )
                }
                placeholder="fitness, adaptive, strength"
                className={inputCls()}
              />
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-green-50 text-green-700 text-xs px-2 py-1 rounded-full font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
                  Event Recap Section
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Hero banner and story block shown at the top of the event
                  page, linking to the dedicated gallery.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRecapField("enabled", !form.recap.enabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.recap.enabled ? "bg-green-600" : "bg-slate-300"}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.recap.enabled ? "translate-x-6" : "translate-x-1"}`}
                  />
                </button>
                <span className="text-xs font-medium text-slate-600">
                  {form.recap.enabled ? "Visible" : "Hidden"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Recap Label
                </label>
                <input
                  value={form.recap.badge}
                  onChange={(e) => setRecapField("badge", e.target.value)}
                  placeholder="Event Recap"
                  className={inputCls()}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Tagline
                </label>
                <input
                  value={form.recap.tagline}
                  onChange={(e) => setRecapField("tagline", e.target.value)}
                  placeholder="Every Step. Every Ability. One Community."
                  className={inputCls()}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs text-slate-500">
                  Featured Hero Photo
                </label>
                {form.recap.heroImage && (
                  <div className="relative w-full h-32 rounded-lg overflow-hidden border border-slate-200">
                    <img
                      src={form.recap.heroImage}
                      alt={form.recap.heroImageAlt || "Recap hero preview"}
                      className="object-cover w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => setRecapField("heroImage", "")}
                      className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleRecapImageUpload("hero", file);
                  }}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
                />
                {recapUploading.hero && (
                  <span className="text-xs text-slate-400 block">
                    Uploading...
                  </span>
                )}
                <input
                  value={form.recap.heroImageAlt}
                  onChange={(e) =>
                    setRecapField("heroImageAlt", e.target.value)
                  }
                  placeholder="Hero photo alt text..."
                  className={inputCls()}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-slate-500">
                  Supporting Story Photo
                </label>
                {form.recap.storyImage && (
                  <div className="relative w-full h-32 rounded-lg overflow-hidden border border-slate-200">
                    <img
                      src={form.recap.storyImage}
                      alt={form.recap.storyImageAlt || "Recap story preview"}
                      className="object-cover w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => setRecapField("storyImage", "")}
                      className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleRecapImageUpload("story", file);
                  }}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
                />
                {recapUploading.story && (
                  <span className="text-xs text-slate-400 block">
                    Uploading...
                  </span>
                )}
                <input
                  value={form.recap.storyImageAlt}
                  onChange={(e) =>
                    setRecapField("storyImageAlt", e.target.value)
                  }
                  placeholder="Story photo alt text..."
                  className={inputCls()}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Story Headline
              </label>
              <input
                value={form.recap.storyTitle}
                onChange={(e) => setRecapField("storyTitle", e.target.value)}
                placeholder="More Than a Walk. A Movement for Inclusion."
                className={inputCls()}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Story Summary
              </label>
              <textarea
                rows={3}
                value={form.recap.storyBody}
                onChange={(e) => setRecapField("storyBody", e.target.value)}
                placeholder="Our Walk & Run for Autism Awareness brought together families, community members and local exhibitors..."
                className={inputCls() + " resize-none"}
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Event Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={form.eventDetails.date}
                  onChange={(e) => {
                    setDetail("date", e.target.value);
                    clearError("date");
                  }}
                  className={inputCls(!!errors.date)}
                />
                {form.eventDetails.date && (
                  <p className="text-xs text-slate-400 mt-1">
                    {formatDisplayDate(form.eventDetails.date)}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Time
                </label>
                <input
                  value={form.eventDetails.time}
                  onChange={(e) => {
                    setDetail("time", e.target.value);
                    clearError("time");
                  }}
                  placeholder="10:00 AM – 4:00 PM"
                  className={inputCls(!!errors.time)}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Location
                </label>
                <input
                  value={form.eventDetails.location}
                  onChange={(e) => {
                    setDetail("location", e.target.value);
                    clearError("location");
                  }}
                  placeholder="De Benedetti Park, Lodi, CA 95240"
                  className={inputCls(!!errors.location)}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Distance / Format
                </label>
                <input
                  value={form.eventDetails.distance}
                  onChange={(e) => setDetail("distance", e.target.value)}
                  placeholder="1 Mile Walk / Run"
                  className={inputCls()}
                />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              About the Event
            </h3>
            <RichTextEditor
              value={form.about}
              onChange={(v) => {
                set("about", v);
                clearError("about");
              }}
            />
            {errors.about && (
              <p className="mt-1 text-xs text-red-500">{errors.about}</p>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Core Values
            </h3>
            <p className="text-xs text-slate-400">
              Select core values to display on the event page.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CORE_VALUES.map((opt) => {
                const active = form.coreValues.some(
                  (v) => v.icon.toLowerCase() === opt.icon.toLowerCase(),
                );
                return (
                  <button
                    key={opt.icon}
                    type="button"
                    onClick={() => toggleCoreValues(opt)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      active
                        ? "bg-green-50 border-green-500 text-green-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-slate-300"}`}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {form.coreValues.length > 0 && (
              <p className="text-xs text-slate-500">
                Selected: {form.coreValues.map((h) => h.label).join(", ")}
              </p>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Event Highlights
            </h3>
            <p className="text-xs text-slate-400">
              Select highlights to display on the event page.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {HIGHLIGHT_OPTIONS.map((opt) => {
                const active = form.highlights.some((h) => h.icon === opt.icon);
                return (
                  <button
                    key={opt.icon}
                    type="button"
                    onClick={() => toggleHighlight(opt)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      active
                        ? "bg-green-50 border-green-500 text-green-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-slate-300"}`}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {form.highlights.length > 0 && (
              <p className="text-xs text-slate-500">
                Selected: {form.highlights.map((h) => h.label).join(", ")}
              </p>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
                Gallery
              </h3>
              <button
                type="button"
                onClick={addGalleryItem}
                className="text-sm font-semibold text-green-600 hover:text-green-700"
              >
                + Add Media
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Add photos or videos for this event's gallery. Videos can be an
              uploaded file or a link (YouTube, Instagram, TikTok, Vimeo,
              Facebook).
            </p>
            <div className="space-y-5 max-h-80 overflow-y-auto! mini-custom-scrollbar">
              {form.gallery.map((item, i) => {
                const provider = item.externalUrl
                  ? detectProvider(item.externalUrl)
                  : "";
                const embedUrl =
                  item.mediaType === "video" &&
                  item.videoSource === "external" &&
                  item.externalUrl
                    ? getEmbedUrl(item.externalUrl, provider)
                    : null;

                return (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                        Item {i + 1}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeGalleryItem(i)}
                        className="text-xs font-medium text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>

                    {/* Media type */}
                    <div className="flex gap-2">
                      {(["image", "video"] as GalleryMediaType[]).map(
                        (type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              updateGalleryItem(i, {
                                mediaType: type,
                                fileUrl: "",
                                externalUrl: "",
                              });
                              clearError(`gallery-${i}`);
                            }}
                            className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-semibold capitalize transition-colors ${
                              item.mediaType === type
                                ? "bg-green-50 border-green-500 text-green-700"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {type}
                          </button>
                        ),
                      )}
                    </div>

                    {/* Image upload */}
                    {item.mediaType === "image" && (
                      <div className="space-y-2">
                        {item.fileUrl && (
                          <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-slate-200">
                            <img
                              src={item.fileUrl}
                              alt={item.caption}
                              className="object-cover w-full h-full"
                            />
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleGalleryFileUpload(i, file);
                              clearError(`gallery-${i}`);
                            }
                          }}
                          className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
                        />
                        {galleryUploading[i] && (
                          <span className="text-xs text-slate-400 block">
                            Uploading...
                          </span>
                        )}
                      </div>
                    )}

                    {/* Video */}
                    {item.mediaType === "video" && (
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          {(["upload", "external"] as GalleryVideoSource[]).map(
                            (src) => (
                              <button
                                key={src}
                                type="button"
                                onClick={() => {
                                  updateGalleryItem(i, {
                                    videoSource: src,
                                    fileUrl: "",
                                    externalUrl: "",
                                  });
                                  clearError(`gallery-${i}`);
                                }}
                                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                  item.videoSource === src
                                    ? "bg-green-50 border-green-500 text-green-700"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {src === "upload"
                                  ? "Upload File"
                                  : "Paste Link"}
                              </button>
                            ),
                          )}
                        </div>

                        {item.videoSource === "upload" && (
                          <div className="space-y-2">
                            {item.fileUrl && (
                              <video
                                key={item.fileUrl}
                                src={item.fileUrl}
                                controls
                                className="w-full h-40 rounded-lg border border-slate-200 bg-black"
                              />
                            )}
                            <input
                              type="file"
                              accept="video/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleGalleryFileUpload(i, file);
                                  clearError(`gallery-${i}`);
                                }
                              }}
                              className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-green-50 file:text-green-700 file:font-medium hover:file:bg-green-100"
                            />
                            {galleryUploading[i] && (
                              <span className="text-xs text-slate-400 block">
                                Uploading...
                              </span>
                            )}
                          </div>
                        )}

                        {item.videoSource === "external" && (
                          <div className="space-y-2">
                            <input
                              value={item.externalUrl}
                              onChange={(e) => {
                                updateGalleryItem(i, {
                                  externalUrl: e.target.value,
                                });
                                clearError(`gallery-${i}`);
                              }}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className={inputCls()}
                            />
                            {item.externalUrl && (
                              <p className="text-xs text-slate-500">
                                Detected:{" "}
                                <span className="font-semibold">
                                  {providerLabel(provider as any) || "Link"}
                                </span>
                              </p>
                            )}
                            {embedUrl ? (
                              <div className="rounded-lg overflow-hidden border border-slate-200 bg-black aspect-video">
                                <iframe
                                  src={embedUrl}
                                  className="w-full h-full"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              </div>
                            ) : (
                              item.externalUrl && (
                                <p className="text-xs text-slate-400">
                                  No inline preview for this link — it'll show
                                  as a "Watch on{" "}
                                  {providerLabel(provider as any) || "site"}"
                                  card instead.
                                </p>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={item.category || ""}
                        onChange={(e) =>
                          updateGalleryItem(i, {
                            category: e.target.value as GalleryCategory,
                          })
                        }
                        className={inputCls()}
                      >
                        <option value="">Category (Auto / General)</option>
                        {GALLERY_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        value={item.alt || ""}
                        onChange={(e) =>
                          updateGalleryItem(i, { alt: e.target.value })
                        }
                        placeholder="Descriptive alt text (SEO/Accessibility)"
                        className={inputCls()}
                      />
                    </div>

                    <input
                      value={item.caption}
                      onChange={(e) =>
                        updateGalleryItem(i, { caption: e.target.value })
                      }
                      placeholder="Caption (optional)"
                      className={inputCls()}
                    />

                    {errors[`gallery-${i}`] && (
                      <p className="text-xs text-red-500">
                        {errors[`gallery-${i}`]}
                      </p>
                    )}
                  </div>
                );
              })}
              {form.gallery.length === 0 && (
                <p className="text-xs text-slate-400">No media added yet.</p>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
                FAQs
              </h3>
              <button
                type="button"
                onClick={addFaq}
                className="text-sm font-semibold text-green-600 hover:text-green-700"
              >
                + Add FAQ
              </button>
            </div>
            <div className="space-y-4 max-h-80 overflow-y-auto! mini-custom-scrollbar">
              {form.faqs.map((faq, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      FAQ {i + 1}
                    </p>
                    {form.faqs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFaq(i)}
                        className="text-xs font-medium text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    value={faq.question}
                    onChange={(e) => updateFaq(i, "question", e.target.value)}
                    className={inputCls(!!errors[`faq-${i}-question`])}
                  />

                  {errors[`faq-${i}-question`] && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors[`faq-${i}-question`]}
                    </p>
                  )}
                  <textarea
                    value={faq.answer}
                    onChange={(e) => updateFaq(i, "answer", e.target.value)}
                    rows={3}
                    placeholder="Answer"
                    className={inputCls(!!errors[`faq-${i}-answer`])}
                  />
                  {errors[`faq-${i}-answer`] && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors[`faq-${i}-answer`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
                Sponsor Tiers
              </h3>
              <button
                type="button"
                onClick={addTier}
                className="text-sm font-semibold text-green-600 hover:text-green-700"
              >
                + Add Tier
              </button>
            </div>
            <div className="space-y-5 max-h-80 overflow-y-auto! mini-custom-scrollbar">
              {form.sponsorTiers.map((tier, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      Tier {i + 1}
                    </p>
                    {form.sponsorTiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTier(i)}
                        className="text-xs font-medium text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Level Name
                      </label>
                      <input
                        value={tier.level}
                        onChange={(e) => updateTier(i, "level", e.target.value)}
                        placeholder="Presenting Sponsor"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Price
                      </label>
                      <input
                        value={tier.price}
                        onChange={(e) => updateTier(i, "price", e.target.value)}
                        placeholder="$2,500"
                        className={inputCls()}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Icon
                      </label>
                      <select
                        value={tier.icon}
                        onChange={(e) => updateTier(i, "icon", e.target.value)}
                        className={inputCls()}
                      >
                        <option value="crown">Crown (Presenting)</option>
                        <option value="star">Star</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() =>
                          updateTier(i, "highlight", !tier.highlight)
                        }
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${tier.highlight ? "bg-green-600" : "bg-slate-300"}`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${tier.highlight ? "translate-x-6" : "translate-x-1"}`}
                        />
                      </button>
                      <span className="text-xs text-slate-600">
                        Featured tier
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs text-slate-500">
                        Perks
                      </label>
                      <button
                        type="button"
                        onClick={() => addPerk(i)}
                        className="text-xs font-semibold text-green-600 hover:text-green-700"
                      >
                        + Add Perk
                      </button>
                    </div>
                    <div className="space-y-2">
                      {tier.perks.map((perk, j) => (
                        <div key={j} className="flex gap-2">
                          <input
                            value={perk}
                            onChange={(e) => updatePerk(i, j, e.target.value)}
                            placeholder={`Perk ${j + 1}`}
                            className={inputCls()}
                          />
                          {tier.perks.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removePerk(i, j)}
                              className="text-red-400 hover:text-red-600 text-xs px-2"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* rigght part */}
        <div className="space-y-6">
          <div className="border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              Status
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => set("published", !form.published)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.published ? "bg-green-600" : "bg-slate-300"}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.published ? "translate-x-6" : "translate-x-1"}`}
                />
              </button>
              <span className="text-sm font-medium text-slate-700">
                {form.published ? "Published" : "Draft"}
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-slate-500">
              SEO
            </h3>

            <div id="field-metaTitle">
              <label className="block text-xs text-slate-500 mb-1">
                Meta Title
              </label>
              <input
                value={form.metaTitle}
                onChange={(e) => set("metaTitle", e.target.value)}
                placeholder={form.title || "Meta title..."}
                className={inputCls(!!errors.metaTitle)}
              />
              <div className="flex justify-between items-center mt-1">
                {errors.metaTitle && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.metaTitle}
                  </p>
                )}
                <span
                  className={`text-xs ml-auto ${form.metaTitle.length > 60 ? "text-red-500 font-bold" : "text-slate-400"}`}
                >
                  {form.metaTitle.length}/60
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Canonical URL
              </label>
              <input
                value={form.canonicalUrl}
                onChange={(e) => set("canonicalUrl", e.target.value)}
                placeholder="https://primefitnessplusllc.com/events/..."
                className={inputCls()}
              />
            </div>

            <div id="field-metaDescription">
              <label className="block text-xs text-slate-500 mb-1">
                Meta Description
              </label>
              <textarea
                value={form.metaDescription}
                onChange={(e) => set("metaDescription", e.target.value)}
                rows={8}
                placeholder="Meta description..."
                className={inputCls(!!errors.metaDescription) + " resize-none"}
              />
              <div className="flex justify-between items-center mt-1">
                {errors.metaDescription && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.metaDescription}
                  </p>
                )}
                <span
                  className={`text-xs ml-auto ${form.metaDescription.length > 160 ? "text-red-500 font-bold" : "text-slate-400"}`}
                >
                  {form.metaDescription.length}/160
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              disabled={saving}
              onClick={() => handleSubmit(true)}
              className="w-full py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Publish"}
            </button>
            <button
              disabled={saving}
              onClick={() => handleSubmit(false)}
              className="w-full py-3 border border-slate-300 rounded-lg font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Save as Draft
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
