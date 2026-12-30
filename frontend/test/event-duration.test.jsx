import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CreateEventModal from '../src/components/events/CreateEventModal';
import EventCard from '../src/components/events/EventCard';

afterEach(cleanup);

const festival = {
  _id: '1', title: 'Festival', type: 'Cultural', description: 'Campus concert', location: 'College',
  startDate: '2031-02-21T00:00:00.000Z', startTime: '18:00',
  endDate: '2031-02-23T00:00:00.000Z', endTime: '16:00',
};

function change(name, value) {
  const field = screen.getByRole('dialog').querySelector(`[name="${name}"]`);
  fireEvent.change(field, { target: { value } });
}

it('shows the saved end time and both campus dates on a multi-day card', () => {
  const { rerender } = render(<EventCard event={festival} />);
  const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  const first = day.format(new Date(2031, 1, 21));
  const last = day.format(new Date(2031, 1, 23));
  expect(screen.getByText(first + ' at 18:00 – ' + last + ' at 16:00')).toBeTruthy();
  rerender(<EventCard event={{ ...festival, endDate: festival.startDate, endTime: '20:00' }} />);
  expect(screen.getByText(first + ' at 18:00 – 20:00')).toBeTruthy();
});

it('keeps the full duration when only the title of a multi-day event changes', () => {
  const onUpdate = vi.fn();
  render(<CreateEventModal isOpen initialData={festival} onUpdate={onUpdate} />);
  change('title', 'Updated festival');
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(onUpdate).toHaveBeenCalledWith('1', expect.objectContaining({
    title: 'Updated festival', startDate: '2031-02-21', startTime: '18:00',
    endDate: '2031-02-23', endTime: '16:00',
  }));
});

it('prefills the end date and accepts an earlier clock time only on a later day', () => {
  const onCreate = vi.fn();
  render(<CreateEventModal isOpen onCreate={onCreate} />);
  change('title', 'Festival');
  change('location', 'College');
  change('description', 'Campus concert');
  change('startDate', '2031-02-21');
  change('startTime', '18:00');
  expect(screen.getByLabelText('End Date').value).toBe('2031-02-21');
  const submit = screen.getByRole('button', { name: 'Create Event' });
  for (const time of ['17:00', '18:00']) {
    change('endTime', time);
    fireEvent.click(submit);
    expect(screen.getByRole('alert').textContent).toMatch(/end after/);
    expect(onCreate).not.toHaveBeenCalled();
  }
  change('endDate', '2031-02-22');
  change('endTime', '01:00');
  fireEvent.click(submit);
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({
    startDate: '2031-02-21', startTime: '18:00', endDate: '2031-02-22', endTime: '01:00',
  }));
});

it('allows legacy events with identical start and end times to be edited', () => {
  const onUpdate = vi.fn();
  const old = { ...festival, endDate: festival.startDate, endTime: festival.startTime };
  render(<CreateEventModal isOpen initialData={old} onUpdate={onUpdate} />);
  change('title', 'Updated festival');
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(onUpdate).toHaveBeenCalledWith('1', expect.objectContaining({
    title: 'Updated festival', endTime: old.endTime,
  }));
});
