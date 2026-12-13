import { useEffect, useId, useRef } from 'react';

export default function PaperFlight({ grid }) {
  const drawing = useRef(null);
  const route = useRef(null);
  const reveal = useRef(null);
  const plane = useRef(null);
  const id = useId();

  useEffect(() => {
    const board = grid.current;
    const path = route.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let length = 0;
    let frame = 0;

    function paint() {
      frame = 0;
      const { top, height } = drawing.current.getBoundingClientRect();
      const focus = window.innerHeight * 0.55;
      const progress = Math.min(1, Math.max(0, (focus - top) / height));
      const distance = length * (motion.matches ? 1 : progress);
      const point = path.getPointAtLength(distance);
      const before = path.getPointAtLength(Math.max(0, distance - 2));
      const after = path.getPointAtLength(Math.min(length, distance + 2));
      const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
      reveal.current.setAttribute('stroke-dasharray', `${distance} ${length + 1}`);
      plane.current.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
    }

    function schedulePaint() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function layout() {
      // Use layout offsets so the cards' entrance transforms don't move the flight path.
      const cards = Array.from(board.children);
      const rows = [...new Set(cards.map(card => card.offsetTop))];
      const gutter = cards[0].offsetLeft;
      const inset = gutter / 2;
      const right = board.clientWidth - inset;
      const gap = rows[0] - board.offsetTop;
      const bend = gap / 2;
      const start = rows[0] - bend;
      let line = `M ${gutter + 6} ${start}`;

      // Cross the gap before each row and round the outside of alternating cards.
      rows.forEach((top, index) => {
        const bottom = (rows[index + 1] ?? board.offsetTop + board.offsetHeight) - bend;
        const side = index % 2 ? inset : right;
        const turn = index % 2 ? side + bend : side - bend;
        line += ` H ${turn} Q ${side} ${top - bend} ${side} ${top}`;
        line += ` V ${bottom - bend} Q ${side} ${bottom} ${turn} ${bottom}`;
      });
      line += ` H ${rows.length % 2 ? gutter + 6 : board.clientWidth - gutter - 6}`;
      path.setAttribute('d', line);
      length = path.getTotalLength();
      plane.current.firstElementChild.style.scale = gutter < 50 ? '0.64' : '1';
      schedulePaint();
    }

    const observer = new ResizeObserver(layout);
    observer.observe(board);
    for (const card of board.children) observer.observe(card);
    layout();
    window.addEventListener('scroll', schedulePaint, { passive: true });
    window.addEventListener('resize', schedulePaint);
    motion.addEventListener('change', schedulePaint);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedulePaint);
      window.removeEventListener('resize', schedulePaint);
      motion.removeEventListener('change', schedulePaint);
    };
  }, [grid]);

  return (
    <svg ref={drawing} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
      <defs>
        <path id={id} ref={route} fill="none" />
        <mask id={id + '-trail'}>
          <use ref={reveal} href={'#' + id} stroke="white" strokeWidth="5" />
        </mask>
      </defs>
      <use href={'#' + id} mask={`url(#${id}-trail)`} stroke="var(--trail)" strokeWidth="1.8"
        strokeDasharray="6 8" strokeLinecap="round" />
      <g ref={plane}>
        <g stroke="var(--pine)" strokeWidth="1.4" strokeLinejoin="round" className="drop-shadow-md">
          <path fill="white" d="M -25 -19 L 30 0 L -25 19 L -14 0 Z" />
          <path fill="#d8d4ce" d="M -14 0 L 30 0 L -10 6 L -16 13 Z" />
          <path fill="#f5f3ef" d="M -25 19 L 30 0 L -10 6 Z" />
        </g>
      </g>
    </svg>
  );
}
