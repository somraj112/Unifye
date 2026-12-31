import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import UploadNoteModal from '../src/components/notes/UploadNoteModal';

afterEach(cleanup);

const note = {
  _id: 'note1', title: 'Circuits', subject: 'Electronics', semester: '2nd',
  attachments: [], externalLink: 'https://example.invalid/circuits',
};
const fileNote = { ...note, externalLink: '', attachments: [{ fileName: 'original.pdf', fileType: 'pdf', fileUrl: 'https://example.invalid/original.pdf' }] };
const select = name => fireEvent.click(screen.getByRole('button', { name }));
const save = () => screen.getByRole('button', { name: 'Save Changes' });

it('requires a file before replacing a link-only note and clears the link when a file is supplied', () => {
  const update = vi.fn();
  render(<UploadNoteModal isOpen editNote={note} onUpdate={update} />);
  select('File Upload');
  expect(save().disabled).toBe(true);
  fireEvent.submit(save().form);
  expect(update).not.toHaveBeenCalled();
  const file = new File(['notes'], 'week1.pdf', { type: 'application/pdf' });
  fireEvent.change(document.querySelector('input[type=file]'), { target: { files: [file] } });
  expect(save().disabled).toBe(false);
  select('Save Changes');
  expect(update).toHaveBeenCalledWith(note._id, expect.objectContaining({ file, externalLink: '' }));
});

it('keeps the original link when switching back and blocks whitespace-only links', () => {
  const update = vi.fn();
  render(<UploadNoteModal isOpen editNote={note} onUpdate={update} />);
  select('File Upload');
  select('External Link');
  select('Save Changes');
  expect(update).toHaveBeenCalledWith(note._id, expect.objectContaining({ file: null, externalLink: note.externalLink }));
  fireEvent.change(screen.getByDisplayValue(note.externalLink), { target: { value: '   ' } });
  expect(save().disabled).toBe(true);
  fireEvent.submit(save().form);
  expect(update).toHaveBeenCalledTimes(1);
});

it('allows a title-only edit when the note already has an attachment', () => {
  const update = vi.fn();
  render(<UploadNoteModal isOpen editNote={fileNote} onUpdate={update} />);
  fireEvent.change(screen.getByDisplayValue(note.title), { target: { value: 'New title' } });
  select('Save Changes');
  expect(update).toHaveBeenCalledWith(note._id, expect.objectContaining({ file: null, title: 'New title' }));
});

it('explains file removal and sends only the link when replacing an uploaded file', () => {
  const update = vi.fn();
  render(<UploadNoteModal isOpen editNote={fileNote} onUpdate={update} />);
  select('External Link');
  screen.getByText(/removes the previous upload/i);
  expect(save().disabled).toBe(true);
  fireEvent.change(screen.getByPlaceholderText('https://drive.google.com/...'), {
    target: { value: note.externalLink },
  });
  select('File Upload');
  screen.getByText('original.pdf');
  expect(update).not.toHaveBeenCalled();
  select('External Link');
  select('Save Changes');
  expect(update).toHaveBeenCalledWith(note._id, expect.objectContaining({ externalLink: note.externalLink, file: null }));
});

it('never offers a previously replaced attachment when editing a legacy link', () => {
  render(<UploadNoteModal isOpen editNote={{ ...fileNote, externalLink: note.externalLink }} />);
  select('File Upload');
  expect(screen.queryByText('original.pdf')).toBeNull();
  expect(save().disabled).toBe(true);
});
