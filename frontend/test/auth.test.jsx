import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import api, { setApiToken } from '../src/services/api';

const originalAdapter = api.defaults.adapter;
const mount = () => renderHook(useAuth, { wrapper: AuthProvider });

beforeEach(() => {
  // Use the browser fixture's storage even on Node versions that expose Web Storage.
  vi.stubGlobal('localStorage', globalThis.jsdom.window.localStorage);
  vi.stubGlobal('sessionStorage', globalThis.jsdom.window.sessionStorage);
  api.defaults.adapter = vi.fn(async config => {
    const name = JSON.parse(config.data || '{}').name;
    return { data: { user: { name }, token: name, me: { name: 'A' } } };
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  setApiToken(null);
  api.defaults.adapter = originalAdapter;
});

it('switches between remembered and temporary accounts and sends the displayed account', async () => {
  const { result } = mount();
  for (const [name, remember] of [['A', true], ['B', false], ['C', true]]) {
    sessionStorage.setItem('unifye.calendarVerifier', 'previous-attempt');
    await act(async () => { await result.current.login({ name }, remember); });
    expect(sessionStorage.getItem('unifye.calendarVerifier')).toBeNull();
    expect(result.current.user.name).toBe(name);
    expect(localStorage.getItem('token')).toBe(remember ? name : null);
    expect(sessionStorage.getItem('token')).toBe(remember ? null : name);
    await api.get('/posts');
    expect(api.defaults.adapter.mock.lastCall[0].headers.Authorization).toBe('Bearer ' + name);
  }
});

it('signup replaces a previous temporary account', async () => {
  const { result } = mount();
  await act(async () => { await result.current.login({ name: 'A' }, false); });
  await act(async () => { await result.current.register({ name: 'B' }); });
  expect(sessionStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('token')).toBe('B');
  expect(result.current.user.name).toBe('B');
});

it('requires sign-in when old storage contains conflicting accounts', () => {
  localStorage.setItem('token', 'A');
  sessionStorage.setItem('token', 'B');
  const { result } = mount();
  expect(result.current.user).toBeNull();
  expect(api.defaults.adapter).not.toHaveBeenCalled();
  expect(localStorage.getItem('token')).toBeNull();
  expect(sessionStorage.getItem('token')).toBeNull();
});

it('signs out a remembered account when another tab replaces it', async () => {
  localStorage.setItem('token', 'A');
  const { result } = mount();
  await waitFor(() => expect(result.current?.user?.name).toBe('A'));
  localStorage.setItem('token', 'B');
  act(() => window.dispatchEvent(new StorageEvent('storage', {
    key: 'token', storageArea: localStorage, oldValue: 'A', newValue: 'B',
  })));
  expect(result.current.user).toBeNull();
  expect(localStorage.getItem('token')).toBe('B');
  expect(api.defaults.headers.common.Authorization).toBeUndefined();
});

it.each([true, false])('logs out immediately even if the server fails (remember %s)', async remember => {
  const { result, unmount } = mount();
  await act(async () => { await result.current.login({ name: 'A' }, remember); });
  let rejectRequest;
  api.defaults.adapter = () => new Promise((_, reject) => { rejectRequest = reject; });
  let pending;
  sessionStorage.setItem('unifye.calendarVerifier', 'unfinished-attempt');
  act(() => { pending = result.current.logout(); });
  expect(sessionStorage.getItem('unifye.calendarVerifier')).toBeNull();
  expect(result.current.user).toBeNull();
  expect(result.current.signedOut).toBe(true);
  expect(localStorage.getItem('token')).toBeNull();
  expect(sessionStorage.getItem('token')).toBeNull();
  expect(api.defaults.headers.common.Authorization).toBeUndefined();
  rejectRequest(new Error('offline'));
  await expect(pending).resolves.toBe(false);
  unmount();
  expect(mount().result.current.user).toBeNull();
});
