"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Grid2X2,
  Grid3X3,
  SlidersHorizontal,
  Check,
  X,
  RotateCcw,
  Sparkles,
  Tag,
  Palette,
  SunMedium,
  Briefcase,
  Layers,
} from "lucide-react";
import { cn } from "@/utils/cn";
import {
  type SortOption,
  type CategoryFilterOption,
  type ColorFilterOption,
  type OccasionFilterOption,
  type SeasonFilterOption,
  type TagFilterOption,
  type StatusFilterOption,
  type GarmentFilterState,
  DEFAULT_GARMENT_FILTERS,
  SORT_LABELS,
  CATEGORY_LABELS,
  COLOR_OPTIONS,
  OCCASION_OPTIONS,
  SEASON_OPTIONS,
  STATUS_LABELS,
} from "@/utils/garment-filters";
import { ALLOWED_ITEM_TAGS } from "@/app/items/constants";
import type { UserSizes } from "@/app/sharedrobe/constants";

export type GridColumns = 2 | 3;
export type {
  SortOption,
  CategoryFilterOption,
  ColorFilterOption,
  OccasionFilterOption,
  SeasonFilterOption,
  TagFilterOption,
  StatusFilterOption,
  GarmentFilterState,
  UserSizes,
};
export { SORT_LABELS, STATUS_LABELS, CATEGORY_LABELS, COLOR_OPTIONS, OCCASION_OPTIONS, SEASON_OPTIONS };

export interface FeedControlsProps {
  storageKey: string; // e.g. "sharedrobe_grid_mydrobe" or "sharedrobe_grid_circle"
  gridCols: GridColumns;
  onGridChange: (cols: GridColumns) => void;

  // Unified filter state
  filters?: GarmentFilterState;
  onFiltersChange?: (filters: GarmentFilterState) => void;

  // My Size Only toggle
  mySizeOnly?: boolean;
  onMySizeOnlyChange?: (active: boolean) => void;
  userSizes?: UserSizes | null;

  // Granular props (backward compatibility)
  sortBy?: SortOption;
  onSortChange?: (sort: SortOption) => void;
  categoryFilter?: CategoryFilterOption;
  onCategoryFilterChange?: (cat: CategoryFilterOption) => void;
  colorFilter?: ColorFilterOption;
  onColorFilterChange?: (color: ColorFilterOption) => void;
  occasionFilter?: OccasionFilterOption;
  onOccasionFilterChange?: (occ: OccasionFilterOption) => void;
  seasonFilter?: SeasonFilterOption;
  onSeasonFilterChange?: (season: SeasonFilterOption) => void;
  tagFilter?: TagFilterOption;
  onTagFilterChange?: (tag: TagFilterOption) => void;
  statusFilter?: StatusFilterOption;
  onStatusFilterChange?: (filter: StatusFilterOption) => void;

  totalCount?: number;
  filteredCount?: number;
  className?: string;
}

