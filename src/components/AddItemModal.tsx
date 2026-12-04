"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  KeyboardEvent,
} from "react";
import Image from "next/image";
import {
  Camera,
  X,
  Loader2,
  AlertCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Check,
  Users,
} from "lucide-react";
import imageCompression from "browser-image-compression";
import { createClient } from "@/utils/supabase/client";
import {
  type FormError,
  type ValidEnumCategory,
  VALID_ENUM_CATEGORIES,
  isValidCategory,
  resolveSessionError,
  resolveStorageError,
  resolveDatabaseError,
} from "@/utils/upload-errors";
import { extractDominantColor } from "@/utils/color-thief";
import { ALLOWED_ITEM_TAGS } from "@/app/items/constants";
import { shareItemsToCircle } from "@/app/sharedrobe/actions";
import type { UserSizes } from "@/app/sharedrobe/constants";
import { cn } from "@/utils/cn";

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userSizes?: UserSizes | null;
  circles?: Array<{ id: string; name: string }>;
}

/**
 * Category options adhering strictly to the PostgreSQL enum `item_category` values:
 * Tops, Bottoms, Dresses, Outerwear, Shoes, Bags, Accessories.
 */
const CATEGORY_OPTIONS: {
  value: ValidEnumCategory;
  label: string;
  hint: string;
}[] = [
  { value: "Tops", label: "Tops", hint: "Shirts, blouses, knitwear, tees" },
  { value: "Bottoms", label: "Bottoms", hint: "Jeans, trousers, skirts, shorts" },
  { value: "Dresses", label: "Dresses", hint: "Midi, maxi, cocktail, jumpsuits" },
  { value: "Outerwear", label: "Outerwear", hint: "Coats, jackets, blazers, vests" },
  { value: "Shoes", label: "Shoes", hint: "Boots, sneakers, heels, flats" },
  { value: "Bags", label: "Bags", hint: "Totes, shoulder bags, clutches" },
  { value: "Accessories", label: "Accessories", hint: "Jewelry, scarves, belts, hats" },
];

const QUICK_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "One Size"] as const;

export interface DraftItem {
  id: string;
  file: File | null;
  previewUrl: string;
  existingImageUrl?: string | null;
  title: string;
  category: ValidEnumCategory;
  tags: string[];
  isSharable: boolean;
  size?: string;
  detectedColor?: string;
  colorFamily?: string;
}

type UploadStep = "idle" | "uploading_storage" | "saving_db";

