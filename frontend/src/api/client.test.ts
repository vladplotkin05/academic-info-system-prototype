import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, getAuthToken, setAuthToken } from './client';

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

  const respond = (status: number, body: unknown, ok = status >= 200 && status < 300) =>
    vi.fn().mockResolvedValue({ status, ok, json: async () => body });

  it('204 No Content vráti undefined bez parsovania tela', async () => {
    const json = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 204, ok: true, json }));
    await expect(apiFetch('/api/x', { method: 'DELETE' })).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it.each([
    [{ detail: 'Izba B/412 je plná' }, 'Izba B/412 je plná'],
    [{ message: 'Chyba servera' }, 'Chyba servera'],
    [{}, 'Chyba požiadavky (HTTP 409)'],
  ])('chyba %j → správa %s a status 409', async (body, message) => {
    vi.stubGlobal('fetch', respond(409, body));
    await expect(apiFetch('/api/x')).rejects.toMatchObject({ message, status: 409 });
  });

  it('chýbajúce prerekvizity sa prenesú do chyby', async () => {
    vi.stubGlobal('fetch', respond(422, { detail: 'Chýba prerekvizita', missingPrerequisites: ['PRO1'] }));
    await expect(apiFetch('/api/enrollments')).rejects.toMatchObject({ missingPrerequisites: ['PRO1'] });
  });

  it('401 mimo prihlásenia vyvolá udalosť ais:unauthorized', async () => {
    const listener = vi.fn();
    window.addEventListener('ais:unauthorized', listener);
    vi.stubGlobal('fetch', respond(401, { detail: 'Neplatný token' }));
    await expect(apiFetch('/api/courses')).rejects.toThrow('Neplatný token');
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('ais:unauthorized', listener);
  });

  it('401 pri prihlásení udalosť nevyvolá (zlé heslo nie je vypršaná relácia)', async () => {
    const listener = vi.fn();
    window.addEventListener('ais:unauthorized', listener);
    vi.stubGlobal('fetch', respond(401, { detail: 'Nesprávne heslo' }));
    await expect(apiFetch('/api/auth/login', { method: 'POST' })).rejects.toThrow();
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener('ais:unauthorized', listener);
  });

  it('pri FormData neposiela Content-Type (prehliadač doplní boundary)', async () => {
    const fetchMock = respond(200, {});
    vi.stubGlobal('fetch', fetchMock);
    await apiFetch('/api/submissions', { method: 'POST', body: new FormData() });
    expect(fetchMock.mock.calls[0][1]?.headers).not.toHaveProperty('Content-Type');
  });

  it('token sa načíta z localStorage, ak nie je v pamäti', () => {
    localStorage.setItem('ais_tuke_session_v2', JSON.stringify({ token: '  ulozeny-token ' }));
    expect(getAuthToken()).toBe('ulozeny-token');
    localStorage.removeItem('ais_tuke_session_v2');
  });

  it('poškodený záznam v localStorage nevyhodí výnimku', () => {
    localStorage.setItem('ais_tuke_session_v2', '{nie je json');
    expect(getAuthToken()).toBeNull();
    localStorage.removeItem('ais_tuke_session_v2');
  });

  it('prázdny token sa neuloží', () => {
    setAuthToken('   ');
    expect(getAuthToken()).toBeNull();
  });
});
