import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Compass,
  FilterX,
  Globe,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardLayout,
  type DashboardSectionKey,
} from '../components/layout/DashboardLayout';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { OpportunityDetailsModal } from '../components/opportunities/OpportunityDetailsModal';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { DataModeBanner } from '../components/ui/DataModeBanner';
import { StatCard } from '../components/ui/StatCard';
import { useCareerTracks } from '../hooks/useCareerTracks';
import { useOpportunities } from '../hooks/useOpportunities';
import type { TracksServiceAdapter } from '../services/dashboardService';
import type { OpportunityServiceAdapter } from '../services/opportunityService';
import type {
  OpportunityDetailItem,
  OpportunityJobType,
  OpportunityQueryParams,
  OpportunityVerificationStatus,
  OpportunityWorkMode,
} from '../types/opportunity';

interface OpportunitiesPageProps {
  adapter?: OpportunityServiceAdapter;
  tracksAdapter?: TracksServiceAdapter;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 4;

const WORK_MODE_OPTIONS: OpportunityWorkMode[] = ['Remote', 'Hybrid', 'On-site'];
const JOB_TYPE_OPTIONS: OpportunityJobType[] = [
  'Internship',
  'Full-Time',
  'Co-op',
  'Apprenticeship',
];
const VERIFICATION_OPTIONS: OpportunityVerificationStatus[] = [
  'Verified',
  'Official Source',
  'Pending Verification',
];

export function OpportunitiesPage({
  adapter,
  tracksAdapter,
  pageSize,
}: OpportunitiesPageProps) {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState<string>(
    () => adapter?.params?.q ?? '',
  );
  const [selectedTrack, setSelectedTrack] = useState<string>(
    () => adapter?.params?.trackId ?? 'all',
  );
  const [selectedWorkMode, setSelectedWorkMode] = useState<string>(
    () => adapter?.params?.workMode ?? 'all',
  );
  const [selectedJobType, setSelectedJobType] = useState<string>(
    () => adapter?.params?.opportunityType ?? 'all',
  );
  const [selectedVerification, setSelectedVerification] = useState<string>(
    () => adapter?.params?.verificationStatus ?? 'all',
  );
  const [currentPage, setCurrentPage] = useState<number>(() =>
    Math.max(1, Math.floor(adapter?.params?.page ?? 1)),
  );
  const [serverQueryActive, setServerQueryActive] = useState<boolean>(
    Boolean(adapter?.params),
  );
  const serverPageSizeRef = useRef<number | undefined>(adapter?.params?.pageSize);

  const [selectedOpportunity, setSelectedOpportunity] =
    useState<OpportunityDetailItem | null>(null);
  const modalTriggerRef = useRef<HTMLButtonElement | null>(null);

  const resolvedPageSize = useMemo(() => {
    if (pageSize !== undefined) {
      return Math.max(1, Math.floor(pageSize));
    }
    if (serverPageSizeRef.current !== undefined) {
      return Math.max(1, Math.floor(serverPageSizeRef.current));
    }
    return DEFAULT_PAGE_SIZE;
  }, [pageSize]);

  const queryParams = useMemo<OpportunityQueryParams | undefined>(() => {
    if (!serverQueryActive) {
      return adapter?.params;
    }

    const params: OpportunityQueryParams = {
      ...adapter?.params,
      page: currentPage,
      pageSize: resolvedPageSize,
    };

    const trimmedSearch = searchQuery.trim();
    if (trimmedSearch) {
      params.q = trimmedSearch;
    } else {
      delete params.q;
    }

    if (selectedTrack !== 'all') {
      params.trackId = selectedTrack;
    } else {
      delete params.trackId;
    }

    if (selectedWorkMode !== 'all') {
      params.workMode = selectedWorkMode as OpportunityWorkMode;
    } else {
      delete params.workMode;
    }

    if (selectedJobType !== 'all') {
      params.opportunityType = selectedJobType as OpportunityJobType;
    } else {
      delete params.opportunityType;
    }

    if (selectedVerification !== 'all') {
      params.verificationStatus =
        selectedVerification as OpportunityVerificationStatus;
    } else {
      delete params.verificationStatus;
    }

    return params;
  }, [
    adapter?.params,
    serverQueryActive,
    currentPage,
    resolvedPageSize,
    searchQuery,
    selectedTrack,
    selectedWorkMode,
    selectedJobType,
    selectedVerification,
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
  const usesServerPagination = Boolean(
    serverQueryActive ||
      (serverPagination && serverPagination.totalItems > allOpportunities.length),
  );

  if (
    usesServerPagination &&
    serverPagination?.pageSize &&
    serverPagination.pageSize > 0
  ) {
    serverPageSizeRef.current = serverPagination.pageSize;
  }

  const filteredOpportunities = useMemo(() => {
    if (usesServerPagination) {
      return allOpportunities;
    }

    const query = searchQuery.trim().toLowerCase();

    return allOpportunities.filter((item) => {
      if (selectedTrack !== 'all' && item.trackId !== selectedTrack) {
        return false;
      }
      if (selectedWorkMode !== 'all' && item.workMode !== selectedWorkMode) {
        return false;
      }
      if (selectedJobType !== 'all' && item.opportunityType !== selectedJobType) {
        return false;
      }
      if (
        selectedVerification !== 'all' &&
        item.verificationStatus !== selectedVerification
      ) {
        return false;
      }
      if (!query) {
        return true;
      }

      const haystack = [
        item.title,
        item.companyName,
        item.location,
        item.workMode,
        item.opportunityType,
        item.eligibility,
        item.sourceName,
        ...item.requiredSkills,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [
    usesServerPagination,
    allOpportunities,
    searchQuery,
    selectedTrack,
    selectedWorkMode,
    selectedJobType,
    selectedVerification,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedTrack !== 'all' ||
    selectedWorkMode !== 'all' ||
    selectedJobType !== 'all' ||
    selectedVerification !== 'all';

  const totalMatchingCount = usesServerPagination
    ? (serverPagination?.totalItems ?? allOpportunities.length)
    : filteredOpportunities.length;

  const totalPages = Math.max(
    1,
    usesServerPagination
      ? (serverPagination?.totalPages ??
          Math.ceil(totalMatchingCount / resolvedPageSize))
      : Math.ceil(filteredOpportunities.length / resolvedPageSize),
  );
  const effectivePage = usesServerPagination
    ? Math.max(
        1,
        Math.min(serverQueryActive ? currentPage : (serverPagination?.page ?? currentPage), totalPages),
      )
    : Math.max(1, Math.min(currentPage, totalPages));
  const startIndex = (effectivePage - 1) * resolvedPageSize;
  const paginatedOpportunities = usesServerPagination
    ? allOpportunities
    : filteredOpportunities.slice(startIndex, startIndex + resolvedPageSize);

  const summaryStats = useMemo(() => {
    const totalCount =
      serverPagination && serverPagination.totalItems >= allOpportunities.length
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
  }, [allOpportunities, serverPagination]);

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

  const activateServerQueryOnFilterChange = () => {
    if (usesServerPagination) {
      setServerQueryActive(true);
    }
    setCurrentPage(1);
  };

  const handlePageSelect = (targetPage: number) => {
    const clampedPage = Math.max(1, Math.min(totalPages, targetPage));
    if (clampedPage === effectivePage) {
      return;
    }
    if (usesServerPagination) {
      setServerQueryActive(true);
    }
    setCurrentPage(clampedPage);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedTrack('all');
    setSelectedWorkMode('all');
    setSelectedJobType('all');
    setSelectedVerification('all');
    setCurrentPage(1);
    if (usesServerPagination) {
      setServerQueryActive(true);
    }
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

  const activeResponsePage = usesServerPagination
    ? Math.max(1, Math.min(serverPagination?.page ?? effectivePage, totalPages))
    : effectivePage;
  const activeResponsePageSize = usesServerPagination
    ? (serverPagination?.pageSize ?? resolvedPageSize)
    : resolvedPageSize;
  const displayStartIndex = (activeResponsePage - 1) * activeResponsePageSize;
  const rangeStart =
    totalMatchingCount === 0 || allOpportunities.length === 0
      ? 0
      : displayStartIndex + 1;
  const rangeEnd = usesServerPagination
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

      <Card>
        <CardBody className="cr-opp-filters-wrap">
          {tracksError ? (
            <div className="cr-alert cr-alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <strong>Unable to load career tracks:</strong> {tracksError}
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void refreshTracks()}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Retry Tracks
              </Button>
            </div>
          ) : null}

          <div className="cr-opp-filters">
            <div className="cr-field cr-opp-filters__search">
              <label htmlFor="opp-search" className="cr-field__label">
                Search opportunities
              </label>
              <div className="cr-opp-search-box">
                <Search size={16} aria-hidden="true" className="cr-opp-search-icon" />
                <input
                  id="opp-search"
                  type="search"
                  className="cr-input cr-opp-search-input"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    activateServerQueryOnFilterChange();
                  }}
                  placeholder="Role, company, skill, or location..."
                />
              </div>
            </div>

            <div className="cr-field">
              <label htmlFor="opp-track-filter" className="cr-field__label">
                Career Track
              </label>
              <select
                id="opp-track-filter"
                className="cr-select"
                value={selectedTrack}
                disabled={Boolean(tracksError) || (isTracksLoading && tracks.length === 0)}
                aria-busy={isTracksLoading}
                onChange={(event) => {
                  setSelectedTrack(event.target.value);
                  activateServerQueryOnFilterChange();
                }}
              >
                {tracksError ? (
                  <option value="all">Career tracks unavailable</option>
                ) : isTracksLoading && tracks.length === 0 ? (
                  <option value="all">Loading career tracks...</option>
                ) : (
                  <>
                    <option value="all">All Tracks</option>
                    {tracks.map((track) => (
                      <option key={track.id} value={track.id}>
                        {track.label}
                      </option>
                    ))}
                  </>
                )}
              </select>
              {isTracksLoading ? (
                <span role="status" className="cr-field__hint">
                  Loading career tracks...
                </span>
              ) : null}
            </div>

            <div className="cr-field">
              <label htmlFor="opp-mode-filter" className="cr-field__label">
                Work Mode
              </label>
              <select
                id="opp-mode-filter"
                className="cr-select"
                value={selectedWorkMode}
                onChange={(event) => {
                  setSelectedWorkMode(event.target.value);
                  activateServerQueryOnFilterChange();
                }}
              >
                <option value="all">All Modes</option>
                {WORK_MODE_OPTIONS.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>

            <div className="cr-field">
              <label htmlFor="opp-type-filter" className="cr-field__label">
                Opportunity Type
              </label>
              <select
                id="opp-type-filter"
                className="cr-select"
                value={selectedJobType}
                onChange={(event) => {
                  setSelectedJobType(event.target.value);
                  activateServerQueryOnFilterChange();
                }}
              >
                <option value="all">All Types</option>
                {JOB_TYPE_OPTIONS.map((jobType) => (
                  <option key={jobType} value={jobType}>
                    {jobType}
                  </option>
                ))}
              </select>
            </div>

            <div className="cr-field">
              <label htmlFor="opp-verification-filter" className="cr-field__label">
                Verification Status
              </label>
              <select
                id="opp-verification-filter"
                className="cr-select"
                value={selectedVerification}
                onChange={(event) => {
                  setSelectedVerification(event.target.value);
                  activateServerQueryOnFilterChange();
                }}
              >
                <option value="all">All Statuses</option>
                {VERIFICATION_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="cr-opp-results-bar">
            <p className="cr-opp-results-count">
              Showing <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong> of{' '}
              <strong>{totalMatchingCount}</strong> opportunities
            </p>
            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetAllFilters}>
                <FilterX size={15} aria-hidden="true" />
                Reset Filters
              </Button>
            ) : (
              <span className="cr-opp-verified-note">
                <CheckCircle2 size={14} aria-hidden="true" />
                Direct external application links checked for valid HTTP/HTTPS URLs
              </span>
            )}
          </div>
        </CardBody>
      </Card>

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
                  <FilterX size={15} aria-hidden="true" />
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
          <div className="cr-opp-grid">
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
