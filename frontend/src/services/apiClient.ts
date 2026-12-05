import { getRuntimeConfig } from './config';

export class ApiClientError extends Error {
  readonly status?: number;
  readonly code: 'NOT_CONFIGURED' | 'NETWORK_ERROR' | 'HTTP_ERROR' | 'TIMEOUT';

  constructor(
    message: string,
    code: 'NOT_CONFIGURED' | 'NETWORK_ERROR' | 'HTTP_ERROR' | 'TIMEOUT',
    status?: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Lightweight, reusable HTTP client for future backend API integration.
 * Does not hardcode or assume backend routes.
 */
export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const { apiBaseUrl } = getRuntimeConfig();

  if (!apiBaseUrl) {
    throw new ApiClientError(
      'Backend API base URL is not configured (VITE_API_BASE_URL is empty).',
      'NOT_CONFIGURED',
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${apiBaseUrl}${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? 10000;

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        'HTTP_ERROR',
        response.status,
      );
    }

    return (await response.json()) as TResponse;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError('Request timed out.', 'TIMEOUT');
    }
    throw new ApiClientError('Network error while contacting backend API.', 'NETWORK_ERROR');
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
