import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Feed from '../src/pages/Feed';
import api from '../src/services/api';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'me', name: 'Me' } }),
}));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));

const adapter = vi.fn();
const originalAdapter = api.defaults.adapter;
const first = { _id: '1', content: 'First post', authorId: { _id: 'me', name: 'Me' } };
const older = { _id: '2', content: 'Older post', authorId: { _id: 'other', name: 'Other' } };
const page = (posts, nextCursor = null) => ({ data: { posts, nextCursor } });

beforeEach(() => {
  api.defaults.adapter = adapter;
  adapter.mockResolvedValueOnce(page([first], 'before-first'));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  adapter.mockReset();
  api.defaults.adapter = originalAdapter;
});

it('loads only on demand, keeps existing posts after a failed page and retries without duplicates', async () => {
  adapter.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page([first, older]));
  render(<Feed />);
  await screen.findByText(first.content);
  expect(adapter).toHaveBeenCalledTimes(1);
  expect(adapter.mock.calls[0][0].params).toEqual({ limit: 10, cursor: '' });
  fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
  const retry = await screen.findByRole('button', { name: 'Try again' });
  expect(screen.getByText(first.content)).toBeTruthy();
  fireEvent.click(retry);
  await screen.findByText(older.content);
  expect(screen.getAllByText(first.content)).toHaveLength(1);
  expect(adapter.mock.calls.slice(1).map(([req]) => req.params.cursor)).toEqual(['before-first', 'before-first']);
  expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
});

it('defers image loading and requests only video metadata before playback', async () => {
  adapter.mockReset().mockResolvedValueOnce(page([
    { ...first, imageUrl: '/campus.jpg' },
    { ...older, imageUrl: '/concert.mp4' },
  ]));
  const { container } = render(<Feed />);
  const image = await screen.findByAltText('Post content');
  expect(image.getAttribute('loading')).toBe('lazy');
  expect(container.querySelector('video').preload).toBe('metadata');
});

it('preserves loaded pages and the next cursor when creating, editing and deleting posts', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const edited = { ...first, content: 'Edited text' };
  const created = { _id: '3', content: 'New post', authorId: 'me' };
  adapter.mockResolvedValueOnce(page([older], 'before-older'))
    .mockResolvedValueOnce({ data: { post: edited } })
    .mockResolvedValueOnce({ data: {} })
    .mockResolvedValueOnce({ data: { post: created } })
    .mockResolvedValueOnce(page([]));
  render(<Feed />);
  fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));
  await screen.findByText(older.content);

  fireEvent.click(screen.getByRole('button', { name: 'Post options' }));
  fireEvent.click(screen.getByText('Edit'));
  fireEvent.change(screen.getByDisplayValue(first.content), { target: { value: edited.content } });
  fireEvent.click(screen.getByText('Save Changes'));
  await screen.findByText(edited.content);
  fireEvent.click(screen.getByRole('button', { name: 'Post options' }));
  fireEvent.click(screen.getByText('Delete'));
  await waitFor(() => expect(screen.queryByText(edited.content)).toBeNull());

  fireEvent.change(screen.getByRole('textbox'), { target: { value: created.content } });
  fireEvent.click(screen.getByRole('button', { name: 'Post' }));
  await screen.findByText(created.content);
  expect(screen.getByText(older.content)).toBeTruthy();
  expect(screen.getByText('Me')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
  await waitFor(() => expect(adapter.mock.lastCall[0].params?.cursor).toBe('before-older'));
  expect(screen.queryByText(first.content)).toBeNull();
  expect(screen.getByText(older.content)).toBeTruthy();
});
