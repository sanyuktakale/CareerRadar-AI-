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

export interface OpportunityDetailItem {
  id: string;
  trackId: string;
  title: string;
  companyName: string;
  location: string;
  workMode: OpportunityWorkMode;
  opportunityType: OpportunityJobType;
  compensation?: string;
  duration: string;
  eligibility: string;
  applicationDeadline?: string;
  sourceName: string;
  verificationStatus: OpportunityVerificationStatus;
  applicationUrl: string;
  readinessFit: number;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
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
  workMode?: OpportunityWorkMode;
  opportunityType?: OpportunityJobType;
  verificationStatus?: OpportunityVerificationStatus;
  page?: number;
  pageSize?: number;
}

export interface OpportunityFeedPayload {
  meta: DataSourceMeta;
  opportunities: OpportunityDetailItem[];
  pagination?: OpportunityPagination;
}
