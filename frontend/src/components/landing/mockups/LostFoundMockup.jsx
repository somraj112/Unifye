import React from 'react';
import { Calendar, MapPin, Plus } from 'lucide-react';
import PreviewCover from './PreviewCover';

const FILTERS = ['All', 'Lost', 'Found'];

const reports = [
  { photo: 'charger', title: 'Mac Charger', status: 'Found', place: 'Library', description: 'Found by the reading desks around 4 pm.' },
  { photo: 'keys', title: 'House Keys', status: 'Lost', place: 'Main courtyard', description: 'Two keys with a blue tag, last seen by the benches.' },
];

const LostFoundMockup = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="flex items-center justify-between px-4 pt-4">
      <p className="text-[13px] font-bold text-(--forest)">Lost & Found</p>
      <span className="flex items-center gap-1 rounded-lg bg-(--clay) px-2.5 py-1.5 text-[9px] font-semibold text-white">
        <Plus size={10} /> Report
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
      {reports.map(item => (
        <div key={item.photo} className="flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="relative">
            <PreviewCover photo={item.photo} />
            <span className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-white ${item.status === 'Found' ? 'bg-emerald-700' : 'bg-red-600'}`}>
              {item.status}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-3">
            <p className="text-[11px] font-bold text-(--forest)">{item.title}</p>
            <p className="mt-1.5 flex items-center gap-1 text-[8px] text-(--copy)">
              <MapPin size={9} className="text-(--muted)" /> {item.place}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[8px] text-(--copy)">
              <Calendar size={9} className="text-(--muted)" /> 2026-12-11
            </p>
            <p className="mt-1.5 flex-1 text-[8px] leading-snug text-(--copy)">
              {item.description}
            </p>
            <span className="mt-2.5 block rounded-lg bg-(--forest) py-1.5 text-center text-[9px] font-semibold text-white">
              Mark as Resolved
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default LostFoundMockup;
