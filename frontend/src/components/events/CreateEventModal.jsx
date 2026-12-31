import React, { useState, useRef } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';

const dateInput = value => value ? new Date(value).toISOString().slice(0, 10) : '';

const CreateEventModal = ({ isOpen, initialData, onClose, ...props }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Event' : 'Create New Event'}>
    <EventForm key={initialData?._id} initialData={initialData} onClose={onClose} {...props} />
  </Modal>
);

function EventForm({ onClose, onCreate, onUpdate, isCreating, initialData }) {
  const [formData, setFormData] = useState(() => ({
    title: initialData?.title || '',
    type: initialData?.type || 'Technical',
    startDate: dateInput(initialData?.startDate),
    startTime: initialData?.startTime || '',
    endDate: dateInput(initialData?.endDate),
    endTime: initialData?.endTime || '',
    location: initialData?.location || '',
    description: initialData?.description || '',
  }));

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const imageInputRef = useRef(null);

  const { startDate, startTime, endDate, endTime } = formData;
  const start = startDate + 'T' + startTime;
  const end = endDate + 'T' + endTime;
  // Older events were saved with identical start and end times. Allow a
  // title or cover edit without requiring the owner to invent an end time.
  const unchanged = initialData &&
    startDate === dateInput(initialData.startDate) && startTime === initialData.startTime &&
    endDate === dateInput(initialData.endDate) && endTime === initialData.endTime;
  const hasRange = startDate && startTime && endDate && endTime;
  const rangeError = hasRange && (end < start || (end === start && !unchanged));

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setPreview(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      if (name === 'startDate' && prev.startDate === prev.endDate) {
        return { ...prev, startDate: value, endDate: value };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!hasRange || rangeError) return;
    const payload = file ? { ...formData, image: file } : formData;

    if (initialData) {
      onUpdate(initialData._id, payload);
    } else {
      onCreate(payload);
    }
  };

  const categoryOptions = [
      { value: 'Technical', label: 'Technical' },
      { value: 'Cultural', label: 'Cultural' },
      { value: 'Sports', label: 'Sports' },
      { value: 'Workshop', label: 'Workshop' }
  ];

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input 
            label="Event Title" 
            name="title" 
            value={formData.title} 
            onChange={handleChange} 
            placeholder="Ex: Annual Tech Fest"
            disabled={isCreating}
            required
        />
        
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-4">
            <Select
                label="Category"
                name="type"
                disabled={isCreating}
                value={formData.type}
                onChange={handleChange}
                options={categoryOptions}
            />
            <Input
                label="Location"
                name="location"
                disabled={isCreating}
                value={formData.location}
                onChange={handleChange}
                placeholder="Ex: Main Auditorium"
                required
            />
        </div>

        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-4">
            <Input label="Start Date" aria-label="Start Date" name="startDate" type="date"
              value={startDate} onChange={handleChange} disabled={isCreating} required />
            <Input label="Start Time" aria-label="Start Time" name="startTime" type="time"
              value={startTime} onChange={handleChange} disabled={isCreating} required />
            <Input label="End Date" aria-label="End Date" name="endDate" type="date"
              value={endDate} min={startDate} onChange={handleChange} disabled={isCreating} required />
            <Input label="End Time" aria-label="End Time" name="endTime" type="time"
              value={endTime} onChange={handleChange} disabled={isCreating} required />
        </div>
        {rangeError && <p role="alert" className="text-sm text-red-600">The event must end after it starts.</p>}

        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
                name="description"
                disabled={isCreating}
                required
                value={formData.description}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 bg-white shadow-sm focus:border-(--pine) focus:ring-(--pine) min-h-[100px]"
                placeholder="Details about the event..."
            />
        </div>

        {/* Image Upload Area */}
        <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-700">Cover Image</span>
            {preview ? (
                <div className="relative inline-block rounded-xl overflow-hidden border border-gray-200">
                    <img src={preview} alt="Preview" className="max-h-48 w-full object-cover" />
                    <button 
                        type="button"
                        onClick={removeFile}
                        disabled={isCreating}
                        className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 focus:outline-none"
                    >
                        <X size={16} />
                    </button>
                </div>
            ) : initialData && initialData.imageUrl ? (
                <div className="relative inline-block rounded-xl overflow-hidden border border-gray-200">
                    <img src={initialData.imageUrl} alt="Current" className="max-h-48 w-full object-cover opacity-70" />
                    <div className="absolute inset-0 flex items-center justify-center flex-col gap-2 bg-black/20">
                         <span className="text-white text-sm drop-shadow-md font-medium">Current Image</span>
                         <Button type="button" disabled={isCreating} size="sm" onClick={() => imageInputRef.current?.click()} variant="secondary" className="text-xs py-1">Change Image</Button>
                    </div>
                </div>
            ) : (
                <button 
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isCreating}
                    className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-xl hover:bg-gray-50 hover:border-(--pine) transition-colors text-gray-500 hover:text-(--pine)"
                >
                  <ImageIcon size={24} className="mb-2" />
                  <span className="text-sm">Click to upload image</span>
                </button>
            )}
            <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                ref={imageInputRef} 
                disabled={isCreating}
                onChange={handleFileChange} 
            />
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-50">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={isCreating}>{initialData ? 'Save Changes' : 'Create Event'}</Button>
        </div>
      </form>
  );
}

export default CreateEventModal;
