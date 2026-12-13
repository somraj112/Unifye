import React from 'react';
import { Plus } from 'lucide-react';

const DAYS = ['Mon 07', 'Tue 08', 'Wed 09', 'Thu 10', 'Fri 11'];
const TIMES = ['9am', '10am', '11am', '12pm', '1pm', '2pm', '3pm'];

/** Week view with a personal (blue) and a college (amber) entry. */
const ScheduleMockup = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="flex items-center justify-between gap-3 px-4 pt-4">
      <p className="text-[13px] font-bold text-(--forest)">Schedule</p>
      <span className="flex shrink-0 items-center gap-1 rounded-lg bg-(--clay) px-2.5 py-1.5 text-[9px] font-semibold text-white">
        <Plus size={10} /> Add Schedule
      </span>
    </div>

    <div className="mt-2.5 flex px-4">
      <span className="flex rounded-lg bg-gray-100 p-0.5">
        <span className="rounded-md bg-white px-2.5 py-1 text-[9px] font-medium text-(--forest) shadow-sm">
          My Schedule
        </span>
        <span className="px-2.5 py-1 text-[9px] font-medium text-(--copy)">College Schedule</span>
      </span>
    </div>

    <div className="mt-3 px-4 pb-4">
      <div className="overflow-hidden rounded-lg border border-gray-100">
        <div className="grid grid-cols-[34px_repeat(5,1fr)] border-b border-gray-100 bg-gray-50/60">
          <span />
          {DAYS.map((day, index) => (
            <span
              key={day}
              className={`border-l border-gray-100 py-1.5 text-center text-[9px] font-semibold ${
                index === 4 ? 'text-(--forest)' : 'text-(--copy)'
              }`}
            >
              {day}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-[34px_repeat(5,1fr)]">
          <div className="flex flex-col">
            {TIMES.map((time) => (
              <span
                key={time}
                className="h-7 border-b border-gray-100 text-center text-[8px] leading-7 text-(--muted)"
              >
                {time}
              </span>
            ))}
          </div>

          {DAYS.map((day, column) => (
            <div key={day} className="relative border-l border-gray-100">
              {TIMES.map((time) => (
                <div key={time} className="h-7 border-b border-gray-100" />
              ))}

              {column === 1 && (
                <div className="absolute left-0.5 right-0.5 top-[30px] rounded bg-(--pine) px-1 py-0.5 text-[7px] font-medium text-white">
                  Design Lab
                </div>
              )}
              {column === 3 && (
                <div className="absolute left-0.5 right-0.5 top-[58px] rounded bg-(--clay) px-1 py-0.5 text-[7px] font-medium text-white">
                  DBMS Lecture
                </div>
              )}
              {column === 4 && (
                <div className="absolute left-0.5 right-0.5 top-[16px] rounded bg-(--pine) px-1 py-0.5 text-[7px] font-medium text-white">
                  Team Meetup
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default ScheduleMockup;
