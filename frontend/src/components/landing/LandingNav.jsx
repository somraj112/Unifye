import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from '../BrandLogo';

const LINKS = [
  { label: 'Home', href: '#home', id: 'home' },
  { label: 'Features', href: '#features', id: 'features' },
  { label: 'How It Works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'About', href: '#about', id: 'about' },
];

const LandingNav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Highlight the section currently in view.
  useEffect(() => {
    const sections = LINKS.map((link) => document.getElementById(link.id)).filter(Boolean);
    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Lock body scroll while the mobile sheet is open.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => setOpen(false);
    desktop.addEventListener('change', close);
    document.body.style.overflow = 'hidden';
    return () => {
      desktop.removeEventListener('change', close);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleNavClick = () => setOpen(false);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-(--line) bg-(--ivory)/95 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-6 lg:h-[72px]"
      >
        <BrandLogo className="w-24 min-[360px]:w-30 sm:w-36" onClick={handleNavClick} />

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={`relative rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${
                    isActive ? 'text-(--forest)' : 'text-(--copy) hover:text-(--forest)'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute inset-x-4 -bottom-0.5 h-px bg-(--clay)" />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/login"
            className="hidden rounded-full px-4 py-2 text-[15px] font-medium text-(--copy) transition-colors hover:text-(--forest) sm:inline-flex"
          >
            Log In
          </Link>
          <Link
            to="/signup"
            className="inline-flex items-center rounded-full bg-(--forest) px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-(--pine) hover:shadow-md focus:outline-none focus:ring-2 focus:ring-(--clay) focus:ring-offset-2 sm:px-5"
          >
            Get Started
          </Link>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--line) bg-white text-(--forest) transition-colors hover:bg-(--sage) lg:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile sheet */}
      <div
        inert={!open}
        className={`overflow-y-auto border-t border-(--line) bg-(--ivory) backdrop-blur-xl transition-all duration-300 lg:hidden ${
          open ? 'max-h-[calc(100dvh-4rem)] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <ul className="mx-auto max-w-7xl px-5 py-4 sm:px-6">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={handleNavClick}
                className="block rounded-xl px-3 py-3 text-[17px] font-medium text-(--forest) transition-colors hover:bg-(--sage) hover:text-(--forest)"
              >
                {link.label}
              </a>
            </li>
          ))}
          <li className="mt-2 border-t border-(--line) pt-3 sm:hidden">
            <Link
              to="/login"
              onClick={handleNavClick}
              className="block rounded-xl px-3 py-3 text-[17px] font-medium text-(--copy) transition-colors hover:bg-(--sage)"
            >
              Log In
            </Link>
          </li>
        </ul>
      </div>
    </header>
  );
};

export default LandingNav;
