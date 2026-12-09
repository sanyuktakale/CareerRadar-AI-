import { getRuntimeConfig } from './config';

export type ApiClientErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_URL'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'PARSE_ERROR';

export class ApiClientError extends Error {
  readonly status?: number;
  readonly code: ApiClientErrorCode;

  constructor(message: string, code: ApiClientErrorCode, status?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: HeadersInit;
  timeoutMs?: number;
}

const EXPLICIT_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;

function isJsonContentTypeBody(body: BodyInit | null | undefined): boolean {
  if (body === undefined || body === null) {
    return false;
  }
  if (
    typeof FormData !== 'undefined' &&
    body instanceof FormData
  ) {
    return false;
  }
  if (
    typeof URLSearchParams !== 'undefined' &&
    body instanceof URLSearchParams
  ) {
    return false;
  }
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return false;
  }
  return true;
}

/**
 * Validates and constructs the request URL safely, preventing scheme injection
 * or path overrides to untrusted origins.
 */
export function buildSafeApiUrl(apiBaseUrl: string, path: string): string {
  const trimmedBase = apiBaseUrl.trim().replace(/\/+$/, '');
  const trimmedPath = path.trim();

  if (!trimmedPath) {
    throw new ApiClientError('Request path must not be empty.', 'INVALID_URL');
  }

  if (
    trimmedPath.startsWith('//') ||
    trimmedPath.includes('\\') ||
    EXPLICIT_SCHEME_PATTERN.test(trimmedPath)
  ) {
    throw new ApiClientError(
      'Request path must be a relative API path without a URL scheme.',
      'INVALID_URL',
    );
  }

  const normalizedPath = trimmedPath.startsWith('/')
    ? trimmedPath
    : `/${trimmedPath}`;

  if (trimmedBase.startsWith('/')) {
    if (trimmedBase.startsWith('//') || trimmedBase.includes('\\')) {
      throw new ApiClientError('Invalid relative API base URL.', 'INVALID_URL');
    }
    const baseOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost';
    const combined = `${trimmedBase}${normalizedPath}`;
    let parsedRelative: URL;
    try {
      parsedRelative = new URL(combined, baseOrigin);
    } catch {
      throw new ApiClientError('Malformed relative API URL.', 'INVALID_URL');
    }
    if (
      parsedRelative.origin !== baseOrigin ||
      !parsedRelative.pathname.startsWith(trimmedBase)
    ) {
      throw new ApiClientError(
        'Resolved request URL escaped the configured API base path.',
        'INVALID_URL',
      );
    }
    return combined;
  }

  let parsedBase: URL;
  try {
    parsedBase = new URL(trimmedBase);
  } catch {
    throw new ApiClientError('Configured VITE_API_BASE_URL is not a valid URL.', 'INVALID_URL');
  }

  if (parsedBase.protocol !== 'http:' && parsedBase.protocol !== 'https:') {
    throw new ApiClientError(
      'Configured VITE_API_BASE_URL must use http or https.',
      'INVALID_URL',
    );
  }

  if (parsedBase.username || parsedBase.password) {
    throw new ApiClientError(
      'Configured VITE_API_BASE_URL must not embed credentials.',
      'INVALID_URL',
    );
  }

  const basePathPrefix =
    parsedBase.pathname === '/' ? '' : parsedBase.pathname.replace(/\/+$/, '');
  const candidate = `${parsedBase.origin}${basePathPrefix}${normalizedPath}`;

  let resolved: URL;
  try {
    resolved = new URL(candidate);
  } catch {
    throw new ApiClientError('Malformed API request URL.', 'INVALID_URL');
  }

  if (
    resolved.origin !== parsedBase.origin ||
    (basePathPrefix && !resolved.pathname.startsWith(basePathPrefix))
  ) {
    throw new ApiClientError(
      'Resolved request URL escaped the configured API base URL.',
      'INVALID_URL',
    );
  }

  return resolved.toString();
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

  const url = buildSafeApiUrl(apiBaseUrl, path);
  const timeoutMs = options.timeoutMs ?? 10000;

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new ApiClientError('timeoutMs must be a positive number.', 'INVALID_URL');
  }

  const { headers: rawHeaders, signal: externalSignal, timeoutMs: _ignoredTimeout, ...fetchOptions } =
    options;

  if (externalSignal?.aborted) {
    throw new ApiClientError('Request was aborted.', 'ABORTED');
  }

  const headers = new Headers(rawHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (isJsonContentTypeBody(fetchOptions.body) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  let timedOut = false;
  let abortedByCaller = false;

  const onCallerAbort = () => {
    abortedByCaller = true;
    controller.abort();
  };

  externalSignal?.addEventListener('abort', onCallerAbort, { once: true });

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        'HTTP_ERROR',
        response.status,
      );
    }

    if (response.status === 204 || response.status === 205) {
      return undefined as TResponse;
    }

    const contentLength = response.headers?.get('content-length');
    if (contentLength === '0') {
      return undefined as TResponse;
    }

    if (typeof response.text === 'function') {
      const rawText = await response.text();
      if (!rawText.trim()) {
        return undefined as TResponse;
      }
      try {
        return JSON.parse(rawText) as TResponse;
      } catch {
        throw new ApiClientError('Invalid JSON response from backend API.', 'PARSE_ERROR');
      }
    }

    return (await response.json()) as TResponse;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (abortedByCaller) {
      throw new ApiClientError('Request was aborted.', 'ABORTED');
    }
    if (timedOut || (error instanceof DOMException && error.name === 'AbortError')) {
      throw new ApiClientError('Request timed out.', 'TIMEOUT');
    }
    throw new ApiClientError('Network error while contacting backend API.', 'NETWORK_ERROR');
  } finally {
    globalThis.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onCallerAbort);
  }
}
