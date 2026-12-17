import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SchedulePage from '../src/components/Schedule/SchedulePage';
import api from '../src/services/api';

const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addEventListener() {}, removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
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
