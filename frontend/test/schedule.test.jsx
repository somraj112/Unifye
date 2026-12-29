import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import SchedulePage from '../src/components/Schedule/SchedulePage';
import Schedule from '../src/pages/Schedule';
import scheduleService from '../src/services/schedule.service';
import api from '../src/services/api';

const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  vi.stubGlobal('sessionStorage', globalThis.jsdom.window.sessionStorage);
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addEventListener() {}, removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  api.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
});

function Location() {
  const { pathname, search, hash } = useLocation();
  return <div data-testid="url">{pathname + search + hash}</div>;
}

function returnFromGoogle() {
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/schedule#calendarTicket=one-time-ticket']}>
        <Location />
        <Schedule />
      </MemoryRouter>
    </StrictMode>
  );
}

it('completes consent once in the initiating tab before loading the calendar', async () => {
  const url = 'https://accounts.google.com/example';
  const adapter = vi.fn()
    .mockResolvedValueOnce({ data: { url, codeVerifier: 'tab-proof' } })
    .mockResolvedValueOnce({ data: { googleConnected: true } })
    .mockResolvedValue({ data: [] });
  api.defaults.adapter = adapter;
  expect(await scheduleService.connectGoogle()).toEqual({ url });
  returnFromGoogle();
  await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('/schedule'));
  await waitFor(() => expect(adapter.mock.calls.at(-1)[0].url).toBe('/schedule'));
  const completions = adapter.mock.calls.filter(([req]) => req.url === '/schedule/connect/complete');
  expect(completions).toHaveLength(1);
  expect(completions[0][0].method).toBe('post');
  expect(JSON.parse(completions[0][0].data)).toEqual({
    ticket: 'one-time-ticket', codeVerifier: 'tab-proof',
  });
  expect(await scheduleService.completeGoogle('one-time-ticket')).toBe(false);
});

it('opens a fresh connection prompt on return without the initiating tab proof', async () => {
  api.defaults.adapter = vi.fn().mockResolvedValue({ data: { googleConnected: false } });
  returnFromGoogle();
  await screen.findByText(/Could not verify this Calendar connection/);
  expect(screen.getByTestId('url').textContent).toBe('/schedule?error=google_auth_failed');
  expect(api.defaults.adapter.mock.calls.every(([req]) => req.url === '/schedule')).toBe(true);
});

it('discards the verifier when consent is cancelled', async () => {
  api.defaults.adapter = vi.fn()
    .mockResolvedValueOnce({ data: { url: 'https://accounts.google.com/example', codeVerifier: 'tab-proof' } })
    .mockResolvedValue({ data: { googleConnected: false } });
  await scheduleService.connectGoogle();
  render(<MemoryRouter initialEntries={['/schedule?error=google_auth_failed']}><Schedule /></MemoryRouter>);
  await screen.findByText(/Could not verify this Calendar connection/);
  expect(await scheduleService.completeGoogle('late-ticket')).toBe(false);
  expect(api.defaults.adapter.mock.calls.some(([req]) => req.method === 'post')).toBe(false);
});

it('requests the visible week, cancels stale results and loads the selected month', async () => {
  let finishFirst;
  const adapter = vi.fn()
    .mockImplementationOnce(() => new Promise(resolve => { finishFirst = resolve; }))
    .mockResolvedValue({ data: [] });
  api.defaults.adapter = adapter;
  render(<MemoryRouter><SchedulePage /></MemoryRouter>);
  await waitFor(() => expect(adapter).toHaveBeenCalledTimes(1));
  const first = adapter.mock.calls[0][0];
  expect(first.url).toBe('/schedule');
  const start = new Date(first.params.start);
  const end = new Date(first.params.end);
  expect(start.getTime()).toBeLessThanOrEqual(Date.now());
  expect(end.getTime()).toBeGreaterThan(Date.now());
  start.setDate(start.getDate() + 7);
  expect(start.toISOString()).toBe(first.params.end);

  fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
  await waitFor(() => expect(adapter).toHaveBeenCalledTimes(2));
  expect(first.signal.aborted).toBe(true);
  expect(adapter.mock.calls[1][0].params.end).toBe(first.params.start);
  finishFirst({ data: { googleConnected: false } });

  fireEvent.click(screen.getByRole('button', { name: 'month' }));
  await waitFor(() => expect(adapter).toHaveBeenCalledTimes(3));
  const month = adapter.mock.lastCall[0].params;
  expect(Date.parse(month.end) - Date.parse(month.start)).toBeGreaterThan(27 * 86400000);
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  expect(screen.queryByText('Connect Google Calendar')).toBeNull();
});
