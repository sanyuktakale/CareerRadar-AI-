import {
  AlertCircle,
  CheckCircle2,
  FilterX,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { CareerTrackOption } from '../../types/career';
import type {
  OpportunityCompensationFilter,
  OpportunityFilterState,
  OpportunityJobType,
  OpportunitySortBy,
  OpportunitySortOrder,
  OpportunityVerificationStatus,
  OpportunityWorkMode,
} from '../../types/opportunity';
import {
  DOMAIN_FILTER_OPTIONS,
  DURATION_FILTER_OPTIONS,
  QUICK_SKILL_SUGGESTIONS,
  getActiveFilterChips,
  hasNonDefaultSort,
  normalizeSkillList,
  type ActiveFilterChip,
} from '../../utils/opportunityFilters';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardBody } from '../ui/Card';

const WORK_MODE_OPTIONS: OpportunityWorkMode[] = ['Remote', 'Hybrid', 'On-site'];

const JOB_TYPE_OPTIONS: Array<{ value: OpportunityJobType; label: string }> = [
  { value: 'Internship', label: 'Internship' },
  { value: 'Full-Time', label: 'Full-Time (Job)' },
  { value: 'Co-op', label: 'Co-op' },
  { value: 'Apprenticeship', label: 'Apprenticeship' },
];

const VERIFICATION_OPTIONS: OpportunityVerificationStatus[] = [
  'Verified',
  'Official Source',
  'Pending Verification',
];

const COMPENSATION_OPTIONS: Array<{
  value: OpportunityCompensationFilter;
  label: string;
}> = [
  { value: 'all', label: 'All Compensation' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'not-disclosed', label: 'Not disclosed' },
];

const SORT_OPTIONS: Array<{ value: OpportunitySortBy; label: string }> = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'readinessFit', label: 'Readiness Fit' },
  { value: 'deadline', label: 'Application Deadline' },
  { value: 'recent', label: 'Recently Checked' },
];

const SORT_ORDER_OPTIONS: Array<{ value: OpportunitySortOrder; label: string }> = [
  { value: 'desc', label: 'Descending (Highest / Latest)' },
  { value: 'asc', label: 'Ascending (Lowest / Earliest)' },
];

interface SearchFiltersPanelProps {
  draftFilters: OpportunityFilterState;
  appliedFilters: OpportunityFilterState;
  tracks: CareerTrackOption[];
  isTracksLoading: boolean;
  tracksError: string | null;
  onRetryTracks: () => void;
  onInstantFilterChange: (patch: Partial<OpportunityFilterState>) => void;
  onDraftChange: (patch: Partial<OpportunityFilterState>) => void;
  onApplyFilters: (overrideSkills?: string[]) => void;
  onClearAll: () => void;
  onRemoveChip: (chip: ActiveFilterChip) => void;
  rangeStart: number;
  rangeEnd: number;
  totalMatchingCount: number;
  isLoadingResults: boolean;
}

/**
 * Multi-facet search and filter panel aligned with GET /api/v1/opportunities,
 * supporting combined filters, individual chip removal, Apply Filters, Clear All,
 * and responsive desktop/mobile layout.
 */
