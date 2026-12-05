export interface FrontendRuntimeConfig {
  apiBaseUrl: string;
  useSampleData: boolean;
}

/**
 * Reads Vite environment variables safely without hardcoding backend endpoints.
 */
export function getRuntimeConfig(): FrontendRuntimeConfig {
  const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const rawSampleFlag = import.meta.env.VITE_USE_SAMPLE_DATA;

  const apiBaseUrl = typeof rawBaseUrl === 'string' ? rawBaseUrl.trim().replace(/\/+$/, '') : '';
  // Default to sample mode until backend URL & explicit live-mode flag are provided.
  const useSampleData = rawSampleFlag !== 'false' || apiBaseUrl.length === 0;

  return {
    apiBaseUrl,
    useSampleData,
  };
}
