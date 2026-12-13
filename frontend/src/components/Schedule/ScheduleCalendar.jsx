import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

const ScheduleCalendar = ({ events, onEventClick, view = 'timeGridWeek' }) => {
  
  const eventDidMount = (info) => {
    info.el.style.borderRadius = '4px';
    info.el.style.border = 'none';
    info.el.style.padding = '2px';
  };

  return (
    <div className="schedule-calendar-wrapper h-[calc(100vh-200px)] min-h-[500px] bg-white rounded-xl shadow-sm p-4">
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
        initialView={view}
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay'
        }}
        events={events} // Pass events directly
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
