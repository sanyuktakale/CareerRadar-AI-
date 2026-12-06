import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import type {
  StudentProfileFormData,
  StudentProfilePayload,
} from '../types/profile';
import { ApiClientError } from './apiClient';
import { getRuntimeConfig } from './config';

export const PROFILE_DRAFT_STORAGE_KEY = 'careerradar.studentProfile.v1';

export interface ProfileServiceAdapter {
  signal?: AbortSignal;
  /**
   * Optional future adapter hook: once Rajvardhan adds the Student Profile backend API,
   * pass a loader calling apiRequest(..., { signal }).
   */
  loadLiveProfile?: (signal?: AbortSignal) => Promise<StudentProfilePayload>;
  /**
   * Optional future adapter hook: once Rajvardhan adds the Student Profile save endpoint,
   * pass a saver calling apiRequest(..., { method: 'PUT', body: JSON.stringify(profile), signal }).
   */
  saveLiveProfile?: (
    profile: StudentProfileFormData,
    signal?: AbortSignal,
  ) => Promise<StudentProfilePayload>;
}

function readLocalProfileDraft(): StudentProfilePayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentProfilePayload>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return null;
    }
    return {
      meta: {
        source: 'sample',
        label: 'Local Profile Draft',
        note: 'Loaded your saved local browser draft. Live Student Profile API endpoints are not yet configured.',
        lastUpdated: parsed.meta?.lastUpdated ?? 'Saved locally',
      },
      profile: {
        ...structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile),
        ...parsed.profile,
      },
    };
  } catch {
    return null;
  }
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

  throw new ApiClientError(
    'Live API mode is enabled, but backend Student Profile endpoints are not implemented yet. See docs/STUDENT_PROFILE_API_REQUIREMENTS.md.',
    'NOT_CONFIGURED',
  );
}

/**
 * Persists student profile changes to the live adapter if configured, or saves
 * a local browser draft in Sample/Draft mode.
 */
export async function saveStudentProfile(
  profile: StudentProfileFormData,
  adapter?: ProfileServiceAdapter,
): Promise<StudentProfilePayload> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Profile save request was aborted.', 'ABORTED');
  }

  if (adapter?.saveLiveProfile) {
    const livePayload = await adapter.saveLiveProfile(profile, adapter.signal);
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
      profile: structuredClone(profile),
    };
    writeLocalProfileDraft(nextPayload);
    return nextPayload;
  }

  throw new ApiClientError(
    'Live API mode is enabled, but backend Student Profile save endpoints are not implemented yet.',
    'NOT_CONFIGURED',
  );
}

/**
 * Resets any local profile draft back to the baseline sample fixture.
 */
export async function resetStudentProfile(): Promise<StudentProfilePayload> {
  clearLocalProfileDraft();
  return structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
}
