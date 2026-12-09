import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import { useStudentProfile } from '../hooks/useStudentProfile';
import type { StudentProfilePayload } from '../types/profile';

describe('useStudentProfile', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('loads profile, saves updates via adapter (omitting id), and supports abort on unmount', async () => {
    let capturedSignal: AbortSignal | undefined;
    const loadLiveProfile = vi.fn((signal?: AbortSignal) => {
      capturedSignal = signal;
      return Promise.resolve(structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD));
    });

    const saveLiveProfile = vi.fn(
      async (profileUpdate): Promise<StudentProfilePayload> => ({
        meta: {
          source: 'api',
          label: 'FastAPI Backend',
          note: 'Saved via live adapter',
          lastUpdated: 'Just now',
        },
        profile: {
          id: 'student-demo-01',
          ...profileUpdate,
        },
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
    expect(saveLiveProfile).toHaveBeenCalledTimes(1);
    expect('id' in saveLiveProfile.mock.calls[0][0]).toBe(false);
    expect(result.current.payload?.profile.fullName).toBe('Updated Student');
    expect(result.current.saveSuccessMessage).toMatch(/saved to backend/i);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });

  it('prevents stale in-flight load or save responses from overwriting resetProfile', async () => {
    let loadSignal: AbortSignal | undefined;
    let resolveLoad: ((value: StudentProfilePayload) => void) | undefined;

    const loadLiveProfile = vi.fn((signal?: AbortSignal) => {
      loadSignal = signal;
      return new Promise<StudentProfilePayload>((resolve) => {
        resolveLoad = resolve;
      });
    });

    const { result } = renderHook(() => useStudentProfile({ loadLiveProfile }));
    expect(loadSignal?.aborted).toBe(false);

    await act(async () => {
      await result.current.resetProfile();
    });

    expect(loadSignal?.aborted).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.payload?.profile.fullName).toBe('Aarav Mehta');

    // Late resolution from the aborted load must NOT overwrite the reset state
    const latePayload = structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
    latePayload.profile.fullName = 'Stale Overwrite';
    await act(async () => {
      resolveLoad?.(latePayload);
      await Promise.resolve();
    });

    expect(result.current.payload?.profile.fullName).toBe('Aarav Mehta');
  });

  it('aborts superseded saveProfile requests and surfaces non-aborted save errors', async () => {
    const saveSignals: AbortSignal[] = [];
    const saveResolvers: Array<(value: StudentProfilePayload) => void> = [];
    const saveRejectors: Array<(reason?: unknown) => void> = [];

    const loadLiveProfile = vi
      .fn()
      .mockResolvedValue(structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD));

    const saveLiveProfile = vi.fn((_update, signal?: AbortSignal) => {
      if (signal) saveSignals.push(signal);
      return new Promise<StudentProfilePayload>((resolve, reject) => {
        saveResolvers.push(resolve);
        saveRejectors.push(reject);
      });
    });

    const { result } = renderHook(() =>
      useStudentProfile({ loadLiveProfile, saveLiveProfile }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const base = result.current.payload!.profile;

    // Start first save, then immediately trigger a second save
    let firstPromise: Promise<boolean>;
    let secondPromise: Promise<boolean>;

    act(() => {
      firstPromise = result.current.saveProfile({ ...base, fullName: 'First Save' });
    });
    expect(result.current.isSaving).toBe(true);
    expect(saveSignals[0].aborted).toBe(false);

    act(() => {
      secondPromise = result.current.saveProfile({ ...base, fullName: 'Second Save' });
    });
    expect(saveSignals[0].aborted).toBe(true);
    expect(saveSignals[1].aborted).toBe(false);

    // Resolving the first (superseded) save must not overwrite or stop isSaving
    const firstPayload = structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD);
    firstPayload.profile.fullName = 'First Save';
    await act(async () => {
      saveResolvers[0]?.(firstPayload);
      const ok = await firstPromise!;
      expect(ok).toBe(false);
    });
    expect(result.current.isSaving).toBe(true);
    expect(result.current.payload?.profile.fullName).toBe('Aarav Mehta');

    // Rejecting the second (active) save surfaces saveError and resets isSaving
    await act(async () => {
      saveRejectors[1]?.(new Error('Network failure'));
      const ok = await secondPromise!;
      expect(ok).toBe(false);
    });
    expect(result.current.isSaving).toBe(false);
    expect(result.current.saveError).toBe('Network failure');
  });
});
