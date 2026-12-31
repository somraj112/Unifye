import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useAuth } from '../src/context/AuthContext';
import { AuthProvider } from '../src/context/AuthProvider';
import api, { setApiToken } from '../src/services/api';
import Login from '../src/pages/Login';
import Signup from '../src/pages/Signup';
import ProtectedRoute from '../src/components/ProtectedRoute';
import Feed from '../src/pages/Feed';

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

function delayedLogins() {
  const pending = [];
  const posts = [];
  api.defaults.adapter = config => {
    if (config.url === '/posts') {
      if (config.method === 'post') posts.push(config);
      return Promise.resolve({ data: { posts: [], nextCursor: null } });
    }
    if (config.url === '/auth/logout') return Promise.resolve({ data: {} });
    return new Promise(resolve => pending.push(name => resolve({
      data: { user: { _id: name, name }, token: name },
    })));
  };
  return { pending, posts };
}

it('keeps the second login and submits its draft as that account when a previous login returns late', async () => {
  const { pending, posts } = delayedLogins();
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/feed" element={<Feed />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
  function submit(email) {
    fireEvent.change(document.querySelector('[name="email"]'), { target: { value: email } });
    fireEvent.change(document.querySelector('[name="password"]'), { target: { value: 'sample' } });
    fireEvent.click(document.querySelector('button[type="submit"]'));
  }
  submit('a@example.invalid');
  fireEvent.click(screen.getByRole('link', { name: /Create an account/ }));
  fireEvent.click(screen.getByRole('link', { name: /Sign in/ }));
  submit('b@example.invalid');
  await act(async () => pending[1]('B'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Draft by B' } });
  await act(async () => pending[0]('A'));
  expect(sessionStorage.getItem('token')).toBe('B');
  fireEvent.click(screen.getByRole('button', { name: 'Post' }));
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0].headers.Authorization).toBe('Bearer B');
  expect(posts[0].data.get('content')).toBe('Draft by B');
});

it('an older signup cannot replace a newer temporary login in either storage area', async () => {
  const { pending } = delayedLogins();
  const { result } = mount();
  const older = result.current.register({ name: 'A' });
  const latest = result.current.login({ name: 'B' }, false);
  await act(async () => { pending[1]('B'); await latest; });
  await act(async () => { pending[0]('A'); await older; });
  expect(result.current.user.name).toBe('B');
  expect(localStorage.getItem('token')).toBeNull();
  expect(sessionStorage.getItem('token')).toBe('B');
  expect(api.defaults.headers.common.Authorization).toBe('Bearer B');
});

it('remounts the protected feed without the previous student’s draft on a real account switch', async () => {
  const { pending } = delayedLogins();
  function SwitchAccount() {
    const { login, user } = useAuth();
    return <button onClick={() => login({}, false)}>Switch from {user?.name}</button>;
  }
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/feed']}>
        <SwitchAccount />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/feed" element={<Feed />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
  fireEvent.change(document.querySelector('[name="email"]'), { target: { value: 'a@example.invalid' } });
  fireEvent.change(document.querySelector('[name="password"]'), { target: { value: 'sample' } });
  fireEvent.click(document.querySelector('button[type="submit"]'));
  await act(async () => pending[0]('A'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Draft by A' } });
  fireEvent.click(screen.getByRole('button', { name: 'Switch from A' }));
  await act(async () => pending[1]('B'));
  expect(screen.getByRole('textbox').value).toBe('');
  expect(screen.getByRole('button', { name: 'Switch from B' })).toBeTruthy();
});

it('logout while signing in prevents a late response from re-opening the session', async () => {
  const { pending } = delayedLogins();
  const { result } = mount();
  const login = result.current.login({ name: 'A' }, true);
  await act(async () => { await result.current.logout(); });
  await act(async () => { pending[0]('A'); await login; });
  expect(result.current.user).toBeNull();
  expect(result.current.signedOut).toBe(true);
  expect(localStorage.getItem('token')).toBeNull();
  expect(api.defaults.headers.common.Authorization).toBeUndefined();
});

it('does not overwrite a login remembered in another tab while this tab was signing in', async () => {
  const { pending } = delayedLogins();
  const { result } = mount();
  const login = result.current.login({ name: 'A' }, true);
  localStorage.setItem('token', 'B');
  act(() => window.dispatchEvent(new StorageEvent('storage', {
    key: 'token', storageArea: localStorage, newValue: 'B',
  })));
  await act(async () => { pending[0]('A'); await login; });
  expect(result.current.user).toBeNull();
  expect(localStorage.getItem('token')).toBe('B');
  expect(api.defaults.headers.common.Authorization).toBeUndefined();
});

it('leaving the login page cancels its pending navigation and session change', async () => {
  const { pending } = delayedLogins();
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<p>Signup page</p>} />
          <Route path="/feed" element={<p>Feed page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
  fireEvent.change(document.querySelector('[name="email"]'), { target: { value: 'a@example.invalid' } });
  fireEvent.change(document.querySelector('[name="password"]'), { target: { value: 'sample' } });
  fireEvent.click(document.querySelector('button[type="submit"]'));
  fireEvent.click(screen.getByRole('link', { name: /Create an account/ }));
  await act(async () => pending[0]('A'));
  expect(screen.getByText('Signup page')).toBeTruthy();
  expect(sessionStorage.getItem('token')).toBeNull();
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
