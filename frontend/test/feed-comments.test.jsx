import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import PostCard from '../src/components/feed/PostCard';
import commentService from '../src/services/comment.service';

vi.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { _id: 'me', name: 'Sam' } }) }));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const saved = { _id: 'c1', authorId: 'me', content: 'My reply' };
const other = { _id: 'c2', authorId: { _id: 'peer' }, content: 'Earlier reply' };

async function openComments() {
  render(<PostCard post={{ _id: 'post', content: 'Study group' }} />);
  const toggle = screen.getByRole('button', { name: 'Comments' });
  await act(async () => fireEvent.click(toggle));
  const input = screen.getByPlaceholderText('Write a comment...');
  const type = value => fireEvent.change(input, { target: { value } });
  type(saved.content);
  return { input, toggle, type };
}

it('sends only once during repeated submissions, even when the next draft has the same text', async () => {
  let finish;
  const add = vi.spyOn(commentService, 'addComment').mockImplementation(() =>
    new Promise(resolve => { finish = resolve; })
  );
  vi.spyOn(commentService, 'getComments').mockResolvedValueOnce([]).mockResolvedValue([saved]);
  const { input, toggle, type } = await openComments();
  act(() => {
    fireEvent.submit(input.form);
    fireEvent.submit(input.form);
  });
  expect(add).toHaveBeenCalledTimes(1);
  expect(add).toHaveBeenCalledWith('post', 'My reply');
  type('');
  type('My reply');
  const send = screen.getByRole('button', { name: 'Send comment' });
  expect(send.disabled).toBe(true);
  await act(async () => finish({ comment: saved }));
  expect(send.disabled).toBe(false);
  expect(input.value).toBe('My reply');
  expect(toggle.textContent).toBe('1');
});

it('keeps a confirmed reply if a stale read settles in the same batch and the next read fails', async () => {
  let finishLoad, finishSend;
  vi.spyOn(commentService, 'getComments')
    .mockImplementationOnce(() => new Promise(resolve => { finishLoad = resolve; }))
    .mockRejectedValue(new Error('offline'));
  vi.spyOn(commentService, 'addComment').mockImplementation(() =>
    new Promise(resolve => { finishSend = resolve; })
  );
  const { input, toggle } = await openComments();
  fireEvent.submit(input.form);
  await act(async () => {
    finishSend({ comment: saved });
    finishLoad([]);
  });
  expect(screen.getByText('My reply')).toBeTruthy();
  expect(toggle.textContent).toBe('1');
});

it('retains a newer draft and the confirmed reply when the initial load arrives last', async () => {
  let finishLoad, finishSend;
  vi.spyOn(commentService, 'getComments')
    .mockImplementationOnce(() => new Promise(resolve => { finishLoad = resolve; }))
    .mockResolvedValue([other, saved]);
  vi.spyOn(commentService, 'addComment').mockImplementation(() =>
    new Promise(resolve => { finishSend = resolve; })
  );
  const { input, toggle, type } = await openComments();
  fireEvent.submit(input.form);
  type('Second reply');
  await act(async () => finishSend({ comment: saved }));
  await act(async () => finishLoad([other]));
  expect(screen.getByText('My reply')).toBeTruthy();
  expect(screen.getByText('Earlier reply')).toBeTruthy();
  expect(toggle.textContent).toBe('2');
  expect(input.value).toBe('Second reply');
});

it('keeps the draft on failure and clears it after a successful retry even if refresh fails', async () => {
  vi.spyOn(commentService, 'getComments').mockResolvedValueOnce([]).mockRejectedValue(new Error('offline'));
  vi.spyOn(commentService, 'addComment')
    .mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ comment: saved });
  const { input, toggle } = await openComments();
  await act(async () => fireEvent.submit(input.form));
  expect(input.value).toBe('My reply');
  await act(async () => fireEvent.submit(input.form));
  expect(input.value).toBe('');
  expect(screen.getByText('My reply')).toBeTruthy();
  expect(screen.getByText('Sam')).toBeTruthy();
  expect(toggle.textContent).toBe('1');
});

it('a delayed refresh cannot bring back a deleted reply', async () => {
  let finish;
  vi.spyOn(commentService, 'getComments')
    .mockResolvedValueOnce([])
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValue([]);
  vi.spyOn(commentService, 'addComment').mockResolvedValue({ comment: saved });
  vi.spyOn(commentService, 'deleteComment').mockResolvedValue({});
  const { input, toggle } = await openComments();
  await act(async () => fireEvent.submit(input.form));
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));
  await act(async () => finish([saved]));
  expect(screen.queryByText('My reply')).toBeNull();
  expect(toggle.textContent).toBe('0');
});

it('counts a reply once when the first read includes it before the send is acknowledged', async () => {
  let finishLoad, finishSend;
  vi.spyOn(commentService, 'getComments')
    .mockImplementationOnce(() => new Promise(resolve => { finishLoad = resolve; }))
    .mockResolvedValue([saved]);
  vi.spyOn(commentService, 'addComment').mockImplementation(() =>
    new Promise(resolve => { finishSend = resolve; })
  );
  const { input, toggle } = await openComments();
  fireEvent.submit(input.form);
  await act(async () => finishLoad([saved]));
  await act(async () => finishSend({ comment: saved }));
  expect(screen.getAllByText('My reply')).toHaveLength(1);
  expect(toggle.textContent).toBe('1');
  expect(input.value).toBe('');
});
