import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import * as configModule from '../services/config';
import {
  fetchStudentProfile,
  PROFILE_DRAFT_STORAGE_KEY,
  resetStudentProfile,
  saveStudentProfile,
} from '../services/profileService';

describe('profileService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('loads sample defaults and persists/resets local drafts in sample mode', async () => {
    const initial = await fetchStudentProfile();
    expect(initial.meta.source).toBe('sample');
    expect(initial.profile.fullName).toBe('Aarav Mehta');

    const updatedProfile = {
      ...structuredClone(initial.profile),
      fullName: 'Sanyukta Kale',
      graduationYear: 2026,
    };

    const saved = await saveStudentProfile(updatedProfile);
    expect(saved.profile.fullName).toBe('Sanyukta Kale');
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).not.toBeNull();

    const reloaded = await fetchStudentProfile();
    expect(reloaded.profile.fullName).toBe('Sanyukta Kale');
    expect(reloaded.profile.graduationYear).toBe(2026);

    const reset = await resetStudentProfile();
    expect(reset.profile.fullName).toBe('Aarav Mehta');
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('forwards AbortSignal to live adapters and rejects unconfigured live mode cleanly', async () => {
    const controller = new AbortController();
    const loadLiveProfile = vi
      .fn()
      .mockResolvedValue(structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD));
    const saveLiveProfile = vi
      .fn()
      .mockResolvedValue(structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD));

    const loaded = await fetchStudentProfile({
      signal: controller.signal,
      loadLiveProfile,
    });
    expect(loadLiveProfile).toHaveBeenCalledWith(controller.signal);
    expect(loaded.meta.source).toBe('api');

    const saved = await saveStudentProfile(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile, {
      signal: controller.signal,
      saveLiveProfile,
    });
    expect(saveLiveProfile).toHaveBeenCalledWith(
      SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
      controller.signal,
    );
    expect(saved.meta.source).toBe('api');

    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });

    await expect(fetchStudentProfile()).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
    });
  });
});
