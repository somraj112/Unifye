import React from 'react';
import { BookOpen, CalendarDays, Newspaper, ShoppingBag } from 'lucide-react';

const FEATURES = [
  {
    icon: Newspaper,
    title: 'Campus feed',
    text: 'Announcements and updates from everyone on campus.',
  },
  {
    icon: CalendarDays,
    title: 'Schedule & events',
    text: 'Every lecture, fest and deadline in one clear view.',
  },
  {
    icon: BookOpen,
    title: 'Notes library',
    text: 'Share and find notes with the people in your batch.',
  },
  {
    icon: ShoppingBag,
    title: 'Market & lost & found',
    text: 'Buy, sell and recover items without leaving campus.',
  },
];

const Brand = ({ inverted = false }) => (
  <div className="flex items-center gap-2.5">
    <span
      className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold shadow-lg ${
        inverted ? 'bg-(--ivory) text-(--forest) shadow-black/10' : 'bg-(--forest) text-white shadow-(--forest)/10'
      }`}
    >
      U
    </span>
    <span
      className={`text-xl font-bold tracking-tight ${inverted ? 'text-white' : 'text-gray-900'}`}
    >
      Unifye
    </span>
  </div>
);

const BrandPanel = () => (
  <section className="relative hidden overflow-hidden bg-gradient-to-br from-(--pine) via-(--forest) to-(--forest) lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-14">
    {/* Decorative background */}
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute -bottom-40 -right-20 h-[28rem] w-[28rem] rounded-full bg-white/10 blur-3xl" />
      <div className="absolute left-1/3 top-1/3 h-40 w-40 rounded-full bg-(--sage)/5 blur-2xl" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>

    <div className="relative">
      <Brand inverted />
    </div>

    <div className="relative max-w-lg">
      <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">
        <span className="h-1.5 w-1.5 rounded-full bg-(--peach)" />
        Built for students
      </p>

      <h2 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-white xl:text-[2.75rem]">
        Your campus life,
        <br />
        all in one place.
      </h2>
      <p className="mt-4 text-[15px] leading-relaxed text-(--sage)">
        Unifye brings your feed, timetable, events, notes and marketplace together —
        so you spend less time juggling apps and more time on campus.
      </p>

      <ul className="mt-9 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--peach) text-(--clay)">
              <feature.icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{feature.title}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-(--sage)">{feature.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>

    <div className="relative flex items-center gap-3">
      <div className="flex -space-x-2.5">
        {['A', 'R', 'M', 'S'].map((letter, index) => (
          <span
            key={letter}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/60 bg-white/20 text-xs font-bold text-white backdrop-blur"
            style={{ zIndex: 4 - index }}
          >
            {letter}
          </span>
        ))}
      </div>
      <p className="text-[13px] leading-snug text-(--sage)">
        Join students already sharing notes, events and opportunities on Unifye.
      </p>
    </div>
  </section>
);

const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="min-h-screen bg-(--ivory) font-sans text-gray-900 lg:grid lg:grid-cols-[1.05fr_1fr]">
    <BrandPanel />

    <main className="flex min-h-screen flex-col px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
      <div className="lg:hidden">
        <Brand />
      </div>

      <div className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-8">
        <header className="mb-8 animate-[authFadeUp_0.5s_ease-out_both]">
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight text-gray-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-gray-500">{subtitle}</p>
        </header>

        {children}
      </div>

      {footer && (
        <footer className="mx-auto w-full max-w-[26rem] animate-[authFadeUp_0.5s_ease-out_0.08s_both]">
          {footer}
        </footer>
      )}
    </main>

    <style>{`
      @keyframes authFadeUp {
        from { opacity: 0; transform: translateY(12px); }
        to   { opacity: 1; transform: translateY(0); }
      }
    `}</style>
  </div>
);

export default AuthLayout;
