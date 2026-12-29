import React, { useState } from 'react';
import useFilteredList from '../hooks/useFilteredList';
import { Plus, Search } from 'lucide-react';
import NoteCard from '../components/notes/NoteCard';
import UploadNoteModal from '../components/notes/UploadNoteModal';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import notesService from '../services/notes.service';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Notes = () => {
  const { user: currentUser } = useAuth();
  const { items: notes, loading, filter: searchQuery, setFilter: setSearchQuery, refresh } =
    useFilteredList(notesService.getNotes, '', 'Failed to fetch notes');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editNote, setEditNote] = useState(null); // null = upload mode, object = edit mode

  const handleOpenUpload = () => {
    setEditNote(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (note) => {
    setEditNote(note);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditNote(null);
  };

  const handleUploadNote = async (noteData) => {
    setIsUploading(true);
    try {
      await notesService.uploadNote(noteData);
      toast.success('Note uploaded successfully!');
      handleCloseModal();
      refresh();
    } catch (error) {
      console.error('Failed to upload note', error);
      toast.error(error.response?.data?.msg || 'Failed to upload note');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateNote = async (id, noteData) => {
    setIsUploading(true);
    try {
      await notesService.updateNote(id, noteData);
      toast.success('Note updated successfully!');
      handleCloseModal();
      refresh();
    } catch (error) {
      console.error('Failed to update note', error);
      toast.error(error.response?.data?.msg || 'Failed to update note');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteNote = async (id) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await notesService.deleteNote(id);
        toast.success('Note deleted');
        refresh();
      } catch (error) {
        console.error('Failed to delete note', error);
        toast.error('Failed to delete note');
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-5 md:py-8 lg:px-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 md:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Notes Hub</h1>
          <p className="text-gray-500 mt-1">Access and share study materials</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="min-w-0 w-full sm:w-64">
            <Input
              icon={Search}
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mb-0"
            />
          </div>
          <Button className="shrink-0" icon={Plus} onClick={handleOpenUpload}>Upload</Button>
        </div>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader size="lg" />
        </div>
      ) : notes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
          {notes.map((note) => (
            <NoteCard
              key={note._id}
              note={note}
              currentUser={currentUser}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteNote}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No notes found"
          description="Upload a new note to get started."
        />
      )}

      <UploadNoteModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onUpload={handleUploadNote}
        onUpdate={handleUpdateNote}
        isUploading={isUploading}
        editNote={editNote}
      />
    </div>
  );
};

export default Notes;
