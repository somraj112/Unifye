import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import Marketplace from '../src/pages/Marketplace';
import LostFound from '../src/pages/LostFound';
import api from '../src/services/api';

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));

const originalAdapter = api.defaults.adapter;
let uploads;

beforeEach(() => {
  uploads = [];
  api.defaults.adapter = config => {
    if (config.method === 'get') return Promise.resolve({ data: [] });
    return new Promise((resolve, reject) => {
      uploads.push({ data: config.data, finish: () => resolve({ data: {} }), reject });
    });
  };
});

afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  vi.restoreAllMocks();
});

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const input = name => screen.getByRole('dialog').querySelector(`[name="${name}"]`);
const attach = () => {
  const file = new File(['photo'], 'watch.jpg', { type: 'image/jpeg' });
  fireEvent.change(screen.getByLabelText('Upload an image'), { target: { files: [file] } });
};

describe.each([
  ['Marketplace', Marketplace, 'Sell', 'List Item', 'images', { price: '500', category: 'Electronics' }],
  ['Lost & Found', LostFound, 'Report', 'Submit Report', 'image', { location: 'Library', date: '2026-12-13', type: 'found' }],
])('%s drafts', (_, Page, open, submit, imageKey, fields) => {
  function fill(title) {
    for (const [name, value] of Object.entries({ ...fields, title, description: 'Good condition' })) {
      fireEvent.change(input(name), { target: { value } });
    }
  }

  beforeEach(async () => {
    render(<Page />);
    await screen.findByText('No items found');
    click(open);
    fill('Watch');
    attach();
  });

  it('sends only the current item after a successful upload', async () => {
    click(submit);
    expect(uploads[0].data.get(imageKey).name).toBe('watch.jpg');
    await act(async () => uploads[0].finish());
    expect(screen.queryByRole('dialog')).toBeNull();
    click(open);
    expect(input('title').value).toBe('');
    expect(input('description').value).toBe('');
    expect(screen.queryByText(/watch\.jpg/)).toBeNull();
    fill('Book');
    click(submit);
    expect(uploads[1].data.get('title')).toBe('Book');
    expect(uploads[1].data.has(imageKey)).toBe(false);
    await act(async () => uploads[1].finish());
  });

  it('discards the draft when cancelled', () => {
    click('Cancel');
    click(open);
    expect(input('title').value).toBe('');
    expect(screen.queryByText(/watch\.jpg/)).toBeNull();
    expect(uploads).toHaveLength(0);
  });

  it('keeps the draft and file after a failed upload for retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    click(submit);
    await act(async () => uploads[0].reject(new Error('offline')));
    expect(input('title').value).toBe('Watch');
    expect(screen.getByText(/watch\.jpg/)).toBeTruthy();
    click(submit);
    expect(uploads[1].data.get(imageKey).name).toBe('watch.jpg');
    await act(async () => uploads[1].finish());
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps a new draft open when an earlier upload finishes', async () => {
    click(submit);
    click('Close dialog');
    click(open);
    fill('Book');
    await act(async () => uploads[0].finish());
    expect(input('title').value).toBe('Book');
    expect(screen.queryByText(/watch\.jpg/)).toBeNull();
  });
});
