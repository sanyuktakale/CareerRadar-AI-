import {
  ACADEMIC_STANDING_OPTIONS,
  DEGREE_OPTIONS,
  OPPORTUNITY_TYPE_OPTIONS,
  SAMPLE_STUDENT_PROFILE_PAYLOAD,
  WORK_MODE_OPTIONS,
} from '../data/sampleStudentProfile';
import type {
  AcademicStanding,
  DegreeType,
  OpportunityType,
  StudentProfileFormData,
  StudentProfilePayload,
  StudentProfileUpdateInput,
  WorkModePreference,
} from '../types/profile';
import {
  addUniqueTag,
  hasValidationErrors,
  MAX_GRADUATION_YEAR,
  MIN_GRADUATION_YEAR,
  validateStudentProfile,
} from '../utils/profileValidation';
import { ApiClientError, apiRequest } from './apiClient';
import { getRuntimeConfig } from './config';

export const PROFILE_DRAFT_STORAGE_KEY = 'careerradar.studentProfile.v1';

export interface ProfileServiceAdapter {
  signal?: AbortSignal;
  /**
   * Optional future adapter hook: once Rajvardhan adds GET /api/v1/profile,
   * pass a loader calling apiRequest<StudentProfilePayload>('/api/v1/profile', { signal }).
   */
  loadLiveProfile?: (signal?: AbortSignal) => Promise<StudentProfilePayload>;
  /**
   * Optional future adapter hook: once Rajvardhan adds PUT /api/v1/profile,
   * pass a saver calling apiRequest<StudentProfilePayload>('/api/v1/profile', {
   *   method: 'PUT',
   *   body: JSON.stringify(profileUpdate),
   *   signal,
   * }) — server-owned `id` is omitted per docs/STUDENT_PROFILE_API_REQUIREMENTS.md.
   */
  saveLiveProfile?: (
    profileUpdate: StudentProfileUpdateInput,
    signal?: AbortSignal,
  ) => Promise<StudentProfilePayload>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function normalizeStringArray(items: string[]): string[] {
  return items.reduce<string[]>((acc, item) => addUniqueTag(acc, item), []);
}

function isAllowedEnum<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

export function sanitizeProfileForSave(
  profile: StudentProfileFormData,
): StudentProfileFormData {
  return {
    id: profile.id.trim() || SAMPLE_STUDENT_PROFILE_PAYLOAD.profile.id,
    fullName: profile.fullName.trim(),
    email: profile.email.trim(),
    location: profile.location.trim(),
    headline: profile.headline.trim(),
    githubUrl: profile.githubUrl.trim(),
    linkedinUrl: profile.linkedinUrl.trim(),
    portfolioUrl: profile.portfolioUrl.trim(),
    institution: profile.institution.trim(),
    degree: profile.degree,
    major: profile.major.trim(),
    academicStanding: profile.academicStanding,
    graduationYear: profile.graduationYear,
    gpa: profile.gpa.trim(),
    technicalSkills: normalizeStringArray(profile.technicalSkills),
    targetTrackId: profile.targetTrackId.trim(),
    preferredDomains: normalizeStringArray(profile.preferredDomains),
    preferredRoles: normalizeStringArray(profile.preferredRoles),
    opportunityType: profile.opportunityType,
    workMode: profile.workMode,
    preferredLocations: normalizeStringArray(profile.preferredLocations),
    availabilityWindow: profile.availabilityWindow.trim(),
    weeklyStudyHoursGoal: profile.weeklyStudyHoursGoal,
  };
}

export function parseStoredProfilePayload(raw: unknown): StudentProfilePayload | null {
  if (!isPlainRecord(raw) || !isPlainRecord(raw.profile)) {
    return null;
  }

  const candidate = raw.profile;

  const stringFields = [
    'id',
    'fullName',
    'email',
    'location',
    'headline',
    'githubUrl',
    'linkedinUrl',
    'portfolioUrl',
    'institution',
    'major',
    'gpa',
    'targetTrackId',
    'availabilityWindow',
  ] as const;

  for (const key of stringFields) {
    if (typeof candidate[key] !== 'string') {
      return null;
    }
  }

  if (
    !isAllowedEnum<DegreeType>(candidate.degree, DEGREE_OPTIONS) ||
    !isAllowedEnum<AcademicStanding>(candidate.academicStanding, ACADEMIC_STANDING_OPTIONS) ||
    !isAllowedEnum<OpportunityType>(candidate.opportunityType, OPPORTUNITY_TYPE_OPTIONS) ||
    !isAllowedEnum<WorkModePreference>(candidate.workMode, WORK_MODE_OPTIONS)
  ) {
    return null;
  }

  if (
    typeof candidate.graduationYear !== 'number' ||
    !Number.isInteger(candidate.graduationYear) ||
    candidate.graduationYear < MIN_GRADUATION_YEAR ||
    candidate.graduationYear > MAX_GRADUATION_YEAR
  ) {
    return null;
  }

  if (
    typeof candidate.weeklyStudyHoursGoal !== 'number' ||
    !Number.isInteger(candidate.weeklyStudyHoursGoal) ||
    candidate.weeklyStudyHoursGoal < 1 ||
    candidate.weeklyStudyHoursGoal > 60
  ) {
    return null;
  }

  if (
    !isStringArray(candidate.technicalSkills) ||
    !isStringArray(candidate.preferredDomains) ||
    !isStringArray(candidate.preferredRoles) ||
    !isStringArray(candidate.preferredLocations)
  ) {
    return null;
  }

  const sanitized = sanitizeProfileForSave({
    id: candidate.id as string,
    fullName: candidate.fullName as string,
    email: candidate.email as string,
    location: candidate.location as string,
    headline: candidate.headline as string,
    githubUrl: candidate.githubUrl as string,
    linkedinUrl: candidate.linkedinUrl as string,
    portfolioUrl: candidate.portfolioUrl as string,
    institution: candidate.institution as string,
    degree: candidate.degree,
    major: candidate.major as string,
    academicStanding: candidate.academicStanding,
    graduationYear: candidate.graduationYear,
    gpa: candidate.gpa as string,
    technicalSkills: candidate.technicalSkills,
    targetTrackId: candidate.targetTrackId as string,
    preferredDomains: candidate.preferredDomains,
    preferredRoles: candidate.preferredRoles,
    opportunityType: candidate.opportunityType,
    workMode: candidate.workMode,
    preferredLocations: candidate.preferredLocations,
    availabilityWindow: candidate.availabilityWindow as string,
    weeklyStudyHoursGoal: candidate.weeklyStudyHoursGoal,
  });

  if (hasValidationErrors(validateStudentProfile(sanitized))) {
    return null;
  }

  const lastUpdated =
    isPlainRecord(raw.meta) && typeof raw.meta.lastUpdated === 'string'
      ? raw.meta.lastUpdated
      : 'Saved locally';

  return {
    meta: {
      source: 'sample',
      label: 'Local Profile Draft',
      note: 'Loaded your saved local browser draft. Live Student Profile API endpoints are not yet configured.',
      lastUpdated,
    },
    profile: sanitized,
  };
}

function writeLocalProfileDraft(payload: StudentProfilePayload): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PROFILE_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota or private browsing errors cleanly.
  }
}

