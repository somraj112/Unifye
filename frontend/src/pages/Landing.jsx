import React, { useEffect } from 'react';
import LandingNav from '../components/landing/LandingNav';
import HeroSection from '../components/landing/HeroSection';
import ShowcaseSection from '../components/landing/ShowcaseSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import CommunitySection from '../components/landing/CommunitySection';
import FinalCtaSection from '../components/landing/FinalCtaSection';
import LandingFooter from '../components/landing/LandingFooter';

const Landing = () => {
  // Smooth anchor scrolling while the landing page is mounted.
  useEffect(() => {
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduceMotion) html.style.scrollBehavior = 'smooth';

    return () => {
      html.style.scrollBehavior = previous;
    };
  }, []);

  // Always start the marketing page at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="landing-root min-h-screen">
      <LandingNav />

      <main>
        <HeroSection />
        <ShowcaseSection />
        <HowItWorksSection />
        <CommunitySection />
        <FinalCtaSection />
      </main>

      <LandingFooter />
    </div>
  );
};

export default Landing;
