import {
  Briefcase,
  Compass,
  Globe,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  DashboardLayout,
  type DashboardSectionKey,
} from '../components/layout/DashboardLayout';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { OpportunityDetailsModal } from '../components/opportunities/OpportunityDetailsModal';
import { SearchFiltersPanel } from '../components/opportunities/SearchFiltersPanel';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { DataModeBanner } from '../components/ui/DataModeBanner';
import { StatCard } from '../components/ui/StatCard';
import { useCareerTracks } from '../hooks/useCareerTracks';
import { useOpportunities } from '../hooks/useOpportunities';
import { getRuntimeConfig } from '../services/config';
import type { TracksServiceAdapter } from '../services/dashboardService';
import type { OpportunityServiceAdapter } from '../services/opportunityService';
import type {
  OpportunityDetailItem,
  OpportunityFilterState,
  OpportunityQueryParams,
} from '../types/opportunity';
import {
  areOpportunityFiltersEqual,
  cloneInitialFilters,
  createInitialFilters,
  filtersToApiQueryParams,
  hasAnyActiveFilter,
  hasEmptyOrStaleManagedUrlParams,
  hasNonDefaultSort,
  isNotDisclosedCompensation,
  matchesOpportunityFilters,
  parseInitialPageFromUrl,
  parseInitialPageSizeFromUrl,
  removeFilterChip,
  serializeFiltersToUrlSearchParams,
  sortOpportunitiesList,
  type ActiveFilterChip,
} from '../utils/opportunityFilters';