export function SearchFiltersPanel({
  draftFilters,
  appliedFilters,
  tracks,
  isTracksLoading,
  tracksError,
  onRetryTracks,
  onInstantFilterChange,
  onDraftChange,
  onApplyFilters,
  onClearAll,
  onRemoveChip,
  rangeStart,
  rangeEnd,
  totalMatchingCount,
  isLoadingResults,
}: SearchFiltersPanelProps) {
  const advancedPanelId = useId();
  const mobilePanelId = useId();
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  const activeChips = getActiveFilterChips(appliedFilters, tracks);
  const hasPendingDraftChanges =
    draftFilters.domain !== appliedFilters.domain ||
    draftFilters.role.trim() !== appliedFilters.role.trim() ||
    draftFilters.location.trim() !== appliedFilters.location.trim() ||
    draftFilters.compensation !== appliedFilters.compensation ||
    draftFilters.duration !== appliedFilters.duration ||
    draftFilters.company.trim() !== appliedFilters.company.trim() ||
    draftFilters.sortBy !== appliedFilters.sortBy ||
    draftFilters.sortOrder !== appliedFilters.sortOrder ||
    draftFilters.skills.join(',').toLowerCase() !==
      appliedFilters.skills.join(',').toLowerCase();
  const canClearOrReset =
    activeChips.length > 0 ||
    hasPendingDraftChanges ||
    skillInput.trim() !== '' ||
    hasNonDefaultSort(appliedFilters) ||
    hasNonDefaultSort(draftFilters);

  const closeMobilePanelIfNarrow = () => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 768px)').matches
    ) {
      setMobileFiltersOpen(false);
    }
  };

  const handleToggleMobilePanel = () => {
    setMobileFiltersOpen((prev) => {
      const next = !prev;
      if (next) {
        setShowAdvanced(true);
      }
      return next;
    });
  };

  const handleClearAllClick = () => {
    setSkillInput('');
    onClearAll();
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    onDraftChange({
      skills: normalizeSkillList([...draftFilters.skills, ...trimmed.split(',')]),
    });
    setSkillInput('');
  };

  const handleSkillKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddSkill();
    }
  };

  const handleToggleQuickSkill = (skill: string) => {
    const exists = draftFilters.skills.some(
      (item) => item.toLowerCase() === skill.toLowerCase(),
    );
    const nextSkills = exists
      ? draftFilters.skills.filter(
          (item) => item.toLowerCase() !== skill.toLowerCase(),
        )
      : normalizeSkillList([...draftFilters.skills, skill]);
    onDraftChange({ skills: nextSkills });
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedSkill = skillInput.trim();
    if (trimmedSkill) {
      const nextSkills = normalizeSkillList([
        ...draftFilters.skills,
        ...trimmedSkill.split(','),
      ]);
      setSkillInput('');
      onDraftChange({ skills: nextSkills });
      onApplyFilters(nextSkills);
      closeMobilePanelIfNarrow();
      return;
    }
    onApplyFilters();
    closeMobilePanelIfNarrow();
  };

  return (
    <Card>
      <CardBody className="cr-opp-filters-wrap">
        {tracksError ? (
          <div className="cr-alert cr-alert--error" role="alert">
            <AlertCircle
              size={18}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: 2 }}
            />
            <div style={{ flex: 1 }}>
              <strong>Unable to load career tracks:</strong> {tracksError}
            </div>
            <Button variant="secondary" size="sm" onClick={onRetryTracks}>
              <RefreshCw size={14} aria-hidden="true" />
              Retry Tracks
            </Button>
          </div>
        ) : null}

        <div className="cr-opp-mobile-bar">
          <div className="cr-opp-mobile-bar__summary">
            <span className="cr-opp-mobile-bar__title">Search &amp; Filters</span>
            {activeChips.length > 0 ? (
              <Badge tone="brand">{activeChips.length} active</Badge>
            ) : null}
          </div>
          <button
            ref={mobileToggleRef}
            type="button"
            className="cr-btn cr-btn--secondary cr-btn--sm"
            aria-expanded={mobileFiltersOpen}
            aria-controls={mobilePanelId}
            onClick={handleToggleMobilePanel}
          >
            {mobileFiltersOpen ? (
              <>
                <X size={14} aria-hidden="true" />
                Close Filters
              </>
            ) : (
              <>
                <SlidersHorizontal size={14} aria-hidden="true" />
                Open Filters
              </>
            )}
          </button>
        </div>

        <div
          id={mobilePanelId}
          className={`cr-opp-filters-panel ${
            mobileFiltersOpen
              ? 'cr-opp-filters-panel--open'
              : 'cr-opp-filters-panel--collapsed'
          }`}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && mobileFiltersOpen) {
              setMobileFiltersOpen(false);
              mobileToggleRef.current?.focus();
            }
          }}
        >
          <div className="cr-opp-filters-header">
          <div className="cr-opp-filters">
            <div className="cr-field cr-opp-filters__search">
              <label htmlFor="opp-search" className="cr-field__label">
                Search opportunities
              </label>
              <div className="cr-opp-search-box">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="cr-opp-search-icon"
                />
                <input
                  id="opp-search"
                  type="search"
                  className="cr-input cr-opp-search-input"
                  value={draftFilters.q}
                  onChange={(event) =>
                    onInstantFilterChange({ q: event.target.value })
                  }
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
                value={draftFilters.trackId}
                disabled={
                  Boolean(tracksError) || (isTracksLoading && tracks.length === 0)
                }
                aria-busy={isTracksLoading}
                onChange={(event) =>
                  onInstantFilterChange({ trackId: event.target.value })
                }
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
                value={draftFilters.workMode}
                onChange={(event) =>
                  onInstantFilterChange({
                    workMode: event.target.value as OpportunityFilterState['workMode'],
                  })
                }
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
                value={draftFilters.opportunityType}
                onChange={(event) =>
                  onInstantFilterChange({
                    opportunityType: event.target
                      .value as OpportunityFilterState['opportunityType'],
                  })
                }
              >
                <option value="all">All Types</option>
                {JOB_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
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
                value={draftFilters.verificationStatus}
                onChange={(event) =>
                  onInstantFilterChange({
                    verificationStatus: event.target
                      .value as OpportunityFilterState['verificationStatus'],
                  })
                }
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

          <div className="cr-opp-advanced-toggle-row">
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={showAdvanced}
              aria-controls={advancedPanelId}
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              {showAdvanced ? 'Hide Advanced Filters' : 'Show Advanced Filters'}
              {activeChips.length > 0 ? (
                <Badge tone="brand">{activeChips.length}</Badge>
              ) : null}
            </Button>

            <span className="cr-field__hint">
              {hasPendingDraftChanges
                ? 'Filter or sort changes ready — click Apply Filters.'
                : 'Refine by domain, role, skills, pay, duration, company, or sorting.'}
            </span>
          </div>
        </div>

        {showAdvanced ? (
          <form
            id={advancedPanelId}
            className="cr-opp-advanced-form"
            aria-label="Advanced search filters"
            onSubmit={handleFormSubmit}
          >
            <div className="cr-opp-advanced-grid">
              <div className="cr-field">
                <label htmlFor="opp-domain-filter" className="cr-field__label">
                  Domain
                </label>
                <select
                  id="opp-domain-filter"
                  className="cr-select"
                  value={draftFilters.domain}
                  onChange={(event) =>
                    onDraftChange({ domain: event.target.value })
                  }
                >
                  <option value="all">All Domains</option>
                  {DOMAIN_FILTER_OPTIONS.map((domain) => (
                    <option key={domain} value={domain}>
                      {domain}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cr-field">
                <label htmlFor="opp-role-filter" className="cr-field__label">
                  Job Role
                </label>
                <input
                  id="opp-role-filter"
                  type="text"
                  className="cr-input"
                  value={draftFilters.role}
                  onChange={(event) => onDraftChange({ role: event.target.value })}
                  placeholder="e.g. Frontend, AI Developer..."
                  maxLength={120}
                />
              </div>

              <div className="cr-field">
                <label htmlFor="opp-location-filter" className="cr-field__label">
                  Location
                </label>
                <input
                  id="opp-location-filter"
                  type="text"
                  className="cr-input"
                  value={draftFilters.location}
                  onChange={(event) =>
                    onDraftChange({ location: event.target.value })
                  }
                  placeholder="e.g. Remote, Boston, Bengaluru..."
                  maxLength={120}
                />
              </div>

              <div className="cr-field">
                <label htmlFor="opp-compensation-filter" className="cr-field__label">
                  Compensation Type
                </label>
                <select
                  id="opp-compensation-filter"
                  className="cr-select"
                  value={draftFilters.compensation}
                  onChange={(event) =>
                    onDraftChange({
                      compensation: event.target
                        .value as OpportunityCompensationFilter,
                    })
                  }
                >
                  {COMPENSATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cr-field">
                <label htmlFor="opp-duration-filter" className="cr-field__label">
                  Internship Duration
                </label>
                <select
                  id="opp-duration-filter"
                  className="cr-select"
                  value={draftFilters.duration}
                  onChange={(event) =>
                    onDraftChange({ duration: event.target.value })
                  }
                >
                  <option value="all">All Durations</option>
                  {DURATION_FILTER_OPTIONS.map((duration) => (
                    <option key={duration} value={duration}>
                      {duration}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cr-field">
                <label htmlFor="opp-company-filter" className="cr-field__label">
                  Company
                </label>
                <input
                  id="opp-company-filter"
                  type="text"
                  className="cr-input"
                  value={draftFilters.company}
                  onChange={(event) =>
                    onDraftChange({ company: event.target.value })
                  }
                  placeholder="e.g. Northstar, SignalMesh..."
                  maxLength={120}
                />
              </div>
            </div>

            <div className="cr-opp-sort-row">
              <div className="cr-field">
                <label htmlFor="opp-sort-filter" className="cr-field__label">
                  Sort By
                </label>
                <select
                  id="opp-sort-filter"
                  className="cr-select"
                  value={draftFilters.sortBy}
                  onChange={(event) =>
                    onDraftChange({
                      sortBy: event.target.value as OpportunitySortBy,
                    })
                  }
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cr-field">
                <label htmlFor="opp-sort-order-filter" className="cr-field__label">
                  Sort Order
                </label>
                <select
                  id="opp-sort-order-filter"
                  className="cr-select"
                  value={draftFilters.sortOrder}
                  onChange={(event) =>
                    onDraftChange({
                      sortOrder: event.target.value as OpportunitySortOrder,
                    })
                  }
                >
                  {SORT_ORDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cr-opp-skills-filter">
              <div className="cr-field">
                <label htmlFor="opp-skill-input" className="cr-field__label">
                  Skills
                </label>
                <div className="cr-input-row">
                  <input
                    id="opp-skill-input"
                    type="text"
                    className="cr-input"
                    value={skillInput}
                    onChange={(event) => setSkillInput(event.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    placeholder="Add skill filter (e.g. React, Python, SQL)..."
                    maxLength={120}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAddSkill}
                    disabled={!skillInput.trim()}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add Skill
                  </Button>
                </div>
              </div>

              <div className="cr-opp-quick-skills" aria-label="Suggested skills">
                {QUICK_SKILL_SUGGESTIONS.map((skill) => {
                  const selected = draftFilters.skills.some(
                    (item) => item.toLowerCase() === skill.toLowerCase(),
                  );
                  return (
                    <button
                      key={skill}
                      type="button"
                      className={`cr-chip ${selected ? 'cr-chip--active' : ''}`.trim()}
                      aria-pressed={selected}
                      onClick={() => handleToggleQuickSkill(skill)}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              {draftFilters.skills.length > 0 ? (
                <div className="cr-chip-list" aria-label="Selected skill filters in form">
                  {draftFilters.skills.map((skill) => (
                    <span key={skill} className="cr-tag">
                      <span>{skill}</span>
                      <button
                        type="button"
                        className="cr-tag__remove"
                        aria-label={`Remove skill filter ${skill}`}
                        onClick={() =>
                          onDraftChange({
                            skills: draftFilters.skills.filter(
                              (item) => item.toLowerCase() !== skill.toLowerCase(),
                            ),
                          })
                        }
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="cr-opp-form-actions">
              <div className="cr-opp-form-status">
                {hasPendingDraftChanges ? (
                  <Badge tone="warning">Unapplied filter changes</Badge>
                ) : (
                  <span className="cr-field__hint">
                    Combine filters above and click Apply Filters to update results.
                  </span>
                )}
              </div>

              <div className="cr-opp-card__actions">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAllClick}
                  disabled={!canClearOrReset}
                >
                  <FilterX size={15} aria-hidden="true" />
                  Clear All
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Apply Filters
                </Button>
              </div>
            </div>
          </form>
        ) : null}
        </div>

        {activeChips.length > 0 ? (
          <div
            className="cr-opp-active-chips"
            aria-label="Active selected filters"
          >
            <span className="cr-opp-active-chips__label">
              Selected filters ({activeChips.length}):
            </span>
            <div className="cr-chip-list">
              {activeChips.map((chip) => (
                <button
                  key={`${chip.key}-${chip.valueLabel}`}
                  type="button"
                  className="cr-tag cr-tag--removable"
                  aria-label={`Remove ${chip.label}: ${chip.valueLabel}`}
                  onClick={() => onRemoveChip(chip)}
                >
                  <span>
                    <strong>{chip.label}:</strong> {chip.valueLabel}
                  </span>
                  <X size={13} aria-hidden="true" className="cr-tag__remove-icon" />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="cr-opp-results-bar">
          <p className="cr-opp-results-count">
            {isLoadingResults ? (
              <span role="status">Updating opportunity results...</span>
            ) : (
              <>
                Showing <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong> of{' '}
                <strong>{totalMatchingCount}</strong> opportunities
              </>
            )}
          </p>
          {activeChips.length > 0 || hasNonDefaultSort(appliedFilters) ? (
            <Button variant="ghost" size="sm" onClick={handleClearAllClick}>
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
  );
}
