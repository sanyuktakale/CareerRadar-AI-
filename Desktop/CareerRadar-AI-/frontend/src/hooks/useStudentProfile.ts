import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError } from '../services/apiClient';
import {
  fetchStudentProfile,
  type ProfileServiceAdapter,
  resetStudentProfile,
  saveStudentProfile,
} from '../services/profileService';
import type {
  StudentProfileFormData,
  StudentProfilePayload,
} from '../types/profile';

interface UseStudentProfileResult {
  payload: StudentProfilePayload | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  saveError: string | null;
  saveSuccessMessage: string | null;
  refresh: () => Promise<void>;
  saveProfile: (profile: StudentProfileFormData) => Promise<boolean>;
  resetProfile: () => Promise<void>;
  clearFeedback: () => void;
}

function isAbortLikeError(error: unknown): boolean {
  if (error instanceof ApiClientError && error.code === 'ABORTED') {
    return true;
  }
  return error instanceof DOMException && error.name === 'AbortError';
}

export function useStudentProfile(
  adapter?: ProfileServiceAdapter,
): UseStudentProfileResult {
  const [payload, setPayload] = useState<StudentProfilePayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const adapterRef = useRef<ProfileServiceAdapter | undefined>(adapter);
  adapterRef.current = adapter;

  const isMountedRef = useRef<boolean>(true);
  const loadControllerRef = useRef<AbortController | null>(null);
  const saveControllerRef = useRef<AbortController | null>(null);
  const loadRequestIdRef = useRef<number>(0);
  const saveRequestIdRef = useRef<number>(0);

  const clearFeedback = useCallback(() => {
    setSaveError(null);
    setSaveSuccessMessage(null);
  }, []);

  const load = useCallback(async () => {
    loadControllerRef.current?.abort();
    const controller = new AbortController();
    loadControllerRef.current = controller;
    const requestId = ++loadRequestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const nextPayload = await fetchStudentProfile({
        ...adapterRef.current,
        signal: controller.signal,
      });

      if (
        !isMountedRef.current ||
        controller.signal.aborted ||
        requestId !== loadRequestIdRef.current
      ) {
        return;
      }

      setPayload(nextPayload);
    } catch (err) {
      if (
        !isMountedRef.current ||
        controller.signal.aborted ||
        requestId !== loadRequestIdRef.current ||
        isAbortLikeError(err)
      ) {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to load student profile.';
      setError(message);
    } finally {
      if (
        isMountedRef.current &&
        !controller.signal.aborted &&
        requestId === loadRequestIdRef.current
      ) {
        setIsLoading(false);
      }
    }
  }, []);

  const saveProfile = useCallback(
    async (nextProfile: StudentProfileFormData): Promise<boolean> => {
      // Cancel any stale in-flight load so it cannot overwrite the newer save result.
      loadControllerRef.current?.abort();
      ++loadRequestIdRef.current;

      saveControllerRef.current?.abort();
      const controller = new AbortController();
      saveControllerRef.current = controller;
      const saveId = ++saveRequestIdRef.current;

      setIsSaving(true);
      setIsLoading(false);
      setError(null);
      setSaveError(null);
      setSaveSuccessMessage(null);

      try {
        const updated = await saveStudentProfile(nextProfile, {
          ...adapterRef.current,
          signal: controller.signal,
        });

        if (
          !isMountedRef.current ||
          controller.signal.aborted ||
          saveId !== saveRequestIdRef.current
        ) {
          return false;
        }

        setPayload(updated);
        setSaveSuccessMessage(
          updated.meta.source === 'api'
            ? 'Student profile saved to backend.'
            : 'Student profile saved locally in your browser.',
        );
        return true;
      } catch (err) {
        if (
          !isMountedRef.current ||
          controller.signal.aborted ||
          saveId !== saveRequestIdRef.current ||
          isAbortLikeError(err)
        ) {
          return false;
        }
        const message =
          err instanceof Error ? err.message : 'Unable to save student profile.';
        setSaveError(message);
        return false;
      } finally {
        if (
          isMountedRef.current &&
          !controller.signal.aborted &&
          saveId === saveRequestIdRef.current
        ) {
          setIsSaving(false);
        }
      }
    },
    [],
  );

  const resetProfile = useCallback(async () => {
    // Cancel any in-flight load or save operations so neither can race with reset.
    loadControllerRef.current?.abort();
    saveControllerRef.current?.abort();
    ++loadRequestIdRef.current;
    const resetId = ++saveRequestIdRef.current;

    setIsLoading(false);
    setIsSaving(false);
    setError(null);
    setSaveError(null);
    setSaveSuccessMessage(null);

    try {
      const restored = await resetStudentProfile();
      if (!isMountedRef.current || resetId !== saveRequestIdRef.current) {
        return;
      }
      setPayload(restored);
      setSaveSuccessMessage('Profile reset to sample defaults.');
    } catch (err) {
      if (!isMountedRef.current || resetId !== saveRequestIdRef.current) {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to reset student profile.';
      setSaveError(message);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void load();

    return () => {
      isMountedRef.current = false;
      loadControllerRef.current?.abort();
      saveControllerRef.current?.abort();
    };
  }, [load]);

  return {
    payload,
    isLoading,
    isSaving,
    error,
    saveError,
    saveSuccessMessage,
    refresh: load,
    saveProfile,
    resetProfile,
    clearFeedback,
  };
}
