import React from 'react';
import { Heart, Image as ImageIcon, MessageCircle, Share2, Video } from 'lucide-react';

/** Feed content: composer + a sample post, mirroring the real Feed screen. */
const FeedMockup = ({ className = '', maxWidth = 'max-w-[430px]' }) => (
  <div className={`mx-auto w-full ${maxWidth} space-y-3 p-4 ${className}`} aria-hidden="true">
    {/* Composer */}
    <div className="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm">
      <div className="flex gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gray-100 text-[10px] font-bold text-(--muted)">
          ME
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-(--muted)">What's happening on campus?</p>
          <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-2.5">
            <div className="flex gap-1.5">
              <span className="grid h-6 w-6 place-items-center rounded-full text-(--muted)">
                <ImageIcon size={13} />
              </span>
              <span className="grid h-6 w-6 place-items-center rounded-full text-(--muted)">
                <Video size={13} />
              </span>
            </div>
            <span className="rounded-full bg-(--clay) px-4 py-1 text-[10px] font-semibold text-white shadow-sm shadow-(--peach)">
              Post
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* Post */}
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-(--peach) text-[11px] font-bold text-(--clay)">
            A
          </span>
          <div>
            <p className="text-[11px] font-bold text-(--forest)">Aarav Sharma</p>
            <p className="text-[9px] text-(--muted)">11/12/2026</p>
          </div>
        </div>
        <span className="text-[13px] leading-none text-gray-300">···</span>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-(--forest)">
        Library seats are filling up fast for the mid-term revision week. Anyone heading to the
        reading room this evening?
        <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 align-middle text-[8px] font-medium text-(--copy)">
          pinned
        </span>
      </p>

      <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-2.5">
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5 text-[10px] font-medium text-(--clay)">
            <Heart size={13} fill="currentColor" />
            24
          </span>
          <span className="flex items-center gap-1.5 text-[10px] font-medium text-(--copy)">
            <MessageCircle size={13} />
            8
          </span>
        </div>
        <span className="text-gray-300">
          <Share2 size={13} />
        </span>
      </div>
    </div>
  </div>
);

export default FeedMockup;
