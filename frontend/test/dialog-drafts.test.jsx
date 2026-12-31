import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../src/context/AuthContext';
import Events from '../src/pages/Events';
import Notes from '../src/pages/Notes';
import SchedulePage from '../src/components/Schedule/SchedulePage';
import Topbar from '../src/components/Topbar';
import api from '../src/services/api';

vi.mock('react-hot-toast', () => {
  const toast = { success: vi.fn(), error: vi.fn() };
  return { default: toast, toast };
});

const originalAdapter = api.defaults.adapter;
const load = vi.fn();
let saves;

function pendingSave() {
  return new Promise((resolve, reject) => {
    saves.push({ finish: () => resolve({ data: {} }), reject });
  });
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal('FormData', globalThis.jsdom.window.FormData);
  saves = [];
  load.mockReset().mockResolvedValue({ data: [] });
  api.defaults.adapter = config => config.method === 'get' ? load() : pendingSave();
});

afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const dates = { startDate: '2030-02-01', endDate: '2030-02-01', startTime: '09:00', endTime: '10:00' };
const button = name => screen.getByRole('button', { name });
const dialog = () => screen.getByRole('dialog');

function renderPage(Page) {
  const auth = { user: { _id: 'me', name: 'Alex', bio: '' }, updateProfile: pendingSave };
  render(<MemoryRouter><AuthContext.Provider value={auth}><Page /></AuthContext.Provider></MemoryRouter>);
}

describe.each([
  ['Events', Events, 'Create', 'Create Event', { ...dates, location: 'Library', description: 'Study group' }],
  ['Notes', Notes, 'Upload', 'Upload', { semester: '1st', subject: 'CS', externalLink: 'https://example.com/notes' }],
  ['Schedule', SchedulePage, 'Add Schedule', 'Add to Schedule', dates],
  ['Profile', Topbar, 'Profile Settings', 'Save Changes', {}],
])('%s drafts', (_, Page, open, submit, fields) => {
  const submitButton = () => within(dialog()).getByRole('button', { name: submit });

  function startDraft(title) {
    if (Page === Topbar) fireEvent.click(button('Account options'));
    fireEvent.click(button(open));
    if (Page === Notes) fireEvent.click(button('External Link'));
    for (const [name, value] of Object.entries({ title, ...fields })) {
      const input = dialog().querySelector(Page === Topbar ? 'textarea' : `[name="${name}"]`);
      fireEvent.change(input, { target: { value } });
    }
  }

  beforeEach(async () => {
    renderPage(Page);
    if (Page !== Topbar) await waitFor(() => expect(button(open).disabled).toBe(false));
    startDraft('First draft');
    fireEvent.click(submitButton());
    expect(saves).toHaveLength(1);
    const fields = dialog().querySelectorAll('input, select, textarea');
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) expect(field.matches(':disabled')).toBe(true);
    expect(button('Cancel').matches(':disabled')).toBe(false);
  });

  it('keeps a reopened draft when the previous save succeeds', async () => {
    fireEvent.click(button('Cancel'));
    startDraft('New draft');
    await act(async () => saves[0].finish());
    expect(screen.queryByDisplayValue('New draft')).toBeTruthy();
    expect(submitButton().disabled).toBe(false);
    if (Page !== Topbar) expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps the new save pending through an old failure, and allows retry on its own failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fireEvent.click(button('Cancel'));
    startDraft('New draft');
    fireEvent.click(submitButton());
    expect(saves).toHaveLength(2);
    await act(async () => saves[0].reject({ response: { status: 401 } }));
    expect(submitButton().disabled).toBe(true);
    await act(async () => saves[1].reject(new Error('offline')));
    expect(screen.getByDisplayValue('New draft').matches(':disabled')).toBe(false);
    fireEvent.click(submitButton());
    expect(saves).toHaveLength(3);
    await act(async () => saves[2].finish());
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it.each([
  ['Events', Events, 'Edit Event', { ...dates, location: 'Library', description: 'Study group', createdBy: 'me' }],
  ['Notes', Notes, 'Edit note', { subject: 'CS', externalLink: 'https://example.com/notes', uploadedBy: 'me' }],
])('keeps a second edit of the same item in %s when the first edit completes', async (_, Page, edit, fields) => {
  load.mockResolvedValue({ data: [{ ...fields, _id: 'item', title: 'Original' }] });
  renderPage(Page);
  fireEvent.click(await screen.findByTitle(edit));
  fireEvent.change(screen.getByDisplayValue('Original'), { target: { value: 'First edit' } });
  fireEvent.click(button('Save Changes'));
  fireEvent.click(button('Close dialog'));
  fireEvent.click(screen.getByTitle(edit));
  fireEvent.change(screen.getByDisplayValue('Original'), { target: { value: 'Second edit' } });
  await act(async () => saves[0].finish());
  expect(screen.getByDisplayValue('Second edit')).toBeTruthy();
  expect(button('Save Changes').disabled).toBe(false);
});

it('keeps a reopened schedule edit through a failed background refresh', async () => {
  const start = new Date();
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 3600000);
  load.mockResolvedValueOnce({ data: [{ id: 'item', title: 'Meeting', start, end }] })
    .mockRejectedValueOnce(new Error('offline'));
  renderPage(SchedulePage);
  fireEvent.click(await screen.findByText('Meeting'));
  fireEvent.change(screen.getByDisplayValue('Meeting'), { target: { value: 'First edit' } });
  fireEvent.click(button('Save Changes'));
  fireEvent.click(button('Cancel'));
  fireEvent.click(screen.getByText('Meeting'));
  fireEvent.change(screen.getByDisplayValue('Meeting'), { target: { value: 'Second edit' } });
  await act(async () => saves[0].finish());
  expect(load).toHaveBeenCalledTimes(2);
  expect(screen.getByDisplayValue('Second edit')).toBeTruthy();
  fireEvent.click(button('Save Changes'));
  await act(async () => saves[1].finish());
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(load).toHaveBeenCalledTimes(3);
});
