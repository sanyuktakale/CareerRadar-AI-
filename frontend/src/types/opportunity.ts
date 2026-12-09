import type { DataSourceMeta } from './career';

export type OpportunityWorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type OpportunityJobType =
  | 'Internship'
  | 'Full-Time'
  | 'Co-op'
  | 'Apprenticeship';

export type OpportunityVerificationStatus =
  | 'Verified'
  | 'Official Source'
  | 'Pending Verification';

export type OpportunityCompensationType = 'paid' | 'unpaid';
export type CompensationPreference = OpportunityCompensationType;

export type OpportunityCompensationFilter =
  | 'all'
  | 'paid'
  | 'unpaid'
  | 'not-disclosed';

export type OpportunitySortBy =
  | 'relevance'
  | 'readinessFit'
  | 'deadline'
  | 'recent';

export type OpportunitySortOrder = 'asc' | 'desc';
export type SortOrder = OpportunitySortOrder;

export interface OpportunityDetailItem {
  id: string;
  trackId: string;
  title: string;
  companyName: string;
  location: string;
  workMode: OpportunityWorkMode;
  opportunityType: OpportunityJobType;
  compensation?: string | null;
  duration: string;
  eligibility: string;
  applicationDeadline?: string | null;
  sourceName: string;
  verificationStatus: OpportunityVerificationStatus;
  applicationUrl: string;
  readinessFit: number;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
  domain?: string;
  isPaid?: boolean | null;
  isSample?: boolean;
  lastCheckedAt?: string | null;
}

export interface OpportunityPagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface OpportunityQueryParams {
  q?: string;
  trackId?: string;
  domain?: string;
  role?: string;
  skill?: string;
  location?: string;
  workMode?: OpportunityWorkMode;
  opportunityType?: OpportunityJobType;
  compensationType?: OpportunityCompensationType;
  duration?: string;
  company?: string;
  verificationStatus?: OpportunityVerificationStatus;
  page?: number;
  pageSize?: number;
  sortBy?: OpportunitySortBy;
  sortOrder?: OpportunitySortOrder;
}

export interface OpportunityFilterState {
  q: string;
  trackId: string;
  domain: string;
  role: string;
  skills: string[];
  location: string;
  workMode: 'all' | OpportunityWorkMode;
  opportunityType: 'all' | OpportunityJobType;
  compensation: OpportunityCompensationFilter;
  duration: string;
  company: string;
  verificationStatus: 'all' | OpportunityVerificationStatus;
  sortBy: OpportunitySortBy;
  sortOrder: OpportunitySortOrder;
}

export interface OpportunityFeedPayload {
  meta: DataSourceMeta;
  opportunities: OpportunityDetailItem[];
  pagination?: OpportunityPagination;
}
