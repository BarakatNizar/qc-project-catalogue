"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  FolderKanban,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { ProjectCard } from "@/components/ui/project-card";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/ErrorState";
import { notify } from "@/components/notificationToaster";
import ProjectSupervisorListSection from "../ProjectSupervisorListSection";
import type { ProjectListItem, ProjectSupervisor } from "@/modules/project/types";
import type { PaginationMeta } from "@/shared/utils/pagincation-utils";
import type { ProjectSearchPayload } from "@/shared/validation/project";
import { listProjectAction } from "@/Interfaces/getters/project.getters";
import { t, type Locale } from "@/shared/i18n/dictionary";
import { Badge } from "../ui/badge";
import { registerDemoShortcut } from "@/demo/demoInsertSequence";

type ProjectTypeFilter = "GRADUATION" | "PRE_GRADUATION" | "ALL";

const PAGE_SIZE = 10;

function buildSearchPayload(
  query: string,
  supervisorId: string,
  projectType: ProjectTypeFilter,
): ProjectSearchPayload {
  return {
    query: query.trim() || undefined,
    projectSupervisorId: supervisorId.trim() || undefined,
    projectType: projectType === "ALL" ? undefined : projectType,
  };
}

function LoadingSkeleton({ locale }: { locale: Locale }) {
  return (
    <main
      className="w-full min-w-0 space-y-6 px-3 pb-8 pt-3 sm:px-5 lg:px-8 2xl:px-10"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">{t(locale, "loadingProjectCatalogue")}</span>

      <div className="animate-pulse rounded-2xl border border-border/70 bg-card p-5 sm:p-8">
        <div className="h-3 w-36 rounded bg-muted" />
        <div className="mt-4 h-8 w-72 max-w-full rounded-lg bg-muted" />
        <div className="mt-3 h-4 w-full max-w-2xl rounded bg-muted" />
        <div className="mt-2 h-4 w-3/4 max-w-xl rounded bg-muted" />
        <div className="mt-6 h-11 w-36 rounded-xl bg-muted" />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-xl border border-border/70 bg-card"
          />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-border/70 bg-card"
          >
            <div className="h-40 animate-pulse bg-muted/70" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-full animate-pulse rounded bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function ProjectCatalogPage({
  locale,
  isSupervisor,
  supervisorsList,
}: {
  locale: Locale;
  supervisorsList: ProjectSupervisor[];
  isSupervisor?: boolean;
}) {
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);

  const [queryInput, setQueryInput] = useState("");
  const [supervisorInput, setSupervisorInput] = useState("");
  const [typeInput, setTypeInput] = useState<ProjectTypeFilter>("ALL");

  const [appliedFilters, setAppliedFilters] =
    useState<ProjectSearchPayload>({});
  const [currentPage, setCurrentPage] = useState(1);

  // Prevent older requests from overwriting newer results.
  const requestIdRef = useRef(0);

  const loadProjects = useCallback(
    async (
      page: number,
      searchPayload: ProjectSearchPayload,
      isInitialRequest = false,
    ) => {
      const requestId = ++requestIdRef.current;

      if (isInitialRequest) {
        setInitialLoading(true);
        setInitialError(null);
      } else {
        setIsPending(true);
      }

      try {
        const result = await listProjectAction(
          searchPayload,
          page,
          PAGE_SIZE,
        );

        if (requestId !== requestIdRef.current) return;

        if ("error" in result) {
          if (isInitialRequest) {
            setInitialError(result.error ?? null);
          } else {
            notify.error(
              t(locale, "failedToLoadProjectsTitle"),
              result.error,
            );
          }
          return;
        }

        setProjects(result.data);
        setPagination(result.pagination);
        setInitialError(null);
      } catch {
        if (requestId !== requestIdRef.current) return;

        const message = t(locale, "unexpectedProjectLoadingError");

        if (isInitialRequest) {
          setInitialError(message);
        } else {
          notify.error(t(locale, "failedToLoadProjectsTitle"), message);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setInitialLoading(false);
          setIsPending(false);
        }
      }
    },
    [locale],
  );


  useEffect(() => {

    return registerDemoShortcut(
      [
        { setter: setQueryInput, valueToSet: 'اقتراحات', timing:120 },
      ],
      600 // nextTiming: wait 600ms after finishing one field before starting the next
    );

  }, [])


  useEffect(() => {
    void loadProjects(1, {}, true);

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadProjects]);

  const handleFilterSubmit = () => {
    const filters = buildSearchPayload(
      queryInput,
      supervisorInput,
      typeInput,
    );

    setAppliedFilters(filters);
    setCurrentPage(1);
    void loadProjects(1, filters);
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleFilterSubmit();
    }
  };

  const handleClearFilters = () => {
    setQueryInput("");
    setSupervisorInput("");
    setTypeInput("ALL");

    const filters: ProjectSearchPayload = {};
    setAppliedFilters(filters);
    setCurrentPage(1);
    void loadProjects(1, filters);
  };

  const handlePageChange = (page: number) => {
    if (
      isPending ||
      !pagination ||
      page < 1 ||
      page > pagination.totalPages ||
      page === currentPage
    ) {
      return;
    }

    setCurrentPage(page);
    void loadProjects(page, appliedFilters);
  };

  const activeFilterCount = [
    appliedFilters.query,
    appliedFilters.projectSupervisorId,
    appliedFilters.projectType,
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;
  const totalCount = pagination?.totalCount ?? projects.length;

  const pageStart =
    totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;

  const pageEnd = Math.min(currentPage * PAGE_SIZE, totalCount);

  const selectedSupervisor =
    supervisorsList.find((s) => s.id === supervisorInput) ?? null;

  const selectedSupervisorName = appliedFilters.projectSupervisorId
    ? supervisorsList.find((s) => s.id === appliedFilters.projectSupervisorId)?.name ??
    appliedFilters.projectSupervisorId
    : null;

  const appliedFilterLabels = [
    appliedFilters.query
      ? {
        label: `${t(locale, "searchFilterPrefix")}: ${appliedFilters.query}`,
        key: "query",
      }
      : null,
    selectedSupervisorName
      ? {
        label: `${t(locale, "supervisorFilterPrefix")}: ${selectedSupervisorName}`,
        key: "supervisor",
      }
      : null,
    appliedFilters.projectType
      ? {
        label:
          appliedFilters.projectType === "GRADUATION"
            ? t(locale, "graduationProjectType")
            : t(locale, "preGraduationProjectType"),
        key: "type",
      }
      : null,
  ].filter((item) => item !== null);

  if (initialLoading) {
    return <LoadingSkeleton locale={locale} />;
  }

  if (initialError) {
    return <ErrorState message={initialError} />;
  }

  return (
    <main className="w-full min-w-0 space-y-6 px-3 pb-10 pt-3 sm:space-y-7 sm:px-5 lg:px-8 2xl:px-10">
      {/* Page header */}
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.12] via-card to-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 -z-10 size-80 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="flex min-w-0 flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between lg:p-9">
          <div className="min-w-0">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[15px] font-bold uppercase tracking-wide text-primary">
              <FolderKanban size={16} />
              {isSupervisor ? t(locale, "supervisorWorkspaceLabel") : t(locale, "projectCatalogue")}
            </div>

            <h1 className="break-words text-2xl font-black sm:text-3xl lg:text-4xl">
              {isSupervisor ? t(locale, "projectCatalogueTitle") : t(locale, "exploreProjectIdeas")}
            </h1>

            <p className="mt-3 max-w-4xl text-lg leading-8 text-muted-foreground font-semibold">
              {isSupervisor ? t(locale, "projectCataloguePageDesc") : t(locale, "projectCatalogDesc")}
            </p>
          </div>

          {isSupervisor ? (
            <Link
              href="/supervisor/projects/new"
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-lg font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
            >
              <Plus size={17} />
              {t(locale, "createProjectButton")}
            </Link>
          ) : (
            <Badge
              variant="outline"
              className="rounded-full border-primary/30 bg-primary/10 px-4 py-1.5 font-mono text-[16px] font-bold text-primary backdrop-blur-md"
            >
              {projects.length}{" "}
              {projects.length === 1
                ? t(locale, "projectResultSingular")
                : t(locale, "projectResultPlural")}
            </Badge>
          )}

        </div>

        <div className="grid grid-cols-2 border-t border-border/60 bg-background/20 sm:grid-cols-4">
          <div className="border-r border-border/60 p-4 sm:px-5 sm:py-4">
            <p className="text-[16px] text-muted-foreground font-semibold">
              {t(locale, "matchingProjectsMetric")}
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {totalCount.toLocaleString(locale === "ar" ? "ar" : "en")}
            </p>
          </div>

          <div className="p-4 sm:border-r sm:border-border/60 sm:px-5 sm:py-4">
            <p className="text-[16px] text-muted-foreground font-semibold">
              {t(locale, "currentPageMetric")}
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {(pagination?.currentPage ?? 1).toLocaleString(
                locale === "ar" ? "ar" : "en",
              )}
            </p>
          </div>

          <div className="border-r border-t border-border/60 p-4 sm:border-t-0 sm:px-5 sm:py-4">
            <p className="text-[16px] text-muted-foreground font-semibold">
              {t(locale, "pageSizeMetric")}
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {PAGE_SIZE.toLocaleString(locale === "ar" ? "ar" : "en")}
            </p>
          </div>

          <div className="border-t border-border/60 p-4 sm:border-t-0 sm:px-5 sm:py-4">
            <p className="text-[16px] text-muted-foreground font-semibold">
              {t(locale, "activeFiltersMetric")}
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {activeFilterCount.toLocaleString(locale === "ar" ? "ar" : "en")}
            </p>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      <section
        aria-labelledby="search-filters-heading"
        className="rounded-2xl border border-border/70 bg-card shadow-xs"
      >
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <SlidersHorizontal size={17} />
            </span>
            <div className="min-w-0">
              <h2 id="search-filters-heading" className="text-base font-bold sm:text-lg">
                {t(locale, "findProjectHeading")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t(locale, "findProjectDescription")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <>
                <BadgeFallback count={activeFilterCount} locale={locale} />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  disabled={isPending}
                  className="h-9 gap-1.5 rounded-xl text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw size={14} />
                  {t(locale, "resetFiltersButton")}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            {/* Keyword search */}
            <div className="space-y-1.5 lg:col-span-5">
              <label
                htmlFor="project-query"
                className="block text-sm font-semibold text-foreground"
              >
                {t(locale, "searchProjectsLabel")}
              </label>
              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id="project-query"
                  name="query"
                  type="search"
                  value={queryInput}
                  onChange={(event) => setQueryInput(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t(locale, "projectSearchPlaceholder")}
                  className="min-h-11 w-full rounded-xl border border-border bg-background pe-9 ps-10 text-base font-medium outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                />
                {queryInput && (
                  <button
                    type="button"
                    aria-label={t(locale, "remove")}
                    onClick={() => setQueryInput("")}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Supervisor selector */}
            <div className="space-y-1.5 lg:col-span-4">
              <label
                htmlFor="project-supervisor-select"
                className="block text-sm font-semibold text-foreground"
              >
                {t(locale, "projectSupervisorLabel")}
              </label>
              <ProjectSupervisorListSection
                variant="inline"
                locale={locale}
                lists={supervisorsList}
                currentValue={selectedSupervisor}
                setter={(supervisor) => setSupervisorInput(supervisor?.id ?? "")}
              />
            </div>

            {/* Primary apply action */}
            <div className="lg:col-span-3">
              <Button
                type="button"
                onClick={handleFilterSubmit}
                disabled={isPending}
                className="min-h-11 w-full gap-2 rounded-xl px-5 font-semibold"
              >
                {isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Filter size={16} />
                )}
                {isPending
                  ? t(locale, "updatingCatalogueButton")
                  : t(locale, "applyFiltersButton")}
              </Button>
            </div>
          </div>

          {/* Segmented project type pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="me-1 text-sm font-semibold text-muted-foreground">
              {t(locale, "projectTypeLabel")}:
            </span>

            {(
              [
                { value: "ALL", label: t(locale, "allProjectTypesOption") },
                { value: "GRADUATION", label: t(locale, "graduationProjectType") },
                {
                  value: "PRE_GRADUATION",
                  label: t(locale, "preGraduationProjectType"),
                },
              ] as const
            ).map((option) => {
              const active = typeInput === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeInput(option.value)}
                  className={
                    active
                      ? "inline-flex min-h-9 items-center rounded-full border border-primary bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground shadow-xs transition-colors"
                      : "inline-flex min-h-9 items-center rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                  }
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Applied filter chips */}
          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3.5">
            {hasActiveFilters ? (
              <>
                <span className="text-sm font-semibold text-muted-foreground">
                  {t(locale, "appliedFiltersLabel")}
                </span>
                {appliedFilterLabels.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      const nextFilters: ProjectSearchPayload = { ...appliedFilters };
                      if (item.key === "query") {
                        nextFilters.query = undefined;
                        setQueryInput("");
                      } else if (item.key === "supervisor") {
                        nextFilters.projectSupervisorId = undefined;
                        setSupervisorInput("");
                      } else if (item.key === "type") {
                        nextFilters.projectType = undefined;
                        setTypeInput("ALL");
                      }
                      setAppliedFilters(nextFilters);
                      setCurrentPage(1);
                      void loadProjects(1, nextFilters);
                    }}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-sm font-medium text-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10"
                  >
                    <span>{item.label}</span>
                    <X
                      size={13}
                      className="text-muted-foreground group-hover:text-destructive"
                    />
                  </button>
                ))}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t(locale, "noFiltersAppliedMessage")}
              </p>
            )}
          </div>
        </div>
      </section>
      {/* Results */}
      <section
        aria-labelledby="project-results-heading"
        className="min-w-0 space-y-5"
      >
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="project-results-heading"
                className="text-xl font-black sm:text-2xl"
              >
                {t(locale, "projectBriefsHeading")}
              </h2>

              {hasActiveFilters && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-[16px] font-semibold text-primary">
                  <Check size={12} />
                  {t(locale, "filteredResultsLabel")}
                </span>
              )}
            </div>

            <p className="mt-1 text-lg leading-6 text-muted-foreground font-semibold">
              {totalCount === 0
                ? t(locale, "noMatchingProjectsFound")
                : t(locale, "showingProjectsRange")
                  .replace("{start}", pageStart.toLocaleString(locale === "ar" ? "ar" : "en"))
                  .replace("{end}", pageEnd.toLocaleString(locale === "ar" ? "ar" : "en"))
                  .replace("{total}", totalCount.toLocaleString(locale === "ar" ? "ar" : "en"))}
            </p>
          </div>

          <p className="shrink-0 text-[16px] text-muted-foreground font-semibold">
            {pagination && pagination.totalPages > 0
              ? t(locale, "pageOfPages")
                .replace(
                  "{current}",
                  pagination.currentPage.toLocaleString(locale === "ar" ? "ar" : "en"),
                )
                .replace(
                  "{total}",
                  pagination.totalPages.toLocaleString(locale === "ar" ? "ar" : "en"),
                )
              : t(locale, "catalogueOverviewLabel")}
          </p>
        </div>

        {isPending && (
          <div
            className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary/[0.06] px-4 py-3 text-lg text-muted-foreground font-semibold"
            role="status"
            aria-live="polite"
          >
            <Loader2
              size={16}
              className="shrink-0 animate-spin text-primary"
            />
            {t(locale, "updatingCatalogueMessage")}
          </div>
        )}

        {projects.length > 0 ? (
          <div
            className={`grid min-w-0 grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 sm:gap-5 xl:grid-cols-3  ${isPending ? "opacity-60" : "opacity-100"
              }`}
            aria-busy={isPending}
          >
            {projects.map((project) => (
              <ProjectCard
                locale={locale}
                key={project.id}
                project={project}
                management={isSupervisor}
              />
            ))}
          </div>
        ) : (
          <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-5 py-12 text-center sm:py-16">
            <span className="grid size-14 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
              <FolderKanban size={25} />
            </span>

            <h3 className="mt-5 text-lg font-bold">
              {hasActiveFilters
                ? t(locale, "noMatchingProjectBriefsTitle")
                : t(locale, "emptyProjectCatalogueTitle")}
            </h3>

            <p className="mt-2 max-w-md text-lg leading-6 text-muted-foreground font-semibold">
              {hasActiveFilters
                ? t(locale, "noMatchingProjectBriefsDesc")
                : t(locale, "emptyProjectCatalogueDesc")}
            </p>

            <div className="mt-5 flex w-full flex-col justify-center gap-2 sm:w-auto sm:flex-row">
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearFilters}
                  className="min-h-10 gap-2 rounded-xl"
                >
                  <X size={15} />
                  {t(locale, "clearFiltersButton")}
                </Button>
              ) : null}

              {!hasActiveFilters && (
                <Button className="min-h-10 gap-2 rounded-xl">
                  <Link href="/supervisor/projects/new">
                    <Plus size={16} />
                    {t(locale, "createProjectButton")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <nav
            aria-label={t(locale, "projectCataloguePaginationAria")}
            className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <p className="text-lg text-muted-foreground font-semibold">
              {t(locale, "pageLabel")}{" "}
              <span className="font-bold text-foreground">
                {pagination.currentPage.toLocaleString(locale === "ar" ? "ar" : "en")}
              </span>{" "}
              {t(locale, "ofLabel")}{" "}
              <span className="font-bold text-foreground">
                {pagination.totalPages.toLocaleString(locale === "ar" ? "ar" : "en")}
              </span>
            </p>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Button
                type="button"
                variant="outline"
                disabled={!pagination.hasPreviousPage || isPending}
                onClick={() => handlePageChange(currentPage - 1)}
                className="min-h-10 gap-2 rounded-xl px-4"
              >
                <ChevronLeft size={16} />
                {t(locale, "previousPageButton")}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={!pagination.hasNextPage || isPending}
                onClick={() => handlePageChange(currentPage + 1)}
                className="min-h-10 gap-2 rounded-xl px-4"
              >
                {t(locale, "nextPageButton")}
                <ChevronRight size={16} />
              </Button>
            </div>
          </nav>
        )}
      </section>
    </main>
  );
}

function BadgeFallback({
  count,
  locale,
}: {
  count: number;
  locale: Locale;
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[16px] font-semibold text-primary">
      <Filter size={12} />
      {count.toLocaleString(locale === "ar" ? "ar" : "en")}
    </span>
  );
}