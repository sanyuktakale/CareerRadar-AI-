import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import { useStudentProfile } from '../hooks/useStudentProfile';
import type { StudentProfilePayload } from '../types/profile';

describe('useStudentProfile', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('loads profile, saves updates via adapter, and supports abort on unmount', async () => {
    let capturedSignal: AbortSignal | undefined;
    const loadLiveProfile = vi.fn((signal?: AbortSignal) => {
      capturedSignal = signal;
      return Promise.resolve(structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD));
    });

    const saveLiveProfile = vi.fn(
      async (profile): Promise<StudentProfilePayload> => ({
        meta: {
          source: 'api',
          label: 'FastAPI Backend',
          note: 'Saved via live adapter',
          lastUpdated: 'Just now',
        },
        profile,
      }),
    );

    const { result, unmount } = renderHook(() =>
      useStudentProfile({ loadLiveProfile, saveLiveProfile }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(capturedSignal).toBeInstanceOf(AbortSignal);
    expect(result.current.payload?.profile.fullName).toBe('Aarav Mehta');

    let didSave = false;
    await act(async () => {
      didSave = await result.current.saveProfile({
        ...result.current.payload!.profile,
        fullName: 'Updated Student',
      });
    });

    expect(didSave).toBe(true);
    expect(result.current.payload?.profile.fullName).toBe('Updated Student');
    expect(result.current.saveSuccessMessage).toMatch(/saved to backend/i);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
