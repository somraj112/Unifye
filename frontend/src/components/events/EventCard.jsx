import { Calendar, MapPin, Trash2, Edit2 } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

// Campus dates and clock times are separate fields. Local time zone
// conversion of midnight UTC would show the previous day in some locations.
const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

function eventRange({ startDate, startTime, endDate, endTime }) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!Number.isFinite(start.getTime()) || !startTime) return 'Time unavailable';
  const first = day.format(start) + ' at ' + startTime;
  if (!Number.isFinite(end.getTime()) || !endTime) return first;
  if (day.format(start) !== day.format(end)) return first + ' – ' + day.format(end) + ' at ' + endTime;
  return startTime === endTime ? first : first + ' – ' + endTime;
}

const EventCard = ({ event, currentUser, onRegister, onEdit, onDelete }) => {
  const isCreator = currentUser && event.createdBy && 
    (currentUser._id === event.createdBy._id || currentUser._id === event.createdBy);

  return (
    <Card noPadding className="h-full flex flex-col">
      {/* Image Section */}
      <div className="relative h-48 w-full">
        <img 
            src={event.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=2670&ixlib=rb-4.0.3'} 
            alt={event.title} 
            className="w-full h-full object-cover"
        />
        <div className="absolute top-4 left-4">
            <Badge variant="overlay" className="font-bold uppercase tracking-wide text-[10px] px-2 py-1 border-none shadow-sm">
                {event.type || 'Event'}
            </Badge>
        </div>
        {isCreator && (
            <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={() => onEdit(event)}
                  className="bg-white/90 p-2 rounded-lg shadow-sm hover:bg-white text-gray-700 transition"
                  title="Edit Event"
                >
                    <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => onDelete(event._id)}
                  className="bg-white/90 p-2 rounded-lg shadow-sm hover:bg-red-50 text-red-500 transition"
                  title="Delete Event"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        )}
      </div>

      {/* Content Section */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-xl font-bold mb-3 text-gray-900 leading-tight">{event.title}</h3>
        
        <div className="space-y-2 mb-6">
            <div className="flex items-center text-gray-500 text-sm">
                <Calendar size={16} className="mr-2.5 text-(--clay) min-w-[16px]" />
                <span>{eventRange(event)}</span>
            </div>
            <div className="flex items-center text-gray-500 text-sm">
                <MapPin size={16} className="mr-2.5 text-(--clay)" />
                <span>{event.location}</span>
            </div>
        </div>

        <div className="mt-auto">
            <Button 
                className="w-full py-3"
                onClick={() => onRegister(event.id)}
            >
                Register
            </Button>
        </div>
      </div>
    </Card>
  );
};

export default EventCard;