interface OpportunitiesPageProps {
  adapter?: OpportunityServiceAdapter;
  tracksAdapter?: TracksServiceAdapter;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 4;

export function OpportunitiesPage({
  adapter,
  tracksAdapter,
  pageSize,
}: OpportunitiesPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [appliedFilters, setAppliedFilters] = useState<OpportunityFilterState>(() =>
    createInitialFilters(searchParams, adapter?.params),
  );
  const [draftFilters, setDraftFilters] = useState<OpportunityFilterState>(() =>
    createInitialFilters(searchParams, adapter?.params),
  );
  const [currentPage, setCurrentPage] = useState<number>(() =>
    parseInitialPageFromUrl(searchParams, adapter?.params),
  );
  const runtimeConfig = getRuntimeConfig();
  const isLiveConfigMode = Boolean(
    !adapter?.loadLiveOpportunities &&
      !runtimeConfig.useSampleData &&
      runtimeConfig.apiBaseUrl,
  );
  const isLiveTransportMode = Boolean(
    isLiveConfigMode ||
      (Boolean(adapter?.loadLiveOpportunities) &&
        !runtimeConfig.useSampleData &&
        Boolean(runtimeConfig.apiBaseUrl)),
  );
  const [serverQueryActive, setServerQueryActive] = useState<boolean>(() => {
    const initialFilters = createInitialFilters(searchParams, adapter?.params);
    const initialPage = parseInitialPageFromUrl(searchParams, adapter?.params);
    const initialPageSize = parseInitialPageSizeFromUrl(
      searchParams,
      adapter?.params,
    );
    const hasCustomQuery =
      hasAnyActiveFilter(initialFilters) ||
      hasNonDefaultSort(initialFilters) ||
      initialPage > 1 ||
      initialPageSize !== undefined;
    return (
      Boolean(adapter?.params) ||
      ((Boolean(adapter) || isLiveTransportMode) && hasCustomQuery)
    );
  });
  const [urlPageSize, setUrlPageSize] = useState<number | undefined>(() =>
    parseInitialPageSizeFromUrl(searchParams, adapter?.params),
  );
  const [serverPageSize, setServerPageSize] = useState<number | undefined>(
    adapter?.params?.pageSize,
  );
  const lastWrittenUrlRef = useRef<string>(searchParams.toString());

  const [selectedOpportunity, setSelectedOpportunity] =
    useState<OpportunityDetailItem | null>(null);
  const modalTriggerRef = useRef<HTMLButtonElement | null>(null);

  const resolvedPageSize =
    pageSize !== undefined
      ? Math.max(1, Math.floor(pageSize))
      : Math.max(
          1,
          Math.floor(
            urlPageSize ??
              adapter?.params?.pageSize ??
              serverPageSize ??
              DEFAULT_PAGE_SIZE,
          ),
        );

  const queryParams = useMemo<OpportunityQueryParams | undefined>(() => {
    if (!serverQueryActive) {
      return adapter?.params;
    }

    return filtersToApiQueryParams(
      appliedFilters,
      currentPage,
      resolvedPageSize,
      adapter?.params,
    );
  }, [
    adapter?.params,
    serverQueryActive,
    appliedFilters,
    currentPage,
    resolvedPageSize,
  ]);

  const effectiveAdapter = useMemo<OpportunityServiceAdapter | undefined>(() => {
    if (!adapter && queryParams === undefined) {
      return undefined;
    }
    return {
      ...adapter,
      ...(queryParams !== undefined ? { params: queryParams } : {}),
    };
  }, [adapter, queryParams]);

  const {
    payload,
    isLoading: isOpportunitiesLoading,
    error: opportunitiesError,
    refresh: refreshOpportunities,
  } = useOpportunities(effectiveAdapter);

  const {
    tracks,
    isLoading: isTracksLoading,
    error: tracksError,
    refresh: refreshTracks,
  } = useCareerTracks(tracksAdapter);

  const trackLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const track of tracks) {
      map.set(track.id, track.label);
    }
    return map;
  }, [tracks]);

  const allOpportunities = payload?.opportunities ?? [];
  const serverPagination = payload?.pagination;
  const isLiveApiMode = Boolean(
    payload?.meta.source === 'api' || isLiveTransportMode,
  );
  const usesServerQuery = Boolean(
    serverQueryActive ||
      isLiveApiMode ||
      (serverPagination && serverPagination.totalItems > allOpportunities.length),
  );

  useEffect(() => {
    if (
      usesServerQuery &&
      serverPagination?.pageSize &&
      serverPagination.pageSize > 0 &&
      serverPagination.pageSize !== serverPageSize
    ) {
      setServerPageSize(serverPagination.pageSize);
    }
  }, [usesServerQuery, serverPagination?.pageSize, serverPageSize]);

  const filteredOpportunities = useMemo(() => {
    if (usesServerQuery) {
      if (appliedFilters.compensation === 'not-disclosed') {
        return allOpportunities.filter(isNotDisclosedCompensation);
      }
      return allOpportunities;
    }

    const matched = allOpportunities.filter((item) =>
      matchesOpportunityFilters(item, appliedFilters),
    );
    return sortOpportunitiesList(
      matched,
      appliedFilters.sortBy,
      appliedFilters.sortOrder,
      appliedFilters.q,
    );
  }, [usesServerQuery, allOpportunities, appliedFilters]);

  const hasActiveFilters = hasAnyActiveFilter(appliedFilters);
  const isClientRefiningCompensation =
    usesServerQuery && appliedFilters.compensation === 'not-disclosed';

  const totalMatchingCount =
    usesServerQuery && !isClientRefiningCompensation
      ? (serverPagination?.totalItems ?? filteredOpportunities.length)
      : filteredOpportunities.length;

  const totalPages = Math.max(
    1,
    usesServerQuery && !isClientRefiningCompensation
      ? (serverPagination?.totalPages ??
          Math.ceil(totalMatchingCount / resolvedPageSize))
      : Math.ceil(filteredOpportunities.length / resolvedPageSize),
  );
  const effectivePage = usesServerQuery
    ? Math.max(
        1,
        Math.min(
          serverQueryActive ? currentPage : (serverPagination?.page ?? currentPage),
          totalPages,
        ),
      )
    : Math.max(1, Math.min(currentPage, totalPages));
  const startIndex = (effectivePage - 1) * resolvedPageSize;
  const paginatedOpportunities = usesServerQuery
    ? filteredOpportunities
    : filteredOpportunities.slice(startIndex, startIndex + resolvedPageSize);

  const syncUrlParams = useCallback(
    (nextFilters: OpportunityFilterState, nextPage: number, replace = false) => {
      const nextUrlParams = serializeFiltersToUrlSearchParams(
        nextFilters,
        nextPage,
        searchParams,
      );
      const nextSerialized = nextUrlParams.toString();
      if (nextSerialized !== searchParams.toString()) {
        lastWrittenUrlRef.current = nextSerialized;
        setSearchParams(nextUrlParams, { replace });
      }
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    if (hasEmptyOrStaleManagedUrlParams(searchParams)) {
      syncUrlParams(appliedFilters, currentPage, true);
    }
  }, [searchParams, appliedFilters, currentPage, syncUrlParams]);

  // Restore filter, sort, and page state on external URL changes (e.g., browser Back/Forward).
  useEffect(() => {
    const currentUrlStr = searchParams.toString();
    if (currentUrlStr === lastWrittenUrlRef.current) {
      return;
    }

    lastWrittenUrlRef.current = currentUrlStr;
    const restoredFilters = createInitialFilters(searchParams, adapter?.params);
    const restoredPage = parseInitialPageFromUrl(searchParams, adapter?.params);
    const restoredPageSize = parseInitialPageSizeFromUrl(
      searchParams,
      adapter?.params,
    );

    setAppliedFilters(restoredFilters);
    setDraftFilters(restoredFilters);
    setCurrentPage(restoredPage);
    setUrlPageSize(restoredPageSize);

    if (
      isLiveApiMode ||
      (serverPagination && serverPagination.totalItems > allOpportunities.length)
    ) {
      setServerQueryActive(true);
    }
  }, [
    searchParams,
    adapter?.params,
    isLiveApiMode,
    serverPagination,
    allOpportunities.length,
  ]);

  const summaryStats = useMemo(() => {
    const totalCount =
      usesServerQuery && serverPagination
        ? serverPagination.totalItems
        : serverPagination && serverPagination.totalItems >= allOpportunities.length
          ? serverPagination.totalItems
          : allOpportunities.length;
    const verifiedCount = allOpportunities.filter(
      (item) =>
        item.verificationStatus === 'Verified' ||
        item.verificationStatus === 'Official Source',
    ).length;
    const remoteOrHybridCount = allOpportunities.filter(
      (item) => item.workMode === 'Remote' || item.workMode === 'Hybrid',
    ).length;
    const averageFit =
      allOpportunities.length > 0
        ? Math.round(
            allOpportunities.reduce((sum, item) => sum + item.readinessFit, 0) /
              allOpportunities.length,
          )
        : 0;

    return {
      totalCount,
      verifiedCount,
      remoteOrHybridCount,
      averageFit,
    };
  }, [usesServerQuery, allOpportunities, serverPagination]);

  const handleSelectSection = (section: DashboardSectionKey) => {
    if (section === 'opportunity-board') {
      return;
    }
    if (section === 'profile') {
      navigate('/profile');
      return;
    }
    navigate(section === 'overview' ? '/dashboard' : `/dashboard?section=${section}`);
  };

  const handleRefreshAll = async () => {
    await Promise.all([refreshOpportunities(), refreshTracks()]);
  };

  const handleInstantFilterChange = (patch: Partial<OpportunityFilterState>) => {
    const nextFilters = { ...appliedFilters, ...patch };
    setDraftFilters((prev) => ({ ...prev, ...patch }));
    setAppliedFilters(nextFilters);
    setCurrentPage(1);
    if (usesServerQuery) {
      setServerQueryActive(true);
    }
    syncUrlParams(nextFilters, 1);
  };

  const handleDraftChange = (patch: Partial<OpportunityFilterState>) => {
    setDraftFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyFilters = (overrideSkills?: string[]) => {
    const nextFilters: OpportunityFilterState = {
      ...draftFilters,
      ...(overrideSkills ? { skills: overrideSkills } : {}),
    };
    setDraftFilters(nextFilters);

    if (
      areOpportunityFiltersEqual(appliedFilters, nextFilters) &&
      effectivePage === 1 &&
      currentPage === 1
    ) {
      syncUrlParams(nextFilters, 1, true);
      return;
    }

    setAppliedFilters(nextFilters);
    setCurrentPage(1);
    if (usesServerQuery) {
      setServerQueryActive(true);
    }
    syncUrlParams(nextFilters, 1);
  };

  const handleRemoveChip = (chip: ActiveFilterChip) => {
    const nextApplied = removeFilterChip(appliedFilters, chip);
    setDraftFilters((prev) => removeFilterChip(prev, chip));
    setAppliedFilters(nextApplied);
    setCurrentPage(1);
    if (usesServerQuery) {
      setServerQueryActive(true);
    }
    syncUrlParams(nextApplied, 1);
  };

  const handlePageSelect = (targetPage: number) => {
    const clampedPage = Math.max(1, Math.min(totalPages, targetPage));
    if (clampedPage === effectivePage) {
      return;
    }
    if (usesServerQuery) {
      setServerQueryActive(true);
    }
    setCurrentPage(clampedPage);
    syncUrlParams(appliedFilters, clampedPage);
  };

  const resetAllFilters = () => {
    const cleared = cloneInitialFilters();
    setDraftFilters(cleared);

    if (
      areOpportunityFiltersEqual(appliedFilters, cleared) &&
      effectivePage === 1 &&
      currentPage === 1
    ) {
      syncUrlParams(cleared, 1, true);
      return;
    }

    setAppliedFilters(cleared);
    setCurrentPage(1);
    if (usesServerQuery) {
      setServerQueryActive(true);
    }
    syncUrlParams(cleared, 1);
  };

  const handleOpenDetails = (
    opportunity: OpportunityDetailItem,
    triggerElement: HTMLButtonElement | null,
  ) => {
    modalTriggerRef.current = triggerElement;
    setSelectedOpportunity(opportunity);
  };

  const handleCloseDetails = useCallback(() => {
    setSelectedOpportunity(null);
  }, []);

  if (isOpportunitiesLoading && !payload) {
    return (
      <div
        role="status"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <Card>
          <CardBody>
            <p style={{ fontWeight: 600 }}>Loading Opportunity Dashboard...</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (opportunitiesError || !payload) {
    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <Card style={{ maxWidth: 480 }}>
          <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h1 style={{ fontSize: '1.25rem' }}>Opportunity Dashboard Unavailable</h1>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              {opportunitiesError ?? 'Could not load job and internship opportunities.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Button onClick={() => void handleRefreshAll()}>
                <RefreshCw size={15} aria-hidden="true" />
                Retry
              </Button>
              <ButtonLink to="/dashboard" variant="secondary">
                Back to Dashboard
              </ButtonLink>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const activeResponsePage =
    usesServerQuery && !isClientRefiningCompensation
      ? Math.max(1, Math.min(serverPagination?.page ?? effectivePage, totalPages))
      : effectivePage;
  const activeResponsePageSize =
    usesServerQuery && !isClientRefiningCompensation
      ? (serverPagination?.pageSize ?? resolvedPageSize)
      : resolvedPageSize;
  const displayStartIndex = (activeResponsePage - 1) * activeResponsePageSize;
  const rangeStart =
    totalMatchingCount === 0 || paginatedOpportunities.length === 0
      ? 0
      : displayStartIndex + 1;
  const rangeEnd =
    usesServerQuery && !isClientRefiningCompensation
      ? Math.min(displayStartIndex + allOpportunities.length, totalMatchingCount)
      : Math.min(startIndex + resolvedPageSize, totalMatchingCount);

  const trackAlignmentHint = tracksError
    ? 'Career track metadata unavailable'
    : isTracksLoading && tracks.length === 0
      ? 'Loading career track alignment...'
      : tracks.length > 0
        ? `Across ${tracks.length} loaded career ${tracks.length === 1 ? 'track' : 'tracks'}`
        : 'No career tracks available';

  return (
    <DashboardLayout
      activeSection="opportunity-board"
      onSelectSection={handleSelectSection}
      studentName="Opportunity Discovery"
      studentMeta="Internships, Co-ops & Early-Career Roles"
      dataSourceLabel={payload.meta.label}
    >
      <DataModeBanner
        meta={payload.meta}
        onRefresh={() => void handleRefreshAll()}
        isRefreshing={isOpportunitiesLoading || isTracksLoading}
      />

      <Card>
        <CardBody className="cr-opp-hero">
          <div>
            <h1 style={{ fontSize: '1.5rem' }}>Opportunity Dashboard</h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 4 }}>
              Explore verified internships, co-ops, and early-career openings aligned
              with your career tracks.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <ButtonLink to="/profile" variant="secondary" size="sm">
              Update Preferences
            </ButtonLink>
            <ButtonLink to="/dashboard" variant="ghost" size="sm">
              Overview Dashboard
            </ButtonLink>
          </div>
        </CardBody>
      </Card>

      <section aria-label="Opportunity feed summary" className="cr-grid-4">
        <StatCard
          label="Open Opportunities"
          value={String(summaryStats.totalCount)}
          hint="Across tracked early-career paths"
          badgeText="Active Feed"
          badgeTone="brand"
          icon={<Briefcase size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Verified / Official"
          value={String(summaryStats.verifiedCount)}
          hint="Screened sources and direct portals"
          badgeText="Screened"
          badgeTone="success"
          icon={<ShieldCheck size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Remote & Hybrid"
          value={String(summaryStats.remoteOrHybridCount)}
          hint="Flexible workplace arrangements"
          badgeText="Flexible"
          badgeTone="info"
          icon={<Globe size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Avg Track Fit"
          value={`${summaryStats.averageFit}%`}
          hint={trackAlignmentHint}
          badgeText="Readiness Fit"
          badgeTone="neutral"
          icon={<Compass size={20} aria-hidden="true" />}
        />
      </section>

      <SearchFiltersPanel
        draftFilters={draftFilters}
        appliedFilters={appliedFilters}
        tracks={tracks}
        isTracksLoading={isTracksLoading}
        tracksError={tracksError}
        onRetryTracks={() => void refreshTracks()}
        onInstantFilterChange={handleInstantFilterChange}
        onDraftChange={handleDraftChange}
        onApplyFilters={handleApplyFilters}
        onClearAll={resetAllFilters}
        onRemoveChip={handleRemoveChip}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        totalMatchingCount={totalMatchingCount}
        isLoadingResults={isOpportunitiesLoading}
      />

      {paginatedOpportunities.length === 0 ? (
        <Card>
          <CardBody className="cr-opp-empty">
            <h2 style={{ fontSize: '1.15rem' }}>No matching opportunities found</h2>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: 520 }}>
              {hasActiveFilters
                ? 'No listings matched your current search or filter combination. Try clearing one or more filters.'
                : 'No opportunities are available in the feed right now. Refresh to check again.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {hasActiveFilters ? (
                <Button variant="secondary" onClick={resetAllFilters}>
                  Clear All Filters
                </Button>
              ) : null}
              <Button variant="primary" onClick={() => void handleRefreshAll()}>
                <RefreshCw size={15} aria-hidden="true" />
                Refresh Feed
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="cr-opp-grid" aria-busy={isOpportunitiesLoading}>
            {paginatedOpportunities.map((opportunity) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                trackLabel={trackLabelMap.get(opportunity.trackId)}
                onViewDetails={handleOpenDetails}
              />
            ))}
          </div>

          {totalPages > 1 ? (
            <nav
              className="cr-pagination"
              aria-label="Opportunity results pagination"
            >
              <Button
                variant="secondary"
                size="sm"
                disabled={effectivePage <= 1}
                onClick={() => handlePageSelect(Math.max(1, effectivePage - 1))}
              >
                Previous
              </Button>

              <div className="cr-pagination__pages">
                {Array.from({ length: totalPages }, (_, index) => {
                  const pageNumber = index + 1;
                  const isActive = pageNumber === effectivePage;
                  return (
                    <Button
                      key={pageNumber}
                      variant={isActive ? 'primary' : 'secondary'}
                      size="sm"
                      aria-label={`Page ${pageNumber}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handlePageSelect(pageNumber)}
                    >
                      {pageNumber}
                    </Button>
                  );
                })}
              </div>

              <Button
                variant="secondary"
                size="sm"
                disabled={effectivePage >= totalPages}
                onClick={() =>
                  handlePageSelect(Math.min(totalPages, effectivePage + 1))
                }
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <OpportunityDetailsModal
        opportunity={selectedOpportunity}
        trackLabel={
          selectedOpportunity
            ? trackLabelMap.get(selectedOpportunity.trackId)
            : undefined
        }
        onClose={handleCloseDetails}
        returnFocusTo={modalTriggerRef.current}
      />
    </DashboardLayout>
  );
}
