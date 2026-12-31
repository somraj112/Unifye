import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import useDraftDialog from '../../hooks/useDraftDialog';
import scheduleService, { clearCalendarVerifier } from '../../services/schedule.service';
import Button from '../ui/Button';
import Loader from '../ui/Loader';
import EmptyState from '../ui/EmptyState';
import AddScheduleModal from './AddScheduleModal';
import ScheduleCalendar from './ScheduleCalendar';

function formatEvents(events, color) {
  return events.map(event => {
    const start = event.start?.dateTime || event.start?.date || event.startDateTime || event.start;
    const end = event.end?.dateTime || event.end?.date || event.endDateTime || event.end;
    return {
      ...event,
      start,
      end,
      // FullCalendar's local wall times can collapse two different instants at DST fallback.
      extendedProps: { ...event.extendedProps, originalStart: start, originalEnd: end },
      backgroundColor: color,
      borderColor: color,
      title: event.summary || event.title,
    };
  });
}

function connectionIssue(data) {
  if (data?.code === 'GOOGLE_RECONNECT_REQUIRED') {
    return {
      title: 'Google Calendar access needed',
      description: 'Reconnect your calendar to see and manage your events in Unifye.',
      connectLabel: 'Reconnect Google Calendar',
    };
  }
  // Older servers return the disconnected state as a 403 with a message.
  if (data?.googleConnected === false || (data?.msg ?? data?.message) === 'Google Calendar not connected') {
    return {
      title: 'Google Calendar is not connected',
      description: 'Connect your Google Calendar to view and manage your schedule.',
      connectLabel: 'Connect Google Calendar',
    };
  }
  return null;
}

function requestIssue(error) {
  if (error.response?.status === 401) {
    return { title: 'Your session expired', description: 'Log in again to access your schedule.', login: true };
  }
  return connectionIssue(error.response?.data);
}

const SchedulePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [revision, setRevision] = useState(0);
  const [range, setRange] = useState(null);
  const [issue, setIssue] = useState(null);
  const [scheduleData, setScheduleData] = useState(null);
  const [activeTab, setActiveTab] = useState('personal');
  const editor = useDraftDialog();
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (searchParams.get('error') === 'google_auth_failed') clearCalendarVerifier();
  }, [searchParams]);

  const onDatesSet = useCallback(({ start, end }) => {
    const next = { start: start.toISOString(), end: end.toISOString() };
    setRange(current => current?.start === next.start && current.end === next.end ? current : next);
  }, []);

  useEffect(() => {
    if (!range) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function loadSchedule() {
      try {
        const data = await scheduleService.getSchedule(range, { signal });
        if (signal.aborted) return;
        const connection = connectionIssue(data);
        if (connection) {
          setIssue(connection);
          return;
        }

        // Google returns an event list. Also support grouped timetable responses.
        const personal = Array.isArray(data) ? data : data.personal ?? [];
        const college = Array.isArray(data) ? [] : data.college ?? [];
        setScheduleData({
          range,
          revision,
          personal: formatEvents(personal, 'var(--pine)'),
          college: formatEvents(college, 'var(--clay)'),
        });
        setIssue(null);
      } catch (error) {
        if (signal.aborted) return;
        setIssue(requestIssue(error) ?? {
          title: 'Schedule unavailable',
          description: error.response?.data?.msg || 'Could not reach the schedule service. Check your connection and try again.',
        });
      }
    }

    loadSchedule();
    return () => controller.abort();
  }, [range, revision]);

  const reloadSchedule = () => {
    setIssue(null);
    setRevision(current => current + 1);
  };

  const saveChange = async (request, successMessage) => {
    try {
      if (!await editor.save(request)) return;
      toast.success(successMessage);
      reloadSchedule();
    } catch (error) {
      const problem = requestIssue(error);
      if (problem) {
        editor.close();
        setIssue(problem);
      } else {
        toast.error(error.response?.data?.msg || 'Could not save the schedule change. Try again.');
      }
    }
  };

  const handleDeleteSchedule = (id) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      saveChange(() => scheduleService.deleteSchedule(id), 'Schedule deleted successfully!');
    }
  };

  const handleConnectGoogle = async () => {
    setConnecting(true);
    if (searchParams.get('error') === 'google_auth_failed') {
      const params = new URLSearchParams(searchParams);
      params.delete('error');
      setSearchParams(params, { replace: true });
    }
    try {
      const { url } = await scheduleService.connectGoogle();
      if (!url) throw new Error('Missing connection URL');
      window.location.assign(url);
    } catch (error) {
      setConnecting(false);
      setIssue(requestIssue(error) ?? {
        title: 'Unable to connect Google Calendar',
        description: error.response?.data?.msg || 'Check your connection and try again.',
        connectLabel: 'Try again',
      });
    }
  };

  // A previous request or background refresh must not unmount a newer draft.
  if (issue && !editor.isOpen) {
    const consentFailed = issue.connectLabel && searchParams.get('error') === 'google_auth_failed';
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <EmptyState
          title={issue.title}
          description={consentFailed ? 'Could not verify this Calendar connection. Start again in this tab.' : issue.description}
          icon={CalendarIcon}
        />
        {issue.login ? (
          <Link className="font-semibold text-(--clay) underline" to="/login">Log in</Link>
        ) : issue.connectLabel ? (
          <Button onClick={handleConnectGoogle} isLoading={connecting}>{issue.connectLabel}</Button>
        ) : (
          <Button onClick={reloadSchedule}>Try again</Button>
        )}
      </div>
    );
  }

  // Keep FullCalendar mounted while loading so it retains the selected date and view.
  const loading = scheduleData?.range !== range || scheduleData?.revision !== revision;
  const currentEvents = loading ? [] : scheduleData[activeTab];

  return (
    <div className="max-w-7xl mx-auto py-5 lg:py-6 lg:px-4 space-y-4 lg:space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>
           <p className="text-gray-500 text-sm mt-1">Manage your academic and personal calendar.</p>
        </div>
        
        <div className="flex w-full flex-wrap gap-3 xl:w-auto">
             {/* Toggle Tabs */}
            <div className="bg-gray-100 p-1 rounded-lg grid grid-cols-2 grow xl:grow-0 items-center">
                <button
                    onClick={() => setActiveTab('personal')}
                    className={`px-1 sm:px-4 py-2 text-sm font-medium rounded-md transition-all ${
                        activeTab === 'personal' 
                        ? 'bg-(--forest) text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    My Schedule
                </button>
                <button
                    onClick={() => setActiveTab('college')}
                    className={`px-1 sm:px-4 py-2 text-sm font-medium rounded-md transition-all ${
                        activeTab === 'college' 
                        ? 'bg-(--forest) text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    College Schedule
                </button>
            </div>

            <Button className="grow xl:grow-0" disabled={loading} icon={Plus} onClick={() => editor.open()}>
                Add Schedule
            </Button>
        </div>
      </div>

      <div className="relative" aria-busy={loading}>
        <ScheduleCalendar events={currentEvents} onDatesSet={onDatesSet} onEventClick={editor.open} />
        {loading && <Loader className="absolute inset-x-0 top-1/2 z-10 pointer-events-none" />}
      </div>

      <AddScheduleModal
        isOpen={editor.isOpen}
        onClose={editor.close}
        onCreate={data => saveChange(() => scheduleService.createSchedule(data), 'Schedule added successfully!')}
        onUpdate={(id, data) => saveChange(() => scheduleService.updateSchedule(id, data), 'Schedule updated successfully!')}
        onDelete={handleDeleteSchedule}
        isCreating={editor.saving}
        initialData={editor.item}
      />
    </div>
  );
};

export default SchedulePage;
