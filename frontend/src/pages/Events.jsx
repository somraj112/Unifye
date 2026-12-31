import useDraftDialog from '../hooks/useDraftDialog';
import useFilteredList from '../hooks/useFilteredList';
import { Plus } from 'lucide-react';
import EventCard from '../components/events/EventCard';
import CreateEventModal from '../components/events/CreateEventModal';
import Button from '../components/ui/Button';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs'; 

import { useAuth } from '../context/AuthContext';
import eventsService from '../services/events.service';
import toast from 'react-hot-toast';

const Events = () => {
  const { user } = useAuth();
  const { items: events, loading, filter: activeCategory, setFilter: setActiveCategory, refresh } =
    useFilteredList(eventsService.getEvents, 'All', 'Failed to load events');
  const editor = useDraftDialog();

  const handleCreateEvent = async (eventData) => {
    try {
      if (!await editor.save(() => eventsService.createEvent(eventData))) return;
      toast.success("Event created successfully");
      refresh();
    } catch (error) {
      console.error("Failed to create event", error);
      toast.error("Failed to create event");
    }
  };

  const handleUpdateEvent = async (id, eventData) => {
    try {
      if (!await editor.save(() => eventsService.updateEvent(id, eventData))) return;
      toast.success("Event updated successfully");
      refresh();
    } catch (error) {
      console.error("Failed to update event", error);
      toast.error("Failed to update event");
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
        await eventsService.deleteEvent(id);
        toast.success("Event deleted successfully");
        refresh();
    } catch (error) {
        console.error("Failed to delete event", error);
        toast.error("Failed to delete event");
    }
  };

  const categories = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop'];

  return (
    <div className="max-w-6xl mx-auto py-5 md:py-8 lg:px-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-5 md:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Events</h1>
        <Button icon={Plus} onClick={() => editor.open()}>Create</Button>
      </div>

      {/* Filters */}
      <div className="mb-5 md:mb-8 overflow-x-auto pb-2">
        <Tabs 
            tabs={categories} 
            activeTab={activeCategory} 
            onTabChange={setActiveCategory} 
        />
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
            <Loader size="lg" />
        </div>
      ) : events.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {events.map((event) => (
                <EventCard 
                   key={event._id || event.id} 
                   event={event} 
                   currentUser={user}
                   onRegister={(id) => console.log('Register', id)} 
                   onEdit={editor.open}
                   onDelete={handleDeleteEvent}
                />
            ))}
        </div>
      ) : (
        <EmptyState 
            title="No events found" 
            description="Try changing the category or create a new event." 
        />
      )}

      <CreateEventModal
        isOpen={editor.isOpen}
        onClose={editor.close}
        onCreate={handleCreateEvent}
        onUpdate={handleUpdateEvent}
        isCreating={editor.saving}
        initialData={editor.item}
      />
    </div>
  );
};

export default Events;
