const SESSION_STORAGE_KEY = 'ais_tuke_session_v2';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null | undefined) {
  inMemoryToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function getAuthToken(): string | null {
  if (inMemoryToken) {
    return inMemoryToken;
  }
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed?.token && parsed.token.trim().length > 0 ? parsed.token.trim() : null;
  } catch {
    return null;
  }
}

function buildAuthHeaders(extraHeaders?: HeadersInit, isFormData = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
  };

  if (extraHeaders) {
    if (extraHeaders instanceof Headers) {
      extraHeaders.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(extraHeaders)) {
      extraHeaders.forEach(([key, value]) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, extraHeaders);
    }
  }

  const token = getAuthToken();
  if (token && !headers['Authorization'] && !headers['authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const isFormData = options?.body instanceof FormData;
  const response = await fetch(url, {
    ...options,
    headers: buildAuthHeaders(options?.headers, isFormData),
  });

  if (response.status === 401 && !url.includes('/api/auth/login')) {
    window.dispatchEvent(new CustomEvent('ais:unauthorized'));
  }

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

export async function downloadProtectedFile(url: string, fallbackFileName: string): Promise<void> {
  const token = getAuthToken();
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (response.status === 401) {
    window.dispatchEvent(new CustomEvent('ais:unauthorized'));
    throw new Error('Relácia vypršala. Prihláste sa prosím znova.');
  }
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || errData.message || `Sťahovanie zlyhalo (HTTP ${response.status})`);
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  const resolvedName = utf8Match
    ? decodeURIComponent(utf8Match[1])
    : plainMatch
      ? plainMatch[1]
      : fallbackFileName;

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = resolvedName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(objectUrl);
}

export const apiFetch = apiRequest;
