import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

const phoneWidth = '(width < 40rem)';
const compactViews = { timeGridWeek: { dayHeaderFormat: { weekday: 'narrow', day: 'numeric' } } };

const ScheduleCalendar = ({ events, onEventClick, onDatesSet, view }) => {
  const [isPhone, setIsPhone] = React.useState(() => window.matchMedia(phoneWidth).matches);

  React.useEffect(() => {
    const media = window.matchMedia(phoneWidth);
    const update = () => setIsPhone(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const eventDidMount = (info) => {
    info.el.style.borderRadius = '4px';
    info.el.style.border = 'none';
    info.el.style.padding = '2px';
  };

  return (
    <div className="schedule-calendar-wrapper h-[calc(100dvh-21rem)] lg:h-[calc(100dvh-200px)] min-h-[420px] bg-white rounded-xl shadow-sm p-2 lg:p-4">
      <style>{`
        .schedule-calendar-wrapper .fc {
          --fc-button-bg-color: var(--forest);
          --fc-button-border-color: var(--forest);
          --fc-button-hover-bg-color: var(--pine);
          --fc-button-hover-border-color: var(--pine);
          --fc-button-active-bg-color: var(--clay);
          --fc-button-active-border-color: var(--clay);
          --fc-border-color: var(--line);
          --fc-today-bg-color: var(--sage);
          --fc-now-indicator-color: var(--clay);
          --fc-highlight-color: var(--peach);
          --fc-event-bg-color: var(--pine);
          --fc-event-border-color: var(--pine);
          --fc-neutral-text-color: var(--muted);
        }
        .schedule-calendar-wrapper { container-type: inline-size; }
        @container (width < 44rem) {
          .schedule-calendar-wrapper .fc .fc-toolbar {
            display: grid;
            grid-template-columns: auto auto;
            gap: 0.6rem 0.25rem;
            margin-bottom: 1rem;
          }
          .schedule-calendar-wrapper .fc-toolbar-chunk:nth-child(2) {
            grid-area: 1 / 1 / 2 / -1;
            text-align: center;
          }
          .schedule-calendar-wrapper .fc-toolbar-chunk:last-child { justify-self: end; }
          .schedule-calendar-wrapper .fc .fc-button {
            font-size: clamp(0.75rem, 3.6cqw, 0.875rem);
            min-height: 2.5rem;
            padding: 0.25rem 1.6cqw;
          }
          .schedule-calendar-wrapper .fc .fc-today-button { margin-left: 1cqw; }
          .schedule-calendar-wrapper .fc-view-harness { font-size: 0.75rem; }
        }
        .fc-toolbar-title {
            font-size: 1.25rem !important;
            font-weight: 600 !important;
        }
        .fc-col-header-cell-cushion {
            padding-top: 8px;
            padding-bottom: 8px;
            color: var(--forest);
        }
        .fc-timegrid-slot-label-cushion {
          color: var(--copy);
        }
        .fc-event {
            box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
      `}</style>
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={view ?? (isPhone ? 'timeGridDay' : 'timeGridWeek')}
        views={isPhone ? compactViews : undefined}
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay'
        }}
        datesSet={onDatesSet}
        events={events}
        editable={false}
        selectable={false}
        selectMirror={true}
        dayMaxEvents={true}
        weekends={true}
        height="100%"
        eventDidMount={eventDidMount}
        eventClick={(info) => {
          if (onEventClick) {
            onEventClick(info.event);
          }
        }}
        // Custom event content could go here if we want more detail
      />
    </div>
  );
};

export default ScheduleCalendar;