function clearLocalProfileDraft(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors cleanly.
  }
}

/**
 * Reads and strictly validates any locally stored profile draft.
 * Returns null (and clears invalid data) if missing or malformed.
 */
export function readLocalProfileDraft(): StudentProfilePayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    const validated = parseStoredProfilePayload(parsed);
    if (!validated) {
      clearLocalProfileDraft();
      return null;
    }
    return validated;
  } catch {
    clearLocalProfileDraft();
    return null;
  }
}

/**
 * Fetches student profile data while keeping local sample/draft data strictly
 * separated from future backend API endpoints.
 */
export async function fetchStudentProfile(
  adapter?: ProfileServiceAdapter,
): Promise<StudentProfilePayload> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Profile request was aborted.', 'ABORTED');
  }

  if (adapter?.loadLiveProfile) {
    const livePayload = await adapter.loadLiveProfile(adapter.signal);
    return {
      ...livePayload,
      meta: {
        ...livePayload.meta,
        source: 'api',
      },
    };
  }

  const config = getRuntimeConfig();

  if (config.useSampleData || !config.apiBaseUrl) {
    return readLocalProfileDraft() ?? structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
  }

  return apiRequest<StudentProfilePayload>('/api/v1/profile', {
    signal: adapter?.signal,
  });
}

/**
 * Persists student profile changes to the live adapter if configured (omitting
 * server-owned `id` per API spec), or saves a sanitized local draft in Sample/Draft mode.
 */
export async function saveStudentProfile(
  profile: StudentProfileFormData,
  adapter?: ProfileServiceAdapter,
): Promise<StudentProfilePayload> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Profile save request was aborted.', 'ABORTED');
  }

  const sanitizedProfile = sanitizeProfileForSave(profile);

  if (adapter?.saveLiveProfile) {
    const { id: _omittedId, ...profileUpdate } = sanitizedProfile;
    const livePayload = await adapter.saveLiveProfile(profileUpdate, adapter.signal);
    return {
      ...livePayload,
      meta: {
        ...livePayload.meta,
        source: 'api',
      },
    };
  }

  const config = getRuntimeConfig();

  if (config.useSampleData || !config.apiBaseUrl) {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextPayload: StudentProfilePayload = {
      meta: {
        source: 'sample',
        label: 'Local Profile Draft',
        note: 'Saved locally in your browser. Changes will sync with the backend once Student Profile API endpoints are added.',
        lastUpdated: `Saved locally at ${timestamp}`,
      },
      profile: sanitizedProfile,
    };
    writeLocalProfileDraft(nextPayload);
    return nextPayload;
  }

  const { id: _omittedId, ...profileUpdate } = sanitizedProfile;
  return apiRequest<StudentProfilePayload>('/api/v1/profile', {
    method: 'PUT',
    body: JSON.stringify(profileUpdate),
    signal: adapter?.signal,
  });
}

/**
 * Resets any local profile draft back to the baseline sample fixture,
 * or restores baseline defaults on the backend when running in live mode.
 */
export async function resetStudentProfile(): Promise<StudentProfilePayload> {
  clearLocalProfileDraft();

  const config = getRuntimeConfig();
  if (!config.useSampleData && config.apiBaseUrl) {
    const { id: _omittedId, ...baselineUpdate } = sanitizeProfileForSave(
      SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
    );
    return apiRequest<StudentProfilePayload>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(baselineUpdate),
    });
  }

  return structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
}
