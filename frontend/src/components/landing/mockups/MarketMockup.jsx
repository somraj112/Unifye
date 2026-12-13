import React from 'react';
import { Plus } from 'lucide-react';
import PreviewCover from './PreviewCover';

const FILTERS = ['All', 'Books', 'Electronics', 'Stationery', 'Others'];

const listings = [
  { photo: 'watch', title: 'CASIO Watch', price: '₹2000', description: 'Digital watch with an adjustable steel strap.' },
  { photo: 'headphones', title: 'Headphones', price: '₹1500', description: 'Over-ear headphones with padded ear cups.' },
];

const MarketMockup = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="flex items-center justify-between px-4 pt-4">
      <p className="text-[13px] font-bold text-(--forest)">Market</p>
      <span className="flex items-center gap-1 rounded-lg bg-(--clay) px-2.5 py-1.5 text-[9px] font-semibold text-white">
        <Plus size={10} /> Sell
      </span>
    </div>

    <div className="mt-3 flex flex-wrap gap-1.5 px-4">
      {FILTERS.map((filter) => (
        <span
          key={filter}
          className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${
            filter === 'All'
              ? 'bg-(--forest) text-white'
              : 'border border-gray-200 bg-white text-(--copy)'
          }`}
        >
          {filter}
        </span>
      ))}
    </div>

    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,125px),1fr))] gap-3 p-4">
      {listings.map(item => (
        <div key={item.photo} className="flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="relative">
            <PreviewCover photo={item.photo} />
            <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-(--forest)">
              Electronics
            </span>
          </div>
          <div className="flex flex-1 flex-col p-3">
            <div className="flex flex-wrap items-start justify-between gap-1">
              <p className="text-[11px] font-bold text-(--forest)">{item.title}</p>
              <span className="text-[11px] font-bold text-(--clay)">{item.price}</span>
            </div>
            <p className="mt-1.5 flex-1 text-[9px] leading-snug text-(--copy)">
              {item.description}
            </p>
            <div className="mt-2.5 flex items-center gap-1.5 border-t border-gray-50 pt-2.5">
              <span className="flex-1 rounded-lg border border-gray-200 py-1.5 text-center text-[9px] font-semibold text-(--forest)">
                Contact
              </span>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-(--peach) text-(--clay)">
                <TrashIcon />
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const TrashIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default MarketMockup;
