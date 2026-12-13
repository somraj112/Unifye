import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, Bookmark, ChevronLeft, ChevronRight, MapPin, Pin } from 'lucide-react';
import './noticeboard.css';

const notices = [
  { type: 'Campus events', title: 'Open mic night', lines: ['OPEN', 'MIC'], place: 'Amphitheatre', detail: 'Friday · 6 PM', art: 'mic' },
  { type: 'Notes library', title: 'Design study notes', lines: ['DESIGN', 'NOTES'], place: 'Design department', detail: 'Semester 3 · PDF', art: 'notes' },
  { type: 'Marketplace', title: 'Secondhand book sale', lines: ['BOOK', 'SWAP'], place: 'Library steps', detail: 'Saturday · Noon', art: 'books' },
];

function Noticeboard() {
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState([]);
  const notice = notices[index];
  const isSaved = saved.includes(notice.title);
  const move = (step) => setIndex(current => (current + step + notices.length) % notices.length);

  return (
    <section className="noticeboard" aria-label="Campus noticeboard preview">
      <div className="board-header"><span><Pin size={15} /> Campus board</span><small>Preview</small></div>
      <article className="notice-card" aria-live="polite" aria-atomic="true">
        <div className={'notice-poster poster-' + notice.art} aria-hidden="true">
          <div className="poster-print">UNIFYE <span> / </span> {notice.type.toUpperCase()}</div>
          <div className="poster-title">{notice.lines.map(line => <span key={line}>{line}</span>)}</div>
          <div className="poster-object" />
          <div className="poster-caption">{notice.detail}</div>
        </div>
        <div className="notice-details">
          <div><small>{notice.type}</small><h2>{notice.title}</h2><p><MapPin size={13} />{notice.place} · {notice.detail}</p></div>
          <button type="button" aria-label={'Bookmark ' + notice.title} aria-pressed={isSaved}
            onClick={() => setSaved(current => current.includes(notice.title) ? current.filter(title => title !== notice.title) : [...current, notice.title])}>
            <Bookmark size={19} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </article>
      <div className="board-controls"><span>On the board <b>{index + 1} / {notices.length}</b></span><div>
        <button type="button" aria-label="Previous notice" onClick={() => move(-1)}><ChevronLeft size={17}/></button>
        <button type="button" className="next-notice" aria-label="Next notice" onClick={() => move(1)}>Next <ChevronRight size={17} aria-hidden="true" /></button>
      </div></div>
    </section>
  );
}

export default function HeroSection() {
  return (
    <section id="home" className="campus-hero">
      <div className="campus-hero-inner">
        <div className="campus-intro">
          <h1>Your campus,<br/><em>in the loop.</em></h1>
          <p>Find Friday’s plans, borrow a classmate’s notes, and catch up on campus. It all starts on Unifye.</p>
          <div className="campus-actions">
            <Link to="/signup">Join your campus <ArrowRight size={17}/></Link>
            <a href="#features">Explore features <ArrowDownRight size={16}/></a>
          </div>
        </div>
        <Noticeboard />
      </div>
    </section>
  );
}
