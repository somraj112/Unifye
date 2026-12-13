import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import Reveal from './Reveal';
import { MockApp } from './mockups/MockShell';
import FeedMockup from './mockups/FeedMockup';
import ScheduleMockup from './mockups/ScheduleMockup';
import EventsMockup from './mockups/EventsMockup';
import NotesMockup from './mockups/NotesMockup';
import MarketMockup from './mockups/MarketMockup';
import LostFoundMockup from './mockups/LostFoundMockup';

const FeatureCard = ({ icon: Icon, tone, title, description, children, className = '', delay = 0 }) => (
  <Reveal
    delay={delay}
    className={`group relative flex flex-col overflow-hidden rounded-[26px] border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gray-200 hover:shadow-2xl hover:shadow-gray-900/5 sm:p-7 ${className}`}
  >
    <span
      className={`grid h-11 w-11 place-items-center rounded-2xl ${
        tone === 'coral'
          ? 'bg-red-50 text-[#FF4D4D]'
          : tone === 'violet'
            ? 'bg-violet-50 text-violet-500'
            : tone === 'amber'
              ? 'bg-amber-50 text-amber-500'
              : tone === 'emerald'
                ? 'bg-emerald-50 text-emerald-500'
                : tone === 'sky'
                  ? 'bg-sky-50 text-sky-500'
                  : 'bg-gray-100 text-gray-600'
      }`}
    >
      <Icon size={20} strokeWidth={2.2} />
    </span>

    <h3 className="mt-5 text-xl font-bold tracking-tight text-gray-900">{title}</h3>
    <p className="mt-2 max-w-md text-[15px] leading-relaxed text-gray-600">{description}</p>

    <div className="mt-6 flex-1">{children}</div>
  </Reveal>
);

const ViewAction = () => (
  <a
    href="#showcase"
    className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#FF4D4D] transition-colors hover:text-[#E63E3E]"
  >
    See it in action
    <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
  </a>
);

const MockFrame = ({ children, className = '' }) => (
  <div
    className={`overflow-hidden rounded-2xl border border-gray-100 bg-[#FBFBFB] shadow-sm ${className}`}
    aria-hidden="true"
  >
    {children}
  </div>
);

const FeaturesSection = () => (
  <section id="features" className="relative scroll-mt-20 py-20 sm:py-24">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent"
    />

    <div className="mx-auto max-w-7xl px-5 sm:px-6">
      <Reveal className="mx-auto max-w-3xl text-center">
        <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#FF4D4D]">
          The ecosystem
        </span>
        <h2 className="mt-4 text-[2.1rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-gray-900 sm:text-5xl">
          Everything Your Campus Needs.
          <span className="landing-gradient-text block">All Together.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-gray-600">
          Six modules that were designed together, so they feel like one product instead of six
          separate apps stitched together.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6 lg:gap-6">
        {/* Campus Feed — large */}
        <FeatureCard
          icon={Compass}
          tone="coral"
          title="Campus Feed"
          description="A social space for your whole campus. Post updates, share photos and videos, and talk to the people around you."
          className="lg:col-span-4"
        >
          <MockFrame className="h-[320px] sm:h-[360px]">
            <MockApp active="feed" className="h-full">
              <FeedMockup />
            </MockApp>
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Smart Schedule */}
        <FeatureCard
          icon={Calendar}
          tone="violet"
          title="Smart Schedule"
          description="Connect Google Calendar and see your college timetable beside your personal commitments."
          className="lg:col-span-2"
          delay={80}
        >
          <MockFrame className="h-[268px]">
            <ScheduleMockup />
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Campus Events */}
        <FeatureCard
          icon={MapPin}
          tone="amber"
          title="Campus Events"
          description="Discover hackathons, workshops, fests and seminars happening around you — and register in a tap."
          className="lg:col-span-2"
        >
          <MockFrame className="h-[300px]">
            <EventsMockup />
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Notes Library */}
        <FeatureCard
          icon={BookOpen}
          tone="emerald"
          title="Notes Library"
          description="A shared library of study material organised by department, semester and subject."
          className="lg:col-span-2"
          delay={80}
        >
          <MockFrame className="h-[300px]">
            <NotesMockup />
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Marketplace */}
        <FeatureCard
          icon={ShoppingBag}
          tone="sky"
          title="Student Marketplace"
          description="Buy and sell books, electronics and gear with students from your own campus."
          className="lg:col-span-2"
          delay={160}
        >
          <MockFrame className="h-[300px]">
            <MarketMockup />
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Lost & Found */}
        <FeatureCard
          icon={Search}
          tone="coral"
          title="Lost & Found"
          description="Report what you have lost, claim what someone found, and help belongings find their way home."
          className="lg:col-span-3"
        >
          <MockFrame className="h-[280px]">
            <LostFoundMockup />
          </MockFrame>
          <ViewAction />
        </FeatureCard>

        {/* Summary card */}
        <Reveal
          delay={120}
          className="relative flex flex-col justify-between overflow-hidden rounded-[26px] bg-gray-950 p-7 text-white shadow-2xl shadow-gray-900/20"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#FF4D4D]/20 blur-3xl" />
          </div>

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
              <Sparkles size={12} />
              One login
            </span>
            <h3 className="mt-5 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
              Six modules.
              <br />
              One seamless experience.
            </h3>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/70">
              No juggling tabs, no separate logins, no lost announcements. Everything you need is
              right where you left it.
            </p>
          </div>

          <div className="relative mt-8">
            <ul className="mb-6 flex flex-wrap gap-2">
              {['Feed', 'Schedule', 'Events', 'Notes', 'Market', 'Lost & Found'].map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12.5px] font-medium text-white/85"
                >
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to="/signup"
              className="group inline-flex items-center gap-2 rounded-full bg-[#FF4D4D] px-5 py-3 text-[15px] font-semibold text-white shadow-lg shadow-red-500/25 transition-colors hover:bg-[#E63E3E]"
            >
              Create your account
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
);

export default FeaturesSection;
