import React from 'react';
import { Download, Eye, FileText, Plus, Search } from 'lucide-react';

/** Notes Hub screen: search, upload and a study-material card. */
const NotesMockup = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="flex items-center justify-between gap-3 px-4 pt-4">
      <div>
        <p className="text-[13px] font-bold text-(--forest)">Notes Hub</p>
        <p className="text-[9px] text-(--copy)">Access and share study materials</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="flex h-7 items-center gap-1.5 rounded-lg border border-gray-200 px-2 text-[9px] text-(--muted)">
          <Search size={10} /> Search notes...
        </span>
        <span className="flex items-center gap-1 rounded-lg bg-(--clay) px-2.5 py-1.5 text-[9px] font-semibold text-white">
          <Plus size={10} /> Upload
        </span>
      </div>
    </div>

    <div className="p-4">
      <div className="max-w-[220px] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="h-1.5 w-full bg-(--clay)" />
        <div className="p-3.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-(--peach) text-(--clay)">
            <FileText size={15} />
          </span>
          <p className="mt-2.5 text-[11px] font-bold leading-snug text-(--forest)">
            Digital Electronics Notes
          </p>
          <p className="mt-1 text-[8px] font-medium uppercase tracking-wider text-(--copy)">
            Digital Electronics
          </p>
          <p className="text-[8px] text-(--muted)">5th Semester</p>
          <p className="mt-2 text-[8px] text-(--muted)">
            By <span className="font-medium text-(--copy)">Ananya Rao</span>
          </p>
          <div className="mt-2 flex gap-1">
            <span className="rounded bg-gray-50 px-1.5 py-0.5 text-[7px] uppercase text-(--copy)">#DE</span>
            <span className="rounded bg-gray-50 px-1.5 py-0.5 text-[7px] uppercase text-(--copy)">#SEM5</span>
          </div>
          <div className="mt-3 flex gap-1.5 border-t border-gray-100 pt-2.5">
            <span className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-(--forest) py-1.5 text-[9px] font-medium text-white">
              <Eye size={10} /> View
            </span>
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-gray-200 text-(--copy)">
              <Download size={10} />
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default NotesMockup;
