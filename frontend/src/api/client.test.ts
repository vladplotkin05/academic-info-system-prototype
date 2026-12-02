import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, setAuthToken } from './client';

describe('api client', () => {
  afterEach(() => {
    setAuthToken(null);
    vi.unstubAllGlobals();
  });

  it('adds the current bearer token to API requests', async () => {
    setAuthToken('test-jwt-token');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ courses: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/courses');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-jwt-token' }),
      })
    );
  });

  it('does not replace an explicitly supplied authorization header', async () => {
    setAuthToken('stored-token');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/custom', { headers: { Authorization: 'Bearer custom-token' } });

    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Bearer custom-token' });
  });
});
