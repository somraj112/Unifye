import React from 'react';
import { Calendar, MapPin, Plus } from 'lucide-react';
import PreviewCover from './PreviewCover';

const FILTERS = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop'];

const EVENTS = [
  {
    title: 'GDG UI/UX Hackathon',
    badge: 'Workshop',
    date: '12/01/2027 at 10:30',
    location: 'A Block',
    photo: 'hackathon',
  },
  {
    title: 'DAMRU Fest',
    badge: 'Cultural',
    date: '30/12/2026 at 10:00',
    location: 'Main Audi',
    photo: 'concert',
  },
];

/** Events screen: category filters + event cards with register actions. */
const EventsMockup = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="flex items-center justify-between px-4 pt-4">
      <p className="text-[13px] font-bold text-(--forest)">Events</p>
      <span className="flex items-center gap-1 rounded-lg bg-(--clay) px-2.5 py-1.5 text-[9px] font-semibold text-white">
        <Plus size={10} /> Create
      </span>
    </div>

    <div className="mt-3 flex flex-wrap gap-1.5 px-4">
      {FILTERS.map((filter) => (
        <span
          key={filter}
          className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${
            filter === 'All'
              ? 'bg-(--forest) text-white'
              : 'border border-gray-200 bg-white text-(--copy)'
          }`}
        >
          {filter}
        </span>
      ))}
    </div>

    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,125px),1fr))] gap-3 p-4">
      {EVENTS.map((event) => (
        <div
          key={event.title}
          className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
        >
          <div className="relative">
            <PreviewCover photo={event.photo} />
            <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-(--forest)">
              {event.badge}
            </span>
          </div>
          <div className="p-2.5">
            <p className="text-[11px] font-bold text-(--forest)">{event.title}</p>
            <p className="mt-1.5 flex items-center gap-1 text-[8px] text-(--copy)">
              <Calendar size={9} className="text-(--clay)" />
              {event.date}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[8px] text-(--copy)">
              <MapPin size={9} className="text-(--clay)" />
              {event.location}
            </p>
            <span className="mt-2.5 block rounded-lg bg-(--forest) py-1.5 text-center text-[9px] font-semibold text-white">
              Register
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default EventsMockup;
