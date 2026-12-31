import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import SchedulePage from '../src/components/Schedule/SchedulePage';
import AddScheduleModal from '../src/components/Schedule/AddScheduleModal';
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
  vi.useRealTimers();
  vi.unstubAllEnvs();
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

it('keeps a single-day Google event all day when only its title changes', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2030, 11, 31, 12));
  const event = {
    id: 'winter', summary: 'Holiday', description: 'No classes',
    start: { date: '2030-12-31' }, end: { date: '2031-01-01' },
  };
  const adapter = vi.fn(async req => ({ data: req.method === 'get' ? [event] : {} }));
  api.defaults.adapter = adapter;
  render(<MemoryRouter><SchedulePage /></MemoryRouter>);
  fireEvent.click(await screen.findByText('Holiday'));
  const form = screen.getByRole('dialog');
  expect(form.querySelector('input[type="time"]')).toBeNull();
  expect(form.querySelector('[name="startDate"]').value).toBe('2030-12-31');
  expect(form.querySelector('[name="endDate"]').value).toBe('2030-12-31');
  fireEvent.change(screen.getByDisplayValue('Holiday'), { target: { value: 'Winter break' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const [update] = adapter.mock.calls.find(([req]) => req.method === 'put');
  expect(update.url).toBe('/schedule/winter');
  expect(JSON.parse(update.data)).toEqual({
    title: 'Winter break', description: 'No classes', startDate: '2030-12-31', endDate: '2031-01-01',
  });
});

it('shows the last included day, prevents reversed dates and writes the next day as the end', () => {
  const update = vi.fn();
  const event = {
    id: 'camp', title: 'Camp', allDay: true,
    start: new Date(2028, 1, 28), end: new Date(2028, 2, 1),
  };
  render(<AddScheduleModal isOpen initialData={event} onUpdate={update} />);
  const end = screen.getByDisplayValue('2028-02-29');
  const save = screen.getByRole('button', { name: 'Save Changes' });
  fireEvent.change(end, { target: { value: '2028-02-27' } });
  fireEvent.click(save);
  expect(update).not.toHaveBeenCalled();
  fireEvent.change(end, { target: { value: '2028-03-12' } });
  fireEvent.click(save);
  expect(update).toHaveBeenCalledWith('camp', {
    title: 'Camp', description: '', startDate: '2028-02-28', endDate: '2028-03-13',
  });
});

it('still sends timed edits as instants in the browser time zone', () => {
  const update = vi.fn();
  const start = new Date(2031, 3, 2, 9, 30);
  const end = new Date(2031, 3, 2, 10, 30);
  const event = { id: 'class', title: 'Class', allDay: false, start, end };
  render(<AddScheduleModal isOpen initialData={event} onUpdate={update} />);
  expect(screen.getByDisplayValue('09:30')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(update).toHaveBeenCalledWith('class', {
    title: 'Class', description: '', startDateTime: start.toISOString(), endDateTime: end.toISOString(),
  });
});

it.each([
  ['2026-11-01T01:30:00-08:00', '2026-11-01T02:30:00-08:00'],
  ['2026-11-01T01:30:00-07:00', '2026-11-01T01:30:00-08:00'],
  ['2026-11-01T01:30:15.250-08:00', '2026-11-01T01:45:30.500-08:00'],
])('preserves both instants across a title-only Calendar edit from %s to %s', async (start, end) => {
  vi.stubEnv('TZ', 'America/Los_Angeles');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(start));
  const event = {
    id: 'practice', summary: 'Music practice',
    start: { dateTime: start }, end: { dateTime: end },
  };
  const adapter = vi.fn(async req => ({ data: req.method === 'get' ? [event] : {} }));
  api.defaults.adapter = adapter;
  render(<MemoryRouter><SchedulePage /></MemoryRouter>);
  fireEvent.click(await screen.findByText('Music practice'));
  fireEvent.change(screen.getByDisplayValue('Music practice'), { target: { value: 'Rehearsal' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(adapter.mock.calls.some(([req]) => req.method === 'put')).toBe(true));
  const [update] = adapter.mock.calls.find(([req]) => req.method === 'put');
  expect(JSON.parse(update.data)).toEqual({
    title: 'Rehearsal', description: '',
    startDateTime: new Date(start).toISOString(), endDateTime: new Date(end).toISOString(),
  });
});

it('keeps an untouched start exact when a student changes only the end time', () => {
  const update = vi.fn();
  const start = new Date('2026-11-01T01:30:15.125-08:00');
  const end = new Date(start.getTime() + 3600000);
  render(<AddScheduleModal isOpen initialData={{ id: 'lab', title: 'Lab', start, end }} onUpdate={update} />);
  const newEnd = new Date(end);
  newEnd.setSeconds(0, 0);
  newEnd.setMinutes(45);
  fireEvent.change(document.querySelector('[name="endTime"]'), {
    target: { value: String(newEnd.getHours()).padStart(2, '0') + ':45' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(update).toHaveBeenCalledWith('lab', {
    title: 'Lab', description: '', startDateTime: start.toISOString(), endDateTime: newEnd.toISOString(),
  });
});

it('keeps a five-minute edit in the same occurrence of a repeated hour', () => {
  vi.stubEnv('TZ', 'America/Los_Angeles');
  const update = vi.fn();
  const start = new Date('2026-11-01T01:30:00-08:00');
  const end = new Date('2026-11-01T02:30:00-08:00');
  const later = new Date(start.getTime() + 5 * 60000);
  render(<AddScheduleModal isOpen initialData={{ id: 'lab', title: 'Lab', start, end }} onUpdate={update} />);
  const time = [later.getHours(), later.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  fireEvent.change(document.querySelector('[name="startTime"]'), { target: { value: time } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(update).toHaveBeenCalledWith('lab', {
    title: 'Lab', description: '', startDateTime: later.toISOString(), endDateTime: end.toISOString(),
  });
});

it('never silently moves a new event through a spring-forward gap', () => {
  vi.stubEnv('TZ', 'America/Los_Angeles');
  const create = vi.fn();
  render(<AddScheduleModal isOpen onCreate={create} />);
  const fields = {
    title: 'Lab', startDate: '2026-03-08', endDate: '2026-03-08', startTime: '02:30', endTime: '04:00',
  };
  for (const [name, value] of Object.entries(fields)) {
    fireEvent.change(document.querySelector(`[name="${name}"]`), { target: { value } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Add to Schedule' }));
  expect(create).not.toHaveBeenCalled();
});
