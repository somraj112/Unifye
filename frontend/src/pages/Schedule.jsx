import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SchedulePage from '../components/Schedule/SchedulePage';
import Loader from '../components/ui/Loader';
import scheduleService from '../services/schedule.service';

function CalendarReturn({ ticket }) {
  const navigate = useNavigate();
  const pending = useRef(null);
  useEffect(() => {
    let active = true;
    // React Strict Mode can restart the effect. Redeem this ticket only once.
    pending.current ??= scheduleService.completeGoogle(ticket).catch(() => false);
    pending.current.then(connected => {
      if (active) {
        navigate(connected ? '/schedule' : '/schedule?error=google_auth_failed', { replace: true });
      }
    });
    return () => { active = false; };
  }, [navigate, ticket]);

  return <Loader className="min-h-[60vh]" size="lg" />;
}

const Schedule = () => {
  const { hash } = useLocation();
  const ticket = new URLSearchParams(hash.slice(1)).get('calendarTicket');
  return ticket ? <CalendarReturn key={ticket} ticket={ticket} /> : <SchedulePage />;
};

export default Schedule;
