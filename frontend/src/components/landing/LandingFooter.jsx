import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

const FEATURE_LINKS = [
  { label: 'Campus Feed', href: '#features' },
  { label: 'Smart Schedule', href: '#features' },
  { label: 'Campus Events', href: '#features' },
  { label: 'Notes Library', href: '#features' },
  { label: 'Student Marketplace', href: '#features' },
  { label: 'Lost & Found', href: '#features' },
];

const COMPANY_LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About Unifye', href: '#about' },
  { label: 'Product Tour', href: '#showcase' },
];

const LandingFooter = () => (
  <footer className="border-t border-(--line) bg-(--sage)">
    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-16">
      <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-8">
        {/* Brand */}
        <div>
          <BrandLogo to="/" />
          <p className="mt-5 max-w-xs text-[14.5px] leading-relaxed text-(--copy)">
            One unified campus ecosystem — bringing your feed, schedule, events, notes, marketplace
            and lost & found board into a single place.
          </p>
        </div>

        {/* Features */}
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--forest)">Features</h3>
          <ul className="mt-5 space-y-3">
            {FEATURE_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="text-[14.5px] text-(--copy) transition-colors hover:text-(--clay)"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Company */}
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--forest)">
            Explore
          </h3>
          <ul className="mt-5 space-y-3">
            {COMPANY_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="text-[14.5px] text-(--copy) transition-colors hover:text-(--clay)"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Account */}
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--forest)">
            Account
          </h3>
          <ul className="mt-5 space-y-3">
            <li>
              <Link
                to="/login"
                className="text-[14.5px] text-(--copy) transition-colors hover:text-(--clay)"
              >
                Log In
              </Link>
            </li>
            <li>
              <Link
                to="/signup"
                className="text-[14.5px] text-(--copy) transition-colors hover:text-(--clay)"
              >
                Create Account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-(--line) pt-7 sm:flex-row">
        <p className="text-[13.5px] text-(--muted)">
          © {new Date().getFullYear()} Unifye. All rights reserved.
        </p>

        {/* Legal pages are not published yet, so they are listed as plain text
            rather than linking to pages that do not exist. */}
        <p className="flex items-center gap-3 text-[13.5px] text-(--muted)">
          <span title="Coming soon">Terms of Service</span>
          <span className="h-1 w-1 rounded-full bg-(--line)" />
          <span title="Coming soon">Privacy Policy</span>
        </p>
      </div>
    </div>
  </footer>
);

export default LandingFooter;
