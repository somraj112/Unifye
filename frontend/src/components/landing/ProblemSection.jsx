import React from 'react';
import {
  BellOff,
  CalendarX,
  Check,
  Clock4,
  FileQuestion,
  MessagesSquare,
  SearchX,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import Reveal from './Reveal';

const PROBLEMS = [
  {
    icon: MessagesSquare,
    title: 'Updates get lost',
    text: 'Announcements vanish across a dozen different group chats.',
  },
  {
    icon: CalendarX,
    title: 'You miss what matters',
    text: 'Events, deadlines and opportunities slip past unnoticed.',
  },
  {
    icon: FileQuestion,
    title: 'Notes are scattered',
    text: 'The material you need is split across drives and folders.',
  },
  {
    icon: Clock4,
    title: 'Schedules are chaos',
    text: 'Lectures, labs and personal commitments never line up.',
  },
  {
    icon: ShoppingCart,
    title: 'Campus trading is awkward',
    text: 'Buying and selling with people just down the hall is a hassle.',
  },
  {
    icon: SearchX,
    title: 'Lost things stay lost',
    text: 'No single place to report or claim belongings.',
  },
];

const SOLUTIONS = [
  'One campus feed for every announcement',
  'Every event and opportunity in one calendar',
  'Notes organised by department, semester and subject',
  'College timetable and personal calendar together',
  'A marketplace built for your own campus',
  'A central lost & found board',
];

const ProblemSection = () => (
  <section className="relative py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-5 sm:px-6">
      <Reveal className="mx-auto max-w-3xl text-center">
        <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#FF4D4D]">
          The fragmentation
        </span>
        <h2 className="mt-4 text-[2.1rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-gray-900 sm:text-5xl">
          College Life Is Connected.
          <span className="block text-gray-400">Your Apps Aren&rsquo;t.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-gray-600">
          Your college already runs on shared spaces, shared people and shared context. But the
          software you use to stay connected is scattered across a dozen unrelated tools. Unifye
          replaces that patchwork with one place that finally feels like your campus.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        {/* The problem */}
        <Reveal className="rounded-[26px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gray-100 text-gray-500">
              <BellOff size={17} />
            </span>
            <div>
              <h3 className="text-lg font-bold text-gray-900">The way it works today</h3>
              <p className="text-sm text-gray-500">Six problems, one very tired student.</p>
            </div>
          </div>

          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {PROBLEMS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="group rounded-2xl border border-gray-100 bg-gray-50/60 p-4 transition-colors duration-200 hover:border-gray-200 hover:bg-gray-50"
              >
                <Icon size={18} className="text-gray-400 transition-colors group-hover:text-gray-500" />
                <p className="mt-3 text-[15px] font-semibold text-gray-900">{title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-gray-500">{text}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* The solution */}
        <Reveal delay={120} className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FF8A8A] via-[#FF4D4D] to-[#E11D48] p-6 text-white shadow-2xl shadow-red-200/60 sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div
              className="absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                backgroundSize: '22px 22px',
              }}
            />
          </div>

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] backdrop-blur">
              <Sparkles size={12} />
              The Unifye way
            </span>

            <h3 className="mt-5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              One campus.
              <br />
              One community.
              <br />
              One platform.
            </h3>

            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/85">
              Everything that happens on your campus — the feed, the timetable, the events, the
              notes, the marketplace and the lost & found board — living inside a single
              experience built for students.
            </p>

            <ul className="mt-7 space-y-3">
              {SOLUTIONS.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/20 backdrop-blur">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span className="text-[14.5px] leading-snug text-white/90">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
);

export default ProblemSection;
