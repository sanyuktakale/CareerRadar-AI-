import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiRequest, buildSafeApiUrl } from '../services/apiClient';
import * as configModule from '../services/config';

describe('apiClient', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'https://api.careerradar.test/v1',
      useSampleData: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  describe('buildSafeApiUrl', () => {
    it('builds safe absolute and relative URLs', () => {
      expect(buildSafeApiUrl('https://api.example.com/v1/', 'students/me')).toBe(
        'https://api.example.com/v1/students/me',
      );
      expect(buildSafeApiUrl('/api', '/dashboard')).toBe('/api/dashboard');
    });

    it('rejects unsafe schemes, credentials, empty paths, and absolute path overrides', () => {
      expect(() => buildSafeApiUrl('https://api.example.com', '')).toThrow(ApiClientError);
      expect(() =>
        buildSafeApiUrl('https://api.example.com', 'https://evil.example.com/steal'),
      ).toThrow(ApiClientError);
      expect(() =>
        buildSafeApiUrl('https://api.example.com', '//evil.example.com/steal'),
      ).toThrow(ApiClientError);
      expect(() => buildSafeApiUrl('javascript:alert(1)', '/users')).toThrow(ApiClientError);
      expect(() => buildSafeApiUrl('https://user:pass@api.example.com', '/users')).toThrow(
        ApiClientError,
      );
    });
  });

  it('omits Content-Type on bodyless GET requests and FormData, and sets it on JSON POST', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock;

    await apiRequest('/profile');
    const getHeaders = fetchMock.mock.calls[0][1]?.headers as Headers;
    expect(getHeaders.get('Accept')).toBe('application/json');
    expect(getHeaders.has('Content-Type')).toBe(false);

    await apiRequest('/profile', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aarav' }),
      headers: { Authorization: 'Bearer token-123' },
    });
    const postHeaders = fetchMock.mock.calls[1][1]?.headers as Headers;
    expect(postHeaders.get('Content-Type')).toBe('application/json');
    expect(postHeaders.get('Authorization')).toBe('Bearer token-123');

    const formData = new FormData();
    formData.append('file', new Blob(['resume']), 'resume.txt');
    await apiRequest('/resume', { method: 'POST', body: formData });
    const formHeaders = fetchMock.mock.calls[2][1]?.headers as Headers;
    expect(formHeaders.has('Content-Type')).toBe(false);
  });

  it('handles HTTP 204 No Content without throwing a JSON parse error', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const result = await apiRequest<void>('/milestones/1', { method: 'DELETE' });
    expect(result).toBeUndefined();
  });

  it('throws HTTP_ERROR on non-ok status and ABORTED when caller aborts', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Server error' }), { status: 500 }),
    );

    await expect(apiRequest('/profile')).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 500,
    });

    const controller = new AbortController();
    controller.abort();
    await expect(
      apiRequest('/profile', { signal: controller.signal }),
    ).rejects.toMatchObject({
      code: 'ABORTED',
    });
  });
});
