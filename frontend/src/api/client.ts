export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
    ...options,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.detail || data.message || `Chyba požiadavky (HTTP ${response.status})`) as Error & {
      status?: number;
      missingPrerequisites?: string[];
    };
    error.status = response.status;
    if (Array.isArray(data.missingPrerequisites)) {
      error.missingPrerequisites = data.missingPrerequisites;
    }
    throw error;
  }
  return data as T;
}

export const apiFetch = apiRequest;

