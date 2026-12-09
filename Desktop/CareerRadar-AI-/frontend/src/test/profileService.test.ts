import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import * as configModule from '../services/config';
import {
  fetchStudentProfile,
  parseStoredProfilePayload,
  PROFILE_DRAFT_STORAGE_KEY,
  readLocalProfileDraft,
  resetStudentProfile,
  saveStudentProfile,
} from '../services/profileService';

describe('profileService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('loads sample defaults, trims strings on save, and persists/resets local drafts', async () => {
    const initial = await fetchStudentProfile();
    expect(initial.meta.source).toBe('sample');
    expect(initial.profile.fullName).toBe('Aarav Mehta');

    const updatedProfile = {
      ...structuredClone(initial.profile),
      fullName: '  Sanyukta Kale  ',
      email: '  sanyukta@university.edu  ',
      major: '  Data Science  ',
      technicalSkills: [' React ', 'react', ' TypeScript '],
      graduationYear: 2026,
    };

    const saved = await saveStudentProfile(updatedProfile);
    expect(saved.profile.fullName).toBe('Sanyukta Kale');
    expect(saved.profile.email).toBe('sanyukta@university.edu');
    expect(saved.profile.major).toBe('Data Science');
    expect(saved.profile.technicalSkills).toEqual(['React', 'TypeScript']);
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).not.toBeNull();

    const reloaded = await fetchStudentProfile();
    expect(reloaded.profile.fullName).toBe('Sanyukta Kale');
    expect(reloaded.profile.graduationYear).toBe(2026);

    const reset = await resetStudentProfile();
    expect(reset.profile.fullName).toBe('Aarav Mehta');
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('rejects corrupted, malformed, or type-invalid localStorage drafts gracefully', async () => {
    // 1. Invalid JSON
    window.localStorage.setItem(PROFILE_DRAFT_STORAGE_KEY, '{not-valid-json');
    expect(readLocalProfileDraft()).toBeNull();
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).toBeNull();

    // 2. Wrong types / invalid enum values
    const tampered = structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
    window.localStorage.setItem(
      PROFILE_DRAFT_STORAGE_KEY,
      JSON.stringify({
        ...tampered,
        profile: {
          ...tampered.profile,
          graduationYear: '2027',
          technicalSkills: 'React',
          degree: 'DoctorateUnknown',
        },
      }),
    );
    expect(readLocalProfileDraft()).toBeNull();
    expect(window.localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY)).toBeNull();

    // 3. Direct schema check helper rejects non-objects and out-of-range fields
    expect(parseStoredProfilePayload(null)).toBeNull();
    expect(
      parseStoredProfilePayload({
        profile: {
          ...tampered.profile,
          email: 'invalid-email',
        },
      }),
    ).toBeNull();

    const fallback = await fetchStudentProfile();
    expect(fallback.profile.fullName).toBe('Aarav Mehta');
  });

  it('forwards AbortSignal, omits server-owned id in PUT payload, and queries live API when configured', async () => {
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

    const saved = await saveStudentProfile(
      {
        ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
        fullName: '  Sanyukta Kale  ',
      },
      {
        signal: controller.signal,
        saveLiveProfile,
      },
    );
    expect(saveLiveProfile).toHaveBeenCalledTimes(1);
    const [sentBody, sentSignal] = saveLiveProfile.mock.calls[0];
    expect(sentSignal).toBe(controller.signal);
    expect('id' in sentBody).toBe(false);
    expect(sentBody.fullName).toBe('Sanyukta Kale');
    expect(saved.meta.source).toBe('api');

    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(SAMPLE_STUDENT_PROFILE_PAYLOAD), {
          status: 200,
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const liveLoaded = await fetchStudentProfile();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://127.0.0.1:8000/api/v1/profile');
    expect(liveLoaded.profile.fullName).toBe('Aarav Mehta');

    const liveSaved = await saveStudentProfile({
      ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
      fullName: '  Sanyukta Kale  ',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toBe('http://127.0.0.1:8000/api/v1/profile');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PUT');
    const parsedPutBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body)) as Record<
      string,
      unknown
    >;
    expect('id' in parsedPutBody).toBe(false);
    expect(parsedPutBody.fullName).toBe('Sanyukta Kale');
    expect(liveSaved.profile.fullName).toBe('Aarav Mehta');
  });
});
