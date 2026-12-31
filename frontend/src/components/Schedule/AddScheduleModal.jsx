import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { Calendar, Clock, AlignLeft, Type, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

function localDateTime(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) return value;
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString();
}

function editedTime(day, clock, original) {
  const local = day + 'T' + clock;
  const matches = date => Number.isFinite(date.getTime()) && localDateTime(date).slice(0, 16) === local;
  if (original) {
    const previous = new Date(original);
    if (matches(previous)) return previous; // Preserve seconds and the exact instant.
    // During a repeated hour, prefer the original offset if it still applies.
    const sameOffset = new Date(Date.parse(local + 'Z') + previous.getTimezoneOffset() * 60000);
    if (matches(sameOffset)) return sameOffset;
  }
  // A browser shifts a nonexistent spring-forward time into the next hour.
  const parsed = new Date(local);
  return matches(parsed) ? parsed : null;
}

// FullCalendar and Google use an exclusive end. The editor shows the last
// included day. Use calendar arithmetic so a DST change cannot shift a date.
function shiftDay(value, days) {
  const date = new Date(value + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const AddScheduleModal = ({ isOpen, onClose, onCreate, onUpdate, onDelete, isCreating, initialData }) => {
  const allDay = initialData?.allDay;
  const originalStart = initialData?.extendedProps?.originalStart ?? initialData?.start ?? initialData?.startStr;
  const originalEnd = initialData?.extendedProps?.originalEnd ?? initialData?.end ?? initialData?.endStr;
  const start = localDateTime(originalStart);
  const end = localDateTime(originalEnd);
  const firstDay = start.slice(0, 10);
  const lastDay = allDay ? (end ? shiftDay(end.slice(0, 10), -1) : firstDay) : end.slice(0, 10);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const { title, description, startDate, endDate, startTime, endTime } = Object.fromEntries(new FormData(e.currentTarget));
    if (!title || !startDate || !endDate || (!allDay && (!startTime || !endTime))) {
      toast.error('Please fill in all required fields');
      return;
    }

    const payload = { title, description };
    if (allDay) {
      if (endDate < startDate) {
        toast.error('The last day cannot be before the first day');
        return;
      }
      payload.startDate = startDate;
      payload.endDate = shiftDay(endDate, 1);
    } else {
      const from = editedTime(startDate, startTime, originalStart);
      const to = editedTime(endDate, endTime, originalEnd);
      if (!from || !to) {
        toast.error('Choose a time that exists in your time zone on that date');
        return;
      }
      if (!(from < to)) {
        toast.error('End time must be after start time');
        return;
      }
      payload.startDateTime = from.toISOString();
      payload.endDateTime = to.toISOString();
    }

    if (initialData) {
      onUpdate(initialData.id, payload);
    } else {
      onCreate(payload);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Schedule" : "Add Schedule"}>
      <form key={initialData?.id} onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          name="title"
          disabled={isCreating}
          defaultValue={initialData?.title}
          placeholder="e.g., Team Meeting"
          icon={Type}
          required
        />
        
        {allDay && <p className="text-sm text-gray-600">All-day event</p>}
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-4">
          <Input
            label={allDay ? 'First day' : 'Start Date'}
            name="startDate"
            disabled={isCreating}
            type="date"
            defaultValue={firstDay}
            icon={Calendar}
            required
          />
          {!allDay && (
            <Input
              label="Start Time"
              name="startTime"
              disabled={isCreating}
              type="time"
              defaultValue={start.slice(11, 16)}
              icon={Clock}
              required
            />
          )}
          <Input
            label={allDay ? 'Last day' : 'End Date'}
            name="endDate"
            disabled={isCreating}
            type="date"
            defaultValue={lastDay}
            icon={Calendar}
            required
          />
          {!allDay && (
            <Input
              label="End Time"
              name="endTime"
              disabled={isCreating}
              type="time"
              defaultValue={end.slice(11, 16)}
              icon={Clock}
              required
            />
          )}
        </div>

        <div>
           <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
           <div className="relative">
             <div className="absolute top-3 left-3 text-gray-400">
               <AlignLeft size={18} />
             </div>
             <textarea
                name="description"
                disabled={isCreating}
                defaultValue={initialData?.extendedProps?.description}
                placeholder="Optional description"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-(--pine) focus:border-(--pine) min-h-[100px]"
             />
           </div>
        </div>

        <div className="flex justify-between items-center mt-6">
          {initialData ? (
             <button
               type="button"
               onClick={() => onDelete(initialData.id)}
               disabled={isCreating}
               className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
               title="Delete Event"
             >
               <Trash2 size={20} />
             </button>
          ) : (
            <div></div>
          )}
          <div className="flex gap-1 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-2 sm:px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <Button
              type="submit"
              isLoading={isCreating}
              className="max-sm:px-2 sm:px-6"
            >
              {initialData ? 'Save Changes' : 'Add to Schedule'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AddScheduleModal;
