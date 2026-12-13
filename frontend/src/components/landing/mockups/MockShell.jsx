import React from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  Home,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'feed', label: 'Feed', icon: Home },
  { key: 'schedule', label: 'Schedule', icon: Calendar },
  { key: 'events', label: 'Events', icon: MapPin },
  { key: 'notes', label: 'Notes', icon: BookOpen },
  { key: 'market', label: 'Market', icon: ShoppingBag },
  { key: 'lost-found', label: 'Lost & Found', icon: Search },
];

/** Coral gradient tile used in place of photography inside mockups. */
export const MockArt = ({ icon: Icon, tone = 'coral', className = '' }) => {
  const tones = {
    coral: 'from-[#FF8A8A] via-[#FF4D4D] to-[#E11D48]',
    violet: 'from-[#A78BFA] via-[#8B5CF6] to-[#6D28D9]',
    amber: 'from-[#FCD34D] via-[#FB923C] to-[#EA580C]',
    teal: 'from-[#5EEAD4] via-[#14B8A6] to-[#0F766E]',
    slate: 'from-[#CBD5E1] via-[#94A3B8] to-[#64748B]',
  };

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${
        tones[tone] || tones.coral
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)',
          backgroundSize: '14px 14px',
        }}
      />
      {Icon && (
        <Icon className="relative h-1/3 w-1/3 max-h-10 max-w-10 text-white/80" strokeWidth={1.6} />
      )}
    </div>
  );
};

/** Left navigation rail, mirroring the real application sidebar.
 *  It is only shown on wide layouts so the scaled-down mockups stay legible. */
export const MockSidebar = ({ active = 'feed', className = '' }) => (
  <aside
    className={`hidden w-[170px] shrink-0 flex-col border-r border-gray-100 bg-white p-3 lg:flex ${className}`}
  >
    <div className="mb-4 flex items-center gap-1.5 px-1">
      <span className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-br from-[#FF8A8A] to-[#FF4D4D] text-[11px] font-bold text-white">
        U
      </span>
      <span className="text-[13px] font-bold tracking-tight text-gray-900">Unifye</span>
    </div>

    <nav className="flex flex-1 flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === active;
        return (
          <div
            key={item.key}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
              isActive
                ? 'bg-black text-white shadow-sm'
                : 'text-gray-500 transition-colors hover:bg-gray-50'
            }`}
          >
            <item.icon size={13} strokeWidth={2.4} />
            <span className="whitespace-nowrap">{item.label}</span>
          </div>
        );
      })}
    </nav>

    <div className="rounded-xl bg-gradient-to-br from-[#FF7A7A] to-[#FF4D4D] p-2.5 text-white">
      <div className="mb-1 flex items-center gap-1.5">
        <Sparkles size={11} />
        <span className="text-[10px] font-bold">Go Premium</span>
      </div>
      <p className="text-[9px] leading-tight text-white/80">Unlock analytics & more.</p>
    </div>
  </aside>
);

/** Top bar with search, notifications and profile, mirroring the real app. */
export const MockTopbar = ({ className = '' }) => (
  <header
    className={`flex h-11 shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 ${className}`}
  >
    <div className="flex h-7 w-full max-w-[240px] items-center gap-2 rounded-full bg-gray-50 px-3 text-[10px] text-gray-400 ring-1 ring-gray-100">
      <Search size={12} className="shrink-0" />
      <span className="truncate">Search Unifye...</span>
    </div>

    <div className="flex shrink-0 items-center gap-3">
      <span className="relative inline-flex text-gray-400">
        <Bell size={15} />
        <span className="absolute -right-0.5 -top-0.5 block h-1.5 w-1.5 rounded-full bg-[#FF4D4D]" />
      </span>
      <span className="grid h-6 w-6 place-items-center rounded-full bg-gray-100 text-gray-400">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" strokeLinecap="round" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </span>
    </div>
  </header>
);

/** Full application chrome: sidebar + topbar + content. */
export const MockApp = ({ active = 'feed', children, className = '' }) => (
  <div
    className={`flex overflow-hidden bg-[#FBFBFB] font-sans text-gray-900 ${className}`}
    aria-hidden="true"
  >
    <MockSidebar active={active} />
    <div className="flex min-w-0 flex-1 flex-col">
      <MockTopbar />
      <div className="min-w-0 flex-1 overflow-hidden">{children}</div>
    </div>
  </div>
);
