import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Feed from '../src/pages/Feed';
import feedService from '../src/services/feed.service';

vi.mock('../src/services/feed.service', () => ({
  default: { getPosts: vi.fn(), createPost: vi.fn() },
}));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn() } }));
vi.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { _id: 'me' } }) }));

beforeEach(() => {
  feedService.getPosts.mockResolvedValue([]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it('retains text and attachment on failure, then clears both after retry succeeds', async () => {
  const { container } = render(<Feed />);
  const text = screen.getByRole('textbox');
  const post = screen.getByRole('button', { name: 'Post' });
  const photo = new File(['photo'], 'class.jpg', { type: 'image/jpeg' });
  const picker = container.querySelector('input[accept="image/*"]');
  fireEvent.change(picker, { target: { files: [photo] } });
  await screen.findByAltText('Preview');
  expect(post.disabled).toBe(true);
  fireEvent.change(text, { target: { value: 'Study group' } });

  let fail;
  feedService.createPost.mockImplementationOnce(() => new Promise((_, reject) => { fail = reject; }));
  fireEvent.click(post);
  expect(text.disabled).toBe(true);
  expect(text.value).toBe('Study group');
  expect(picker.disabled).toBe(true);
  fail(new Error('offline'));
  await waitFor(() => expect(post.disabled).toBe(false));
  expect(text.value).toBe('Study group');
  expect(screen.getByAltText('Preview')).toBeTruthy();

  feedService.createPost.mockResolvedValueOnce({});
  fireEvent.click(post);
  await waitFor(() => expect(text.value).toBe(''));
  expect(feedService.createPost).toHaveBeenCalledTimes(2);
  expect(feedService.createPost.mock.lastCall[0].image).toBe(photo);
  expect(screen.queryByAltText('Preview')).toBeNull();
});

it('keeps pasted text intact and asks for a shorter post before sending', async () => {
  render(<Feed />);
  await screen.findByText('No posts yet');
  const text = screen.getByRole('textbox');
  const draft = 'x'.repeat(1002);
  fireEvent.change(text, { target: { value: draft } });
  expect(text.value).toBe(draft);
  expect(screen.getByRole('button', { name: 'Post' }).disabled).toBe(true);
  expect(screen.getByRole('alert').textContent).toContain('1002 characters');
  expect(feedService.createPost).not.toHaveBeenCalled();
});

it('clears a successfully published draft even if refreshing the list fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  feedService.createPost.mockResolvedValueOnce({});
  render(<Feed />);
  await screen.findByText('No posts yet');
  feedService.getPosts.mockRejectedValueOnce(new Error('refresh failed'));
  const text = screen.getByRole('textbox');
  fireEvent.change(text, { target: { value: 'Already published' } });
  fireEvent.click(screen.getByRole('button', { name: 'Post' }));
  await waitFor(() => expect(text.value).toBe(''));
  expect(feedService.getPosts).toHaveBeenCalledTimes(2);
});
