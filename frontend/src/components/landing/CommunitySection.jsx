import { useState } from 'react';
import { BookOpen, CalendarDays, CalendarHeart, GraduationCap, KeyRound, MessagesSquare, Store } from 'lucide-react';

const spaces = [
  { label: 'Feed', icon: MessagesSquare, x: 50, y: 12, title: 'Ask your classmates', detail: 'Start a study group or see who’s heading to the match.' },
  { label: 'Schedule', icon: CalendarDays, x: 80, y: 31, title: 'Find time between classes', detail: 'Check your timetable before making plans with friends.' },
  { label: 'Market', icon: Store, x: 80, y: 69, title: 'Give a textbook a second life', detail: 'Buy a used copy from someone who took the course last term.' },
  { label: 'Notes', icon: BookOpen, x: 50, y: 88, title: 'Catch up on a missed lecture', detail: 'Find notes shared by someone in your department.' },
  { label: 'Events', icon: CalendarHeart, x: 20, y: 69, title: 'Make plans after class', detail: 'Discover the next workshop, club meetup, or campus fest.' },
  { label: 'Lost & Found', icon: KeyRound, x: 20, y: 31, title: 'Get a lost item home', detail: 'Post where you found a set of keys so its owner can find you.' },
];

export default function CommunitySection() {
  const [selected, setSelected] = useState(spaces[0]);
  const SelectedIcon = selected.icon;

  return (
    <section id="about" aria-labelledby="community-title" className="scroll-mt-20 border-y border-(--line) bg-(--sage) px-5 py-14 sm:px-6 lg:py-20">
      <div className="mx-auto grid max-w-[1190px] items-center gap-8 md:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="community-title" className="text-[clamp(2.5rem,5vw,4.6rem)] font-bold leading-[1.02] tracking-[-0.065em] text-(--forest)">
            Campus life,<br /><em className="font-serif font-normal text-(--clay)">together.</em>
          </h2>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-(--copy) sm:text-lg">
            A classmate’s notes. A club’s open invite. The keys someone left in the library.
            Explore where those connections happen on Unifye.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-(--line) bg-white">
          <div role="group" aria-label="Explore campus spaces"
            className="relative mx-auto h-[260px] w-full max-w-[480px] sm:h-[300px]">
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              {spaces.map(space => (
                <line key={space.label} x1="50" y1="50" x2={space.x} y2={space.y}
                  vectorEffect="non-scaling-stroke" strokeWidth={selected === space ? 2 : 1}
                  stroke={selected === space ? 'var(--clay)' : 'var(--line)'} />
              ))}
            </svg>
            <div aria-hidden="true" className="absolute top-1/2 left-1/2 flex size-[68px] -translate-1/2 items-center justify-center rounded-full border border-[#ead2ca] bg-(--peach) text-(--clay)">
              <GraduationCap size={30} strokeWidth={1.6} />
            </div>
            {spaces.map(space => (
              <button type="button" key={space.label} aria-pressed={selected === space}
                aria-controls="community-example" onClick={() => setSelected(space)}
                style={{ left: space.x + '%', top: space.y + '%' }}
                className="absolute min-h-11 -translate-1/2 cursor-pointer whitespace-nowrap rounded-full border border-(--line) bg-white px-3 text-xs font-semibold text-(--forest) transition-colors hover:border-(--pine) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--forest) aria-pressed:border-(--forest) aria-pressed:bg-(--forest) aria-pressed:text-white motion-reduce:transition-none sm:px-4 sm:text-sm">
                {space.label}
              </button>
            ))}
          </div>
          <div id="community-example" aria-live="polite" aria-atomic="true" className="flex min-h-28 items-start gap-3 border-t border-(--line) px-5 py-5 sm:px-7">
            <SelectedIcon aria-hidden="true" size={20} className="mt-1 shrink-0 text-(--clay)" />
            <div><h3 className="font-semibold text-(--forest)">{selected.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-(--copy)">{selected.detail}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
