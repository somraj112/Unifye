import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import PostCard from '../src/components/feed/PostCard';
import feedService from '../src/services/feed.service';

vi.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { _id: 'student' } }) }));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function showPost(likes) {
  render(<PostCard post={{ _id: 'p', content: 'Study group', likes }} />);
  return screen.getByRole('button', { name: 'Like post' });
}

it.each([[], ['student'], ['peer', 'student'], ['peer']].map(likes => [likes]))(
  'restores the original count and heart after a failed toggle with likes %j', async likes => {
    vi.spyOn(feedService, 'likePost').mockRejectedValue(new Error('offline'));
    const button = showPost(likes);
    await act(async () => fireEvent.click(button));
    expect(button.textContent).toBe(String(likes.length));
    expect(button.getAttribute('aria-pressed')).toBe(String(likes.includes('student')));
    expect(button.disabled).toBe(false);
  }
);

it('allows one in-flight toggle and uses the server count and liked state on success', async () => {
  let finish;
  const like = vi.spyOn(feedService, 'likePost').mockImplementation(() =>
    new Promise(resolve => { finish = resolve; })
  );
  const button = showPost([]);
  fireEvent.click(button);
  expect(button.textContent).toBe('1');
  expect(button.disabled).toBe(true);
  fireEvent.click(button);
  expect(like).toHaveBeenCalledTimes(1);
  await act(async () => finish({ likesCount: 3, liked: false }));
  expect(button.textContent).toBe('3');
  expect(button.getAttribute('aria-pressed')).toBe('false');
  expect(button.disabled).toBe(false);
});