function FeedControls({
  storageKey,
  gridCols,
  onGridChange,
  filters: unifiedFilters,
  onFiltersChange,
  mySizeOnly: propMySizeOnly,
  onMySizeOnlyChange,
  userSizes,
  sortBy: propSortBy,
  onSortChange,
  categoryFilter: propCategory,
  onCategoryFilterChange,
  colorFilter: propColor,
  onColorFilterChange,
  occasionFilter: propOccasion,
  onOccasionFilterChange,
  seasonFilter: propSeason,
  onSeasonFilterChange,
  tagFilter: propTag,
  onTagFilterChange,
  statusFilter: propStatus,
  onStatusFilterChange,
  totalCount,
  filteredCount,
  className,
}: FeedControlsProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Active filter state resolver
  const activeSort = unifiedFilters?.sortBy ?? propSortBy ?? "recent";
  const activeCategory = unifiedFilters?.category ?? propCategory ?? "all";
  const activeColor = unifiedFilters?.color ?? propColor ?? "all";
  const activeOccasion = unifiedFilters?.occasion ?? propOccasion ?? "all";
  const activeSeason = unifiedFilters?.season ?? propSeason ?? "all";
  const activeTag = unifiedFilters?.tag ?? propTag ?? "all";
  const activeStatus = unifiedFilters?.status ?? propStatus ?? "all";
  const activeMySizeOnly = unifiedFilters?.mySizeOnly ?? propMySizeOnly ?? false;

  const userSizesSummary = [
    userSizes?.top_size ? `Top: ${userSizes.top_size}` : null,
    userSizes?.bottom_size ? `Btm: ${userSizes.bottom_size}` : null,
    userSizes?.shoe_size ? `Shoe: ${userSizes.shoe_size}` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  const handleMySizeToggle = useCallback(
    (nextVal: boolean) => {
      if (onFiltersChange && unifiedFilters) {
        onFiltersChange({ ...unifiedFilters, mySizeOnly: nextVal });
      }
      if (onMySizeOnlyChange) {
        onMySizeOnlyChange(nextVal);
      }
      try {
        localStorage.setItem(`${storageKey}_my_size`, String(nextVal));
      } catch {}
    },
    [onFiltersChange, unifiedFilters, onMySizeOnlyChange, storageKey]
  );

  // Hydrate preferences from localStorage
  useEffect(() => {
    if (typeof window === "undefined" || !storageKey) return;

    try {
      // 1. Grid columns
      const savedCols = localStorage.getItem(`${storageKey}_cols`);
      if (savedCols === "2" || savedCols === "3") {
        const parsedCols = Number(savedCols) as GridColumns;
        if (parsedCols !== gridCols) {
          onGridChange(parsedCols);
        }
      }

      // 2. Sort option
      const savedSort = localStorage.getItem(`${storageKey}_sort`) as SortOption | null;
      if (savedSort && ["recent", "title_asc", "title_desc", "category", "color"].includes(savedSort)) {
        if (savedSort !== activeSort) {
          if (onFiltersChange && unifiedFilters) {
            onFiltersChange({ ...unifiedFilters, sortBy: savedSort });
          } else if (onSortChange) {
            onSortChange(savedSort);
          }
        }
      }

      // 3. Status filter
      const savedStatus = localStorage.getItem(`${storageKey}_status`) as StatusFilterOption | null;
      if (savedStatus && ["all", "available", "lent_out"].includes(savedStatus)) {
        if (savedStatus !== activeStatus) {
          if (onFiltersChange && unifiedFilters) {
            onFiltersChange({ ...unifiedFilters, status: savedStatus });
          } else if (onStatusFilterChange) {
            onStatusFilterChange(savedStatus);
          }
        }
      }

      // 4. My Size Only toggle
      const savedMySize = localStorage.getItem(`${storageKey}_my_size`);
      if (savedMySize !== null) {
        const isMySize = savedMySize === "true";
        if (isMySize !== activeMySizeOnly) {
          handleMySizeToggle(isMySize);
        }
      }
    } catch (e) {
      console.warn("[FeedControls] LocalStorage hydration warning:", e);
    }
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGridToggle = (cols: GridColumns) => {
    onGridChange(cols);
    try {
      localStorage.setItem(`${storageKey}_cols`, String(cols));
    } catch {
      // Ignore quota error
    }
  };

  const updateFilters = useCallback(
    (next: Partial<GarmentFilterState>) => {
      if (onFiltersChange && unifiedFilters) {
        onFiltersChange({ ...unifiedFilters, ...next });
      }
      if (next.mySizeOnly !== undefined) {
        if (onMySizeOnlyChange) onMySizeOnlyChange(next.mySizeOnly);
        try {
          localStorage.setItem(`${storageKey}_my_size`, String(next.mySizeOnly));
        } catch {}
      }
      if (next.sortBy) {
        if (onSortChange) onSortChange(next.sortBy);
        try {
          localStorage.setItem(`${storageKey}_sort`, next.sortBy);
        } catch {}
      }
      if (next.category !== undefined && onCategoryFilterChange) {
        onCategoryFilterChange(next.category);
      }
      if (next.color !== undefined && onColorFilterChange) {
        onColorFilterChange(next.color);
      }
      if (next.occasion !== undefined && onOccasionFilterChange) {
        onOccasionFilterChange(next.occasion);
      }
      if (next.season !== undefined && onSeasonFilterChange) {
        onSeasonFilterChange(next.season);
      }
      if (next.tag !== undefined && onTagFilterChange) {
        onTagFilterChange(next.tag);
      }
      if (next.status !== undefined) {
        if (onStatusFilterChange) onStatusFilterChange(next.status);
        try {
          localStorage.setItem(`${storageKey}_status`, next.status);
        } catch {}
      }
    },
    [
      onFiltersChange,
      unifiedFilters,
      onMySizeOnlyChange,
      storageKey,
      onSortChange,
      onCategoryFilterChange,
      onColorFilterChange,
      onOccasionFilterChange,
      onSeasonFilterChange,
      onTagFilterChange,
      onStatusFilterChange,
    ]
  );

  const handleResetAll = () => {
    if (onFiltersChange) {
      onFiltersChange(DEFAULT_GARMENT_FILTERS);
    } else {
      if (onSortChange) onSortChange("recent");
      if (onCategoryFilterChange) onCategoryFilterChange("all");
      if (onColorFilterChange) onColorFilterChange("all");
      if (onOccasionFilterChange) onOccasionFilterChange("all");
      if (onSeasonFilterChange) onSeasonFilterChange("all");
      if (onTagFilterChange) onTagFilterChange("all");
      if (onStatusFilterChange) onStatusFilterChange("all");
    }
    if (onMySizeOnlyChange) {
      onMySizeOnlyChange(false);
    }
    try {
      localStorage.setItem(`${storageKey}_sort`, "recent");
      localStorage.setItem(`${storageKey}_status`, "all");
      localStorage.setItem(`${storageKey}_my_size`, "false");
    } catch {}
  };

  // Count active non-default filters
  const activeFilterList = useMemo(() => {
    const list: { label: string; onClear: () => void }[] = [];

    if (activeCategory !== "all") {
      list.push({
        label: `Type: ${activeCategory}`,
        onClear: () => updateFilters({ category: "all" }),
      });
    }
    if (activeColor !== "all") {
      const colObj = COLOR_OPTIONS.find((c) => c.value === activeColor);
      list.push({
        label: `Color: ${colObj?.label.split("/")[0].trim() || activeColor}`,
        onClear: () => updateFilters({ color: "all" }),
      });
    }
    if (activeOccasion !== "all") {
      const occObj = OCCASION_OPTIONS.find((o) => o.value === activeOccasion);
      list.push({
        label: `Occasion: ${occObj?.label || activeOccasion}`,
        onClear: () => updateFilters({ occasion: "all" }),
      });
    }
    if (activeSeason !== "all") {
      const seaObj = SEASON_OPTIONS.find((s) => s.value === activeSeason);
      list.push({
        label: `Season: ${seaObj?.label || activeSeason}`,
        onClear: () => updateFilters({ season: "all" }),
      });
    }
    if (activeTag !== "all") {
      list.push({
        label: `#${activeTag}`,
        onClear: () => updateFilters({ tag: "all" }),
      });
    }
    if (activeStatus !== "all") {
      list.push({
        label: activeStatus === "available" ? "Available" : "Lent Out",
        onClear: () => updateFilters({ status: "all" }),
      });
    }
    if (activeMySizeOnly) {
      list.push({
        label: userSizesSummary
          ? `My Size (${userSizesSummary})`
          : "My Size Only",
        onClear: () => handleMySizeToggle(false),
      });
    }
    if (activeSort !== "recent") {
      list.unshift({
        label: `Sort: ${SORT_LABELS[activeSort] || activeSort}`,
        onClear: () => updateFilters({ sortBy: "recent" }),
      });
    }

    return list;
  }, [
    activeCategory,
    activeColor,
    activeOccasion,
    activeSeason,
    activeTag,
    activeStatus,
    activeMySizeOnly,
    userSizesSummary,
    activeSort,
    updateFilters,
    handleMySizeToggle,
  ]);

  const activeFilterCount = activeFilterList.length;
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className={cn("space-y-2", className)}>
      {/* Primary Bar */}
      <div className="flex items-center justify-between gap-1 rounded-2xl border border-sd-border bg-sd-subtle/85 p-1.5 shadow-2xs sm:gap-2 sm:p-2">
        {/* Left: Item count & active sort indicator on tablet/desktop */}
        <div className="flex min-w-0 items-center gap-1.5">
          {typeof totalCount === "number" && (
            <span className="shrink-0 truncate rounded-xl border border-sd-border bg-sd-surface px-2 py-1.5 font-mono text-[10px] font-bold whitespace-nowrap text-sd-ink shadow-2xs sm:px-2.5 sm:text-[11px]">
              {typeof filteredCount === "number" && filteredCount !== totalCount
                ? `${filteredCount}/${totalCount} pieces`
                : `${totalCount} ${totalCount === 1 ? "piece" : "pieces"}`}
            </span>
          )}

          {/* Desktop/tablet current sort helper */}
          <span className="hidden truncate text-xs font-semibold text-sd-ink-muted sm:inline-flex">
            {SORT_LABELS[activeSort] || "Recently Added"}
          </span>
        </div>

        {/* Right: My Size Only switch + Sort & Filter drawer button + 2/3 grid toggle */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* My Size Only Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={activeMySizeOnly}
            onClick={() => handleMySizeToggle(!activeMySizeOnly)}
            className={cn(
              "flex min-h-[34px] items-center gap-1 rounded-xl border px-1.5 py-1 text-xs font-bold shadow-2xs transition active:scale-95 sm:gap-1.5 sm:px-2.5",
              activeMySizeOnly
                ? "border-sd-accent/50 bg-sd-accent-soft font-extrabold text-sd-ink"
                : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
            )}
            title={
              userSizesSummary
                ? `Filter to my sizes (${userSizesSummary})`
                : "Filter by your sizes (set in Profile)"
            }
          >
            <Sparkles
              size={11}
              className={cn(
                "hidden transition-colors min-[375px]:inline",
                activeMySizeOnly ? "text-sd-accent" : "text-sd-ink-muted"
              )}
            />
            <span className="text-[10px] whitespace-nowrap sm:text-[11px]">
              My Size
            </span>
            <span
              className={cn(
                "relative inline-flex h-4 w-7 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 ease-in-out",
                activeMySizeOnly ? "bg-sd-accent" : "bg-sd-border-strong"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out",
                  activeMySizeOnly ? "translate-x-3" : "translate-x-0"
                )}
              />
            </span>
          </button>

          {/* Sort & Filter Drawer Button */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className={cn(
              "flex min-h-[34px] items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold shadow-2xs transition active:scale-95 sm:gap-1.5 sm:px-2.5",
              hasActiveFilters
                ? "border-sd-accent/50 bg-sd-accent-soft font-extrabold text-sd-ink"
                : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
            )}
            title="Sort and filter items"
          >
            <SlidersHorizontal size={12} className="text-sd-accent" />
            <span className="text-[11px]">Filter</span>
            {hasActiveFilters && (
              <span className="rounded-md bg-sd-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-sd-primary-fg">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* 2-grid / 3-grid icon toggle */}
          <div
            className="flex items-center rounded-xl border border-sd-border bg-sd-surface p-0.5 shadow-2xs"
            role="group"
            aria-label="Grid layout toggle"
          >
            <button
              type="button"
              onClick={() => handleGridToggle(2)}
              aria-label="2 columns grid"
              title="2-column view"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95",
                gridCols === 2
                  ? "bg-sd-primary text-sd-primary-fg shadow-2xs"
                  : "text-sd-ink-muted hover:text-sd-ink"
              )}
            >
              <Grid2X2 size={14} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => handleGridToggle(3)}
              aria-label="3 columns grid"
              title="3-column view"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95",
                gridCols === 3
                  ? "bg-sd-primary text-sd-primary-fg shadow-2xs"
                  : "text-sd-ink-muted hover:text-sd-ink"
              )}
            >
              <Grid3X3 size={14} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Chips Bar (user friendly quick-dismiss chips) */}
      {activeFilterList.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 animate-in fade-in duration-150">
          {activeFilterList.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={chip.onClear}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-xl border border-sd-accent/35 bg-sd-accent-soft px-2.5 py-0.5 text-[10px] font-bold text-sd-ink transition hover:border-sd-accent hover:bg-sd-accent/20 active:scale-95"
              title="Click to remove filter"
            >
              <span>{chip.label}</span>
              <X size={11} className="text-sd-accent" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleResetAll}
            className="ml-1 px-1 py-0.5 font-mono text-[10px] font-bold text-sd-ink-muted underline hover:text-sd-ink"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Sort & Filter Mobile Bottom-Sheet Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-sd-ink/50 backdrop-blur-xs transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sort-filter-title"
          onClick={() => setIsDrawerOpen(false)}
        >
          <div
            className="mx-auto max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[30px] border-t border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.22)] animate-in slide-in-from-bottom duration-200 sm:mb-4 sm:rounded-[30px] sm:border"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer handle */}
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sd-border-strong" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-sd-border pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent">
                  <SlidersHorizontal size={15} />
                </span>
                <h3
                  id="sort-filter-title"
                  className="font-display text-lg font-bold text-sd-ink"
                >
                  Sort &amp; Filter Closet
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="flex min-h-[44px] items-center gap-1 px-2 font-mono text-[11px] font-bold text-sd-accent transition hover:text-sd-ink"
                  >
                    <RotateCcw size={11} />
                    <span>Reset All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink active:scale-95"
                  aria-label="Close sort sheet"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-5">
              {/* SECTION: MY SIZE ONLY TOGGLE */}
              <div className="rounded-[20px] border border-sd-border bg-sd-surface p-3.5 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent">
                      <Sparkles size={15} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-sd-ink">
                        My Size Only
                      </h4>
                      <p className="text-[11px] text-sd-ink-muted">
                        {userSizesSummary
                          ? `Active sizes: ${userSizesSummary}`
                          : "Filters garments matching your Top, Bottom, or Footwear sizing"}
                      </p>
                    </div>
                  </div>
                  {/* Switch toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeMySizeOnly}
                    onClick={() => handleMySizeToggle(!activeMySizeOnly)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent shadow-2xs transition-colors duration-200 ease-in-out focus:outline-none",
                      activeMySizeOnly ? "bg-sd-accent" : "bg-sd-border-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                        activeMySizeOnly ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* SECTION 1: SORT ORDER */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Sparkles size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Sort Order
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      "recent",
                      "title_asc",
                      "title_desc",
                      "category",
                      "color",
                    ] as SortOption[]
                  ).map((opt) => {
                    const isSelected = activeSort === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateFilters({ sortBy: opt })}
                        className={cn(
                          "flex min-h-[38px] items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition active:scale-98",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        <span className="truncate">{SORT_LABELS[opt]}</span>
                        {isSelected && <Check size={12} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 2: GARMENT TYPE / CATEGORY */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Layers size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Garment Type
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      "all",
                      "Tops",
                      "Bottoms",
                      "Dresses",
                      "Outerwear",
                      "Shoes",
                      "Bags",
                      "Accessories",
                    ] as CategoryFilterOption[]
                  ).map((cat) => {
                    const isSelected = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => updateFilters({ category: cat })}
                        className={cn(
                          "min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 3: OCCASION FILTER (Formal, Casual, Official) */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Briefcase size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Occasion &amp; Vibe
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {OCCASION_OPTIONS.map((occ) => {
                    const isSelected = activeOccasion === occ.value;
                    return (
                      <button
                        key={occ.value}
                        type="button"
                        onClick={() => updateFilters({ occasion: occ.value })}
                        className={cn(
                          "flex min-h-[38px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        <span className="text-sm">{occ.icon}</span>
                        <span className="truncate">{occ.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 4: SEASONAL FILTER */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <SunMedium size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Seasonal Filter
                  </h4>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {SEASON_OPTIONS.map((sea) => {
                    const isSelected = activeSeason === sea.value;
                    return (
                      <button
                        key={sea.value}
                        type="button"
                        onClick={() => updateFilters({ season: sea.value })}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center font-mono text-[11px] font-bold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        <span className="text-base">{sea.icon}</span>
                        <span className="mt-0.5 text-[10px]">{sea.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 5: COLOR FAMILY */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Palette size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Color Family
                  </h4>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {COLOR_OPTIONS.map((col) => {
                    const isSelected = activeColor === col.value;
                    return (
                      <button
                        key={col.value}
                        type="button"
                        onClick={() => updateFilters({ color: col.value })}
                        className={cn(
                          "flex min-h-[36px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        <span
                          className={cn(
                            "h-3 w-3 shrink-0 rounded-full",
                            col.dotColor
                          )}
                        />
                        <span className="truncate">
                          {col.label.split("/")[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 6: STYLE & AESTHETIC TAGS */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Tag size={13} className="text-sd-accent" />
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Aesthetic Tags
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateFilters({ tag: "all" })}
                    className={cn(
                      "min-h-[32px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition active:scale-95",
                      activeTag === "all"
                        ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                        : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                    )}
                  >
                    All Tags
                  </button>
                  {ALLOWED_ITEM_TAGS.map((t) => {
                    const isSelected = activeTag === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => updateFilters({ tag: t })}
                        className={cn(
                          "min-h-[32px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition active:scale-95",
                          isSelected
                            ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                            : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                        )}
                      >
                        #{t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 7: AVAILABILITY STATUS */}
              {(onStatusFilterChange || onFiltersChange) && (
                <div className="border-t border-sd-border pt-3">
                  <h4 className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Garment Availability
                  </h4>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      ["all", "available", "lent_out"] as StatusFilterOption[]
                    ).map((st) => {
                      const isSelected = activeStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateFilters({ status: st })}
                          className={cn(
                            "min-h-[38px] rounded-xl border px-2.5 py-2 text-center font-mono text-[11px] font-bold transition active:scale-95",
                            isSelected
                              ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-card"
                              : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                          )}
                        >
                          {st === "all"
                            ? "All"
                            : st === "available"
                            ? "Available"
                            : "Lent Out"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Apply & Close */}
            <div className="mt-6 flex gap-2 border-t border-sd-border pt-3.5 pb-1">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="min-h-[44px] rounded-2xl border border-sd-border bg-sd-surface px-4 py-2.5 text-xs font-bold text-sd-ink-muted transition hover:border-sd-border-strong hover:text-sd-ink"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-98"
              >
                <Sparkles size={14} className="text-sd-accent" />
                <span>
                  Show{" "}
                  {typeof filteredCount === "number"
                    ? `${filteredCount} pieces`
                    : "Results"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(FeedControls);