function createDraftId(prefix: string, index = 0): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random()
    .toString(36)
    .substring(2, 7)}`;
}

function createUniqueStorageSuffix(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function capitalizeWord(value: string): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function resolveUserSizeForCategory(
  category: ValidEnumCategory | undefined,
  userSizes?: UserSizes | null
): string | null {
  if (!category || !userSizes) return null;
  if (
    category === "Tops" ||
    category === "Dresses" ||
    category === "Outerwear"
  ) {
    return userSizes.top_size?.trim() || null;
  }
  if (category === "Bottoms") {
    return userSizes.bottom_size?.trim() || null;
  }
  if (category === "Shoes") {
    return userSizes.shoe_size?.trim() || null;
  }
  return null;
}

export default function AddItemModal({
  isOpen,
  onClose,
  onSuccess,
  userSizes = null,
  circles = [],
}: AddItemModalProps) {
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const [uploadStep, setUploadStep] = useState<UploadStep>("idle");
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [formError, setFormError] = useState<FormError | null>(null);

  // Default / Sticky state
  const [defaultCategory, setDefaultCategory] = useState<ValidEnumCategory>(
    VALID_ENUM_CATEGORIES[0]
  );
  const [defaultTags, setDefaultTags] = useState<string[]>([]);
  const [defaultTitle, setDefaultTitle] = useState("");
  const [defaultIsSharable, setDefaultIsSharable] = useState(true);

  // Tag input & circle quick-drop selection
  const [tagInput, setTagInput] = useState("");
  const [selectedCircleIds, setSelectedCircleIds] = useState<string[]>([]);

  // Touch gesture support for swipeable cards
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = useMemo(() => createClient(), []);

  const isSubmitting = uploadStep !== "idle";
  const currentDraft = drafts[activeIndex] || null;

  const suggestedUserSize = useMemo(
    () => resolveUserSizeForCategory(currentDraft?.category, userSizes),
    [currentDraft?.category, userSizes]
  );

  const autoTitleSuggestion = useMemo(() => {
    if (!currentDraft) return null;
    if (currentDraft.title.trim()) return null;
    if (!currentDraft.colorFamily) return null;
    return `${capitalizeWord(currentDraft.colorFamily)} ${currentDraft.category}`;
  }, [currentDraft]);

  const resetForm = useCallback(() => {
    drafts.forEach((d) => {
      if (d.file && d.previewUrl) {
        URL.revokeObjectURL(d.previewUrl);
      }
    });
    setDrafts([]);
    setActiveIndex(0);
    setFormError(null);
    setUploadStep("idle");
    setUploadProgress(null);
    setTagInput("");
    setSelectedCircleIds([]);
  }, [drafts]);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  }, [isSubmitting, resetForm, onClose]);

  // Initialize from duplicate state or sticky defaults when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      // 1. Check for Duplicate Item payload
      try {
        const duplicateRaw = localStorage.getItem("sharedrobe_duplicate_item");
        if (duplicateRaw) {
          const dup = JSON.parse(duplicateRaw);
          localStorage.removeItem("sharedrobe_duplicate_item");

          const targetCategory = (
            isValidCategory(dup.category)
              ? dup.category
              : VALID_ENUM_CATEGORIES[0]
          ) as ValidEnumCategory;
          const targetTags = Array.isArray(dup.tags) ? dup.tags : [];
          const targetTitle = typeof dup.title === "string" ? dup.title : "";
          const targetSharable = dup.is_sharable !== false;

          setDefaultCategory(targetCategory);
          setDefaultTags(targetTags);
          setDefaultTitle(targetTitle);
          setDefaultIsSharable(targetSharable);

          if (dup.imageUrl) {
            const dupDraft: DraftItem = {
              id: createDraftId("dup"),
              file: null,
              previewUrl: dup.imageUrl,
              existingImageUrl: dup.imageUrl,
              title: targetTitle || "Duplicate Garment",
              category: targetCategory,
              tags: targetTags,
              isSharable: targetSharable,
              size: typeof dup.size === "string" ? dup.size : "",
            };
            setDrafts([dupDraft]);
            setActiveIndex(0);
            return;
          } else {
            setDrafts([]);
            setActiveIndex(0);
            return;
          }
        }
      } catch (e) {
        console.warn("Could not parse duplicate item from localStorage:", e);
      }

      // 2. Check for Sticky Defaults if no duplicate payload was found
      try {
        const stickyRaw = localStorage.getItem("sharedrobe_sticky_defaults");
        if (stickyRaw) {
          const sticky = JSON.parse(stickyRaw);
          if (sticky.category && isValidCategory(sticky.category)) {
            setDefaultCategory(sticky.category);
          }
          if (Array.isArray(sticky.tags)) {
            setDefaultTags(sticky.tags);
          }
        }
      } catch (e) {
        console.warn("Could not parse sticky defaults from localStorage:", e);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isOpen]);

  // Escape key dismissal when not uploading
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSubmitting, handleClose]);

  if (!isOpen) return null;

  const activeCategoryHint = CATEGORY_OPTIONS.find(
    (opt) => opt.value === (currentDraft?.category || defaultCategory)
  )?.hint;

  // Multi-file selection handler with client-side compression
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setFormError(null);
    setIsCompressing(true);

    const newDrafts: DraftItem[] = [];
    for (let i = 0; i < selectedFiles.length; i++) {
      const rawFile = selectedFiles[i];
      let compressed = rawFile;
      try {
        const options = {
          maxSizeMB: 0.8,
          maxWidthOrHeight: 1200,
          useWebWorker: true,
        };
        compressed = await imageCompression(rawFile, options);
      } catch {
        compressed = rawFile;
      }

      const previewUrl = URL.createObjectURL(compressed);

      let detectedColor: string | undefined;
      let colorFamily: string | undefined;
      try {
        const colorResult = await extractDominantColor(compressed);
        if (colorResult?.hex) {
          detectedColor = colorResult.hex;
          colorFamily = colorResult.colorFamily;
        }
      } catch (colorErr) {
        console.warn("Could not extract dominant color:", colorErr);
      }

      const initialTags = [...defaultTags];
      if (
        colorFamily &&
        !initialTags.some((t) => t.toLowerCase() === colorFamily.toLowerCase())
      ) {
        initialTags.push(colorFamily);
      }

      newDrafts.push({
        id: createDraftId("draft", i),
        file: compressed,
        previewUrl,
        existingImageUrl: null,
        title:
          newDrafts.length === 0 && drafts.length === 0 && defaultTitle
            ? defaultTitle
            : "",
        category: defaultCategory,
        tags: initialTags,
        isSharable: defaultIsSharable,
        size: "",
        detectedColor,
        colorFamily,
      });
    }

    setDrafts((prev) => [...prev, ...newDrafts]);
    setIsCompressing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Helper to update fields on the current active draft
  const updateCurrentDraft = (fields: Partial<DraftItem>) => {
    if (!currentDraft) return;
    setDrafts((prev) =>
      prev.map((d, idx) => (idx === activeIndex ? { ...d, ...fields } : d))
    );
  };

  // Tag addition for current draft
  const handleKeyDownTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const cleanTag = tagInput.trim().toLowerCase().replace(/^#/, "");
      if (
        cleanTag &&
        currentDraft &&
        !currentDraft.tags.some((t) => t.toLowerCase() === cleanTag)
      ) {
        updateCurrentDraft({ tags: [...currentDraft.tags, cleanTag] });
      }
      setTagInput("");
    }
  };

  const toggleVibeTag = (vibeTag: string) => {
    if (!currentDraft || isSubmitting) return;
    const exists = currentDraft.tags.some(
      (t) => t.toLowerCase() === vibeTag.toLowerCase()
    );
    if (exists) {
      updateCurrentDraft({
        tags: currentDraft.tags.filter(
          (t) => t.toLowerCase() !== vibeTag.toLowerCase()
        ),
      });
    } else {
      updateCurrentDraft({ tags: [...currentDraft.tags, vibeTag] });
    }
  };

  const removeTagFromCurrentDraft = (tagToRemove: string) => {
    if (!currentDraft) return;
    updateCurrentDraft({
      tags: currentDraft.tags.filter((t) => t !== tagToRemove),
    });
  };

  const toggleCircleSelection = (circleId: string) => {
    if (isSubmitting) return;
    setSelectedCircleIds((prev) =>
      prev.includes(circleId)
        ? prev.filter((id) => id !== circleId)
        : [...prev, circleId]
    );
  };

  // Remove a draft from the in-memory array
  const handleRemoveDraft = (indexToRemove: number) => {
    const draftToRemove = drafts[indexToRemove];
    if (draftToRemove?.file && draftToRemove.previewUrl) {
      URL.revokeObjectURL(draftToRemove.previewUrl);
    }

    setDrafts((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      if (activeIndex >= updated.length) {
        setActiveIndex(Math.max(0, updated.length - 1));
      }
      return updated;
    });
  };

  // Touch handlers for swipeable card iteration
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;

    if (diff > 50 && activeIndex < drafts.length - 1) {
      setActiveIndex(activeIndex + 1);
    } else if (diff < -50 && activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    }
    setTouchStartX(null);
  };

  // Final Submit Handler: Uploads all in-memory drafts to storage and database
  const handleUploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (drafts.length === 0) {
      setFormError({
        type: "no_file",
        message:
          "Please select at least one garment photo before uploading.",
      });
      return;
    }

    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i];
      if (!d.title || !d.title.trim()) {
        setActiveIndex(i);
        setFormError({
          type: "no_title",
          message: `Please enter a name for garment #${i + 1} (${d.category}).`,
        });
        return;
      }
      if (!isValidCategory(d.category)) {
        setActiveIndex(i);
        setFormError({
          type: "enum_violation",
          message: `Invalid clothing category for garment #${i + 1}.`,
        });
        return;
      }
    }

    try {
      setUploadStep("uploading_storage");
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      const sessionError = resolveSessionError(user, authError);
      if (sessionError || !user) {
        setFormError(sessionError);
        setUploadStep("idle");
        return;
      }

      const userId = user.id;
      const insertedIds: string[] = [];

      for (let i = 0; i < drafts.length; i++) {
        const d = drafts[i];
        setUploadProgress({ current: i + 1, total: drafts.length });

        let finalImageUrl = d.existingImageUrl || "";

        if (d.file) {
          const fileExt = d.file.name.split(".").pop() || "jpg";
          const uniqueSuffix = createUniqueStorageSuffix();
          const fileName = `${uniqueSuffix}.${fileExt}`;
          const filePath = `${userId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from("wardrobe")
            .upload(filePath, d.file, {
              cacheControl: "3600",
              upsert: false,
            });

          if (uploadError) {
            const storageError = resolveStorageError(uploadError);
            setFormError(storageError);
            setUploadStep("idle");
            return;
          }

          const {
            data: { publicUrl },
          } = supabase.storage.from("wardrobe").getPublicUrl(filePath);
          finalImageUrl = publicUrl;
        }

        // Insert garment record with plural Postgres enum `item_category`
        setUploadStep("saving_db");
        const { data: insertedRow, error: dbError } = await supabase
          .from("items")
          .insert({
            title: d.title.trim(),
            category: d.category,
            tags: d.tags,
            image_url: finalImageUrl,
            owner_id: userId,
            is_sharable: d.isSharable,
            size: d.size?.trim() || null,
            detected_color: d.detectedColor || null,
          })
          .select("id")
          .single();

        if (dbError) {
          const databaseError = resolveDatabaseError(dbError);
          setFormError(databaseError);
          setUploadStep("idle");
          return;
        }

        if (insertedRow?.id) {
          insertedIds.push(insertedRow.id);
        }
      }

      if (selectedCircleIds.length > 0 && insertedIds.length > 0) {
        try {
          await Promise.all(
            selectedCircleIds.map((cid) => shareItemsToCircle(insertedIds, cid))
          );
        } catch (circleDropErr) {
          console.warn(
            "Direct circle drop encountered a non-fatal warning:",
            circleDropErr
          );
        }
      }

      // Sticky Defaults: Save last uploaded category and tags to localStorage
      const lastDraft = drafts[drafts.length - 1];
      if (lastDraft) {
        try {
          localStorage.setItem(
            "sharedrobe_sticky_defaults",
            JSON.stringify({
              category: lastDraft.category,
              tags: lastDraft.tags,
            })
          );
        } catch (storageErr) {
          console.warn("Could not persist sticky defaults:", storageErr);
        }
      }

      resetForm();
      onSuccess();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during bulk garment upload.";
      setFormError({
        type: "generic",
        message,
      });
      setUploadStep("idle");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-t-[30px] border border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.22)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-6 sm:zoom-in-95"
      >
        {/* Mobile Drag Handle Pill */}
        <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-sd-border-strong sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-sd-border pb-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
              Add to Wardrobe
            </span>
            <h2
              id="add-item-modal-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight text-sd-ink"
            >
              {drafts.length > 1
                ? `Add ${drafts.length} Garments`
                : "Add to Closet"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition-colors hover:bg-sd-subtle hover:text-sd-ink active:scale-95 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error Boundary Notification */}
        {formError && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft p-3.5 text-xs text-sd-accent-fg shadow-2xs">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-sd-accent" />
            <div className="flex-1">
              <p className="font-semibold">{formError.message}</p>
            </div>
          </div>
        )}

        {/* Hidden Multi-file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageSelect}
          className="hidden"
          disabled={isSubmitting || isCompressing}
        />

        {/* STATE 1: Empty Drafts (Initial File Picker) */}
        {drafts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-6 text-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressing}
              className="flex w-full flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-sd-border-strong bg-sd-surface p-8 text-center shadow-card transition-colors hover:border-sd-accent hover:bg-sd-accent-soft/20 active:scale-98"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent shadow-2xs">
                {isCompressing ? (
                  <Loader2 size={24} className="animate-spin" />
                ) : (
                  <Camera size={26} />
                )}
              </div>
              <p className="mt-4 font-display text-base font-bold text-sd-ink">
                {isCompressing
                  ? "Optimizing photos..."
                  : "Tap to select photos"}
              </p>
              <p className="mt-1 max-w-xs text-xs text-sd-ink-muted">
                Select one or multiple photos from your camera roll. Everything
                stays safely in memory until you hit submit.
              </p>
            </button>

            {defaultTags.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-sd-ink-muted">
                <Sparkles size={12} className="text-sd-accent" />
                <span>Sticky defaults active ({defaultCategory})</span>
              </div>
            )}
          </div>
        ) : (
          /* STATE 2: Swipeable Multi-Item Editor */
          <div className="flex flex-col gap-4 py-4">
            {/* Top Navigation & Thumbnail Strip */}
            <div className="flex items-center justify-between border-b border-sd-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-sd-ink">
                  Item {activeIndex + 1} of {drafts.length}
                </span>
                <span className="rounded-lg bg-sd-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-sd-accent-fg">
                  {currentDraft?.category}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[36px] items-center gap-1 rounded-xl border border-sd-border bg-sd-surface px-3 py-1.5 text-xs font-bold text-sd-ink shadow-2xs transition hover:border-sd-border-strong hover:bg-sd-subtle active:scale-95"
                >
                  <Plus size={12} />
                  <span>Add More</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveDraft(activeIndex)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-sd-accent/30 bg-sd-accent-soft text-sd-accent transition hover:bg-sd-accent/15 active:scale-95"
                  title="Remove this draft"
                  aria-label="Remove this draft"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Thumbnail Pills Carousel Strip */}
            {drafts.length > 1 && (
              <div className="hide-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                {drafts.map((d, idx) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      idx === activeIndex
                        ? "scale-105 border-sd-accent shadow-card"
                        : "border-sd-border opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={d.previewUrl}
                      alt={`Draft ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Swipeable Item Card */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative flex flex-col gap-4 rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card"
            >
              {/* Desktop / Prev / Next Chevrons */}
              {drafts.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveIndex(activeIndex - 1)}
                    className="pointer-events-auto absolute top-28 left-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-sd-ink/80 text-white shadow-editorial backdrop-blur-xs transition hover:bg-sd-ink disabled:opacity-0"
                    aria-label="Previous garment"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex === drafts.length - 1}
                    onClick={() => setActiveIndex(activeIndex + 1)}
                    className="pointer-events-auto absolute top-28 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-sd-ink/80 text-white shadow-editorial backdrop-blur-xs transition hover:bg-sd-ink disabled:opacity-0"
                    aria-label="Next garment"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}

              {/* Image Preview Container */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-sd-border bg-sd-subtle">
                {currentDraft?.previewUrl && (
                  <Image
                    src={currentDraft.previewUrl}
                    alt={currentDraft.title || "Garment preview"}
                    fill
                    unoptimized
                    className="object-contain"
                  />
                )}
                {currentDraft?.existingImageUrl && (
                  <span className="absolute bottom-2 left-2 rounded-lg bg-sd-ink/85 px-2.5 py-1 font-mono text-[9px] font-bold text-white backdrop-blur-xs">
                    Existing Photo
                  </span>
                )}
              </div>

              {/* Garment Title Input + Auto-Title Suggestion */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Item Title <span className="text-sd-accent">*</span>
                  </label>
                  {autoTitleSuggestion && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        updateCurrentDraft({ title: autoTitleSuggestion })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-sd-accent/35 bg-sd-accent-soft px-2 py-0.5 text-[10px] font-bold text-sd-accent-fg transition hover:bg-sd-accent/15 active:scale-95"
                    >
                      <Sparkles size={10} />
                      <span>Use &ldquo;{autoTitleSuggestion}&rdquo;</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={currentDraft?.title || ""}
                  onChange={(e) =>
                    updateCurrentDraft({ title: e.target.value })
                  }
                  placeholder="e.g., Oversized Linen Blazer"
                  className="min-h-[44px] w-full rounded-xl border border-sd-border-strong bg-sd-subtle px-3.5 py-2.5 text-sm font-semibold text-sd-ink placeholder:text-sd-ink-muted/60 focus:border-sd-primary focus:bg-sd-surface focus:outline-hidden"
                  disabled={isSubmitting}
                />
              </div>

              {/* Visual Category Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Category <span className="text-sd-accent">*</span>
                  </label>
                  {activeCategoryHint && (
                    <span className="truncate text-[10px] font-medium text-sd-ink-muted">
                      {activeCategoryHint}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_OPTIONS.map((opt) => {
                    const isSelected =
                      (currentDraft?.category || defaultCategory) === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          updateCurrentDraft({ category: opt.value })
                        }
                        className={cn(
                          "min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-50",
                          isSelected
                            ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-subtle text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Garment Size Input (Optional) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Size
                  </label>
                  <span className="text-[10px] font-medium text-sd-ink-muted">
                    Optional
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pb-0.5">
                  {suggestedUserSize && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        updateCurrentDraft({ size: suggestedUserSize })
                      }
                      className={cn(
                        "inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition active:scale-95",
                        currentDraft?.size === suggestedUserSize
                          ? "border-sd-accent bg-sd-accent text-white shadow-2xs"
                          : "border-sd-accent/40 bg-sd-accent-soft text-sd-accent-fg hover:bg-sd-accent/15"
                      )}
                    >
                      <Sparkles size={10} />
                      <span>Use My Size ({suggestedUserSize})</span>
                    </button>
                  )}
                  {QUICK_SIZE_OPTIONS.map((sz) => {
                    const isSelected = currentDraft?.size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          updateCurrentDraft({ size: isSelected ? "" : sz })
                        }
                        className={cn(
                          "min-h-[30px] rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-2xs"
                            : "border-sd-border bg-sd-subtle text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={currentDraft?.size || ""}
                  onChange={(e) =>
                    updateCurrentDraft({ size: e.target.value })
                  }
                  placeholder="e.g., S, M, L, 28, US 8"
                  className="min-h-[44px] w-full rounded-xl border border-sd-border-strong bg-sd-subtle px-3.5 py-2.5 text-sm font-semibold text-sd-ink placeholder:text-sd-ink-muted/60 focus:border-sd-primary focus:bg-sd-surface focus:outline-hidden"
                  disabled={isSubmitting}
                />
              </div>

              {/* Tags Input & Quick Vibe Tag Chips */}
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-sd-ink-muted">
                  Tags &amp; Vibe
                </label>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {ALLOWED_ITEM_TAGS.map((vibe) => {
                    const isSelected = Boolean(
                      currentDraft?.tags.some(
                        (t) => t.toLowerCase() === vibe.toLowerCase()
                      )
                    );
                    return (
                      <button
                        key={vibe}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => toggleVibeTag(vibe)}
                        className={cn(
                          "min-h-[30px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-2xs"
                            : "border-sd-border bg-sd-subtle text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        #{vibe}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleKeyDownTag}
                  placeholder="Custom tag (Press Enter or comma)"
                  className="min-h-[44px] w-full rounded-xl border border-sd-border-strong bg-sd-subtle px-3.5 py-2.5 text-sm font-semibold text-sd-ink placeholder:text-sd-ink-muted/60 focus:border-sd-primary focus:bg-sd-surface focus:outline-hidden"
                  disabled={isSubmitting}
                />
                {currentDraft?.tags && currentDraft.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {currentDraft.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded-lg border border-sd-border bg-sd-subtle px-2.5 py-1 text-[11px] font-bold text-sd-ink"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => removeTagFromCurrentDraft(t)}
                          className="text-sd-ink-muted transition hover:text-sd-accent"
                          aria-label={`Remove tag ${t}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Auto-extracted Color Swatch */}
                {currentDraft?.detectedColor && (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-sd-accent/30 bg-sd-accent-soft px-3 py-2 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border border-sd-ink/20 shadow-xs"
                        style={{ backgroundColor: currentDraft.detectedColor }}
                      />
                      <span className="text-[11px] font-bold text-sd-ink">
                        Color Auto-Detected:{" "}
                        <span className="font-extrabold capitalize text-sd-accent">
                          {currentDraft.colorFamily || "Custom"}
                        </span>
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-medium text-sd-ink-muted">
                      {currentDraft.detectedColor}
                    </span>
                  </div>
                )}
              </div>

              {/* Shareable in Circles Toggle */}
              <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-sd-border bg-sd-subtle p-3.5">
                <div>
                  <p className="text-xs font-bold text-sd-ink">
                    Shareable in Circles
                  </p>
                  <p className="text-[11px] text-sd-ink-muted">
                    Allow circle besties to discover and borrow this piece
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={currentDraft?.isSharable ?? true}
                  onChange={(e) =>
                    updateCurrentDraft({ isSharable: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-sd-accent"
                  disabled={isSubmitting}
                />
              </label>

              {/* Optional Direct Circle Drop Selector */}
              {circles && circles.length > 0 && (
                <div className="space-y-1.5 rounded-2xl border border-sd-border bg-sd-subtle/75 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink">
                      <Users size={12} className="text-sd-accent" />
                      Drop directly to circles
                    </span>
                    <span className="text-[10px] font-medium text-sd-ink-muted">
                      {selectedCircleIds.length > 0
                        ? `${selectedCircleIds.length} selected`
                        : "Optional"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {circles.map((circle) => {
                      const isSelected = selectedCircleIds.includes(circle.id);
                      return (
                        <button
                          key={circle.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => toggleCircleSelection(circle.id)}
                          className={cn(
                            "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition active:scale-95",
                            isSelected
                              ? "border-sd-accent bg-sd-accent text-white shadow-2xs"
                              : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                          )}
                        >
                          {isSelected && <Check size={12} strokeWidth={3} />}
                          <span>{circle.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Upload All Action Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleUploadAll}
                disabled={isSubmitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary py-3.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>
                      {uploadStep === "uploading_storage"
                        ? `Uploading ${uploadProgress?.current || 1} of ${uploadProgress?.total || drafts.length}...`
                        : "Saving to closet..."}
                    </span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>
                      Upload All ({drafts.length}{" "}
                      {drafts.length === 1 ? "Piece" : "Pieces"})
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
