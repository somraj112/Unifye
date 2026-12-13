import React from 'react';
import { Compass, LayoutGrid, UserPlus } from 'lucide-react';
import Reveal from './Reveal';

const STEPS = [
  {
    icon: UserPlus,
    title: 'Join your campus',
    text: 'Create your account with your student details and step into your campus community.',
  },
  {
    icon: Compass,
    title: 'Build your campus presence',
    text: 'Explore what is happening around you, discover people and content, and join the conversation.',
  },
  {
    icon: LayoutGrid,
    title: 'Experience everything in one place',
    text: 'Manage schedules, find events, share notes, trade on the marketplace and more.',
  },
];

const HowItWorksSection = () => (
  <section id="how-it-works" className="relative scroll-mt-20 py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-5 sm:px-6">
      <Reveal className="mx-auto max-w-3xl text-center">
        <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-(--clay)">
          Getting started
        </span>
        <h2 className="mt-4 text-[2.1rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-(--forest) sm:text-5xl">
          Get Started in
          <span className="text-(--clay) block">Three Simple Steps.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-(--copy)">
          No complicated setup, no separate subscriptions per feature. Bring your student details
          and you are in.
        </p>
      </Reveal>

      <div className="relative mt-14">
        {/* Connecting line */}
        <div
          aria-hidden="true"
          className="absolute left-[16.66%] right-[16.66%] top-[52px] hidden border-t-2 border-dashed border-(--line) lg:block"
        />

        <ol className="grid gap-8 lg:grid-cols-3 lg:gap-6">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="relative flex flex-col items-center text-center"
            >
              <Reveal delay={index * 110} className="flex flex-col items-center text-center">
                <div className="relative">
                  <span className="grid h-[104px] w-[104px] place-items-center rounded-3xl border border-(--line) bg-(--sage) text-(--clay) shadow-lg shadow-(--forest)/5">
                    <Icon size={32} strokeWidth={1.9} />
                  </span>
                  <span className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-(--forest) text-[13px] font-bold text-white shadow-lg">
                    {index + 1}
                  </span>
                </div>

                <h3 className="mt-6 text-xl font-bold tracking-tight text-(--forest)">{title}</h3>
                <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-(--copy)">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </section>
);

export default HowItWorksSection;
