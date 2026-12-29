import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import toast from 'react-hot-toast';
import Events from '../src/pages/Events';
import LostFound from '../src/pages/LostFound';
import Marketplace from '../src/pages/Marketplace';
import Notes from '../src/pages/Notes';
import api from '../src/services/api';

vi.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { _id: 'me' } }) }));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));

const originalAdapter = api.defaults.adapter;
let requests;

beforeEach(() => {
  requests = [];
  api.defaults.adapter = config => new Promise((resolve, reject) => {
    requests.push({ config, reply: data => resolve({ data }), reject });
  });
});

afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

const search = value => fireEvent.change(screen.getByPlaceholderText('Search notes...'), { target: { value } });
const select = name => fireEvent.click(screen.getByRole('button', { name }));

it.each([
  ['Notes', Notes, search, 'Design', 'Physics', { search: 'Physics' }],
  ['Events', Events, select, 'Sports', 'Technical', { type: 'Technical' }],
  ['Marketplace', Marketplace, select, 'Books', 'Electronics', { category: 'Electronics' }],
  ['Lost & Found', LostFound, select, 'Lost', 'Found', { type: 'found' }],
])('%s keeps the current results when an earlier filter finishes last', async (_, Page, change, first, last, params) => {
  render(<Page />);
  expect(api.getUri(requests[0].config)).not.toContain('?');
  await act(async () => requests[0].reply([]));
  change(first);
  change(last);
  expect(requests[2].config.params).toEqual(params);
  const row = label => ({
    _id: label, title: label + ' result', category: label, type: label.toLowerCase(),
  });
  await act(async () => requests[2].reply([row(last)]));
  expect(screen.getByText(last + ' result')).toBeTruthy();
  await act(async () => requests[1].reply([row(first)]));
  expect(screen.queryByText(first + ' result')).toBeNull();
  expect(screen.getByText(last + ' result')).toBeTruthy();
  expect(requests[1].config.signal.aborted).toBe(true);
});

it('ignores obsolete errors during a new search and encodes the whole search text', async () => {
  render(<Notes />);
  const query = 'R&D #2';
  search(query);
  await act(async () => requests[0].reject(new Error('obsolete')));
  expect(toast.error).not.toHaveBeenCalled();
  expect(screen.getByRole('status')).toBeTruthy();
  const url = new URL(api.getUri(requests[1].config), window.location.href);
  expect(url.searchParams.get('search')).toBe(query);
  await act(async () => requests[1].reply([]));
  expect(screen.queryByRole('status')).toBeNull();
});

it('handles a current error and cancels a retry when leaving the page', async () => {
  const page = render(<Events />);
  select('Sports');
  await act(async () => requests[1].reject(new Error('offline')));
  expect(toast.error).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('status')).toBeNull();
  select('All');
  expect(screen.getByRole('status')).toBeTruthy();
  page.unmount();
  expect(requests[2].config.signal.aborted).toBe(true);
  await act(async () => requests[2].reject(new Error('obsolete')));
  expect(toast.error).toHaveBeenCalledTimes(1);
});

it('refreshes the current search when a deletion from the previous search completes', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(<Notes />);
  await act(async () => requests[0].reply([{ _id: 'one', title: 'My note', uploadedBy: 'me' }]));
  select('Delete note');
  expect(requests[1].config.method).toBe('delete');
  search('Physics');
  await act(async () => requests[1].reply({}));
  expect(requests[3].config.params.search).toBe('Physics');
  await act(async () => requests[3].reply([{ _id: 'two', title: 'Physics project' }]));
  await act(async () => requests[2].reply([]));
  expect(screen.getByText('Physics project')).toBeTruthy();
});
