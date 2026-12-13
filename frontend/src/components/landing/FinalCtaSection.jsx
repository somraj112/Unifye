import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import Reveal from './Reveal';

const FinalCtaSection = () => (
  <section className="px-5 py-20 sm:px-6 sm:py-28">
    <div className="mx-auto max-w-7xl">
      <Reveal className="relative overflow-hidden rounded-[32px] bg-(--forest) px-6 py-16 text-center shadow-lg shadow-(--forest)/10 sm:px-12 sm:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '26px 26px',
            }}
          />
        </div>

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur">
            <Sparkles size={12} />
            Free for students
          </span>

          <h2 className="mt-6 text-[2.1rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-white sm:text-[3.25rem]">
            Make Your Campus Life
            <span className="block">a Little More Unifye.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-[16.5px] leading-relaxed text-white/85 sm:text-lg">
            Join your campus community and bring everything that matters to your college life
            into one place.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/signup"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-(--ivory) px-7 py-3.5 text-[16px] font-semibold text-(--forest) shadow-sm transition-all duration-200 hover:bg-(--peach) focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent sm:w-auto"
            >
              Create Your Free Account
              <ArrowRight
                size={17}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <p className="mt-5 text-[15px] text-white/80">
            Already a member?{' '}
            <Link
              to="/login"
              className="font-semibold text-white underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white"
            >
              Log in
            </Link>
          </p>
        </div>
      </Reveal>
    </div>
  </section>
);

export default FinalCtaSection;
