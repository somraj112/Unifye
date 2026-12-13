import { useRef } from 'react';
import PaperFlight from './PaperFlight';
import Reveal from './Reveal';
import { BookOpen, CalendarDays, Compass, MapPin, Search, ShoppingBag } from 'lucide-react';
import FeedMockup from './mockups/FeedMockup';
import ScheduleMockup from './mockups/ScheduleMockup';
import EventsMockup from './mockups/EventsMockup';
import NotesMockup from './mockups/NotesMockup';
import MarketMockup from './mockups/MarketMockup';
import LostFoundMockup from './mockups/LostFoundMockup';

const previews = [
  { label: 'Campus Feed', icon: Compass, view: FeedMockup, text: 'Share a campus update, post a photo, or join a conversation.' },
  { label: 'Schedule', icon: CalendarDays, view: ScheduleMockup, text: 'Keep your classes and Google Calendar commitments together.' },
  { label: 'Events', icon: MapPin, view: EventsMockup, text: 'Browse workshops, club meetups, and festivals around campus.' },
  { label: 'Notes', icon: BookOpen, view: NotesMockup, text: 'Browse material from classmates by department, semester, and subject.' },
  { label: 'Marketplace', icon: ShoppingBag, view: MarketMockup, text: 'Find secondhand books and gear from other students on campus.' },
  { label: 'Lost & Found', icon: Search, view: LostFoundMockup, text: 'Check recent reports or let classmates know what you found.' },
];

export default function ShowcaseSection() {
  const grid = useRef(null);

  return (
    <section id="features" className="scroll-mt-20 bg-white pt-14 lg:pt-20">
      <div id="showcase" className="relative isolate mx-auto max-w-[1350px] scroll-mt-24">
        <h2 className="px-5 md:px-14 xl:px-20 text-4xl font-bold tracking-tight text-(--forest) sm:text-5xl">
          Explore your campus
        </h2>
        <PaperFlight grid={grid} />
        <div ref={grid} className="grid gap-x-6 gap-y-14 px-8 py-14 md:grid-cols-2 md:gap-y-20 md:px-14 md:py-20 xl:px-20">
          {previews.map(({ label, icon: Icon, text, view: View }, index) => (
            <Reveal key={label} delay={index % 2 * 100}>
              <article className="flex h-full flex-col rounded-3xl border border-(--line) bg-(--ivory) p-4 sm:p-7">
                <h3 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-(--forest)">
                  <Icon aria-hidden="true" size={23} className="text-(--clay)" />
                  {label}
                </h3>
                <p className="mt-2 mb-6 leading-relaxed text-(--copy)">{text}</p>
                <div aria-hidden="true" className="feature-preview grid flex-1 items-center overflow-hidden rounded-2xl border border-(--line) bg-white shadow-sm">
                  <View />
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
