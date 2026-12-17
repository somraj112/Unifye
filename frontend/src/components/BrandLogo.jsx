import { Link } from 'react-router-dom';

const BrandLogo = ({ to = '/', inverted = false, className = 'w-36', onClick }) => {
  const logo = (
    <svg
      viewBox="-32 -32 1836 554"
      role="img"
      aria-label="Unifye"
      className={`h-auto shrink-0 ${className}`}
      fill={inverted ? 'var(--ivory)' : 'var(--forest)'}
    >
      <path d="M0 143 136 87v202c0 46 27 75 67 75s67-29 67-75v-54l136-83v137c0 116-85 201-203 201S0 405 0 289Z"/>
      <path fill={inverted ? '#FF916F' : '#CC4D2B'} d="M190 71 473 0l-67 130-136 83 22-79 139-108-157 87Z"/>
      <g transform="translate(542 114)">
        <path d="M0 11Q0 0 11 0h48q11 0 11 11v157c0 43 23 68 61 68s61-25 61-68V11q0-11 11-11h48q11 0 11 11v159c0 80-52 131-131 131S0 250 0 170Z"/>
        <path d="M292 84q0-11 11-11h43q11 0 11 11v16c14-20 37-32 65-32 52 0 82 35 82 91v126q0 11-11 11h-45q-11 0-11-11V169c0-27-13-42-37-42s-41 17-41 46v112q0 11-11 11h-45q-11 0-11-11Z"/>
        <circle cx="567" cy="17" r="37"/>
        <rect x="534" y="73" width="66" height="223" rx="11"/>
        <path d="M650 130h-24q-10 0-10-10V83q0-10 10-10h24v-8c0-57 32-88 90-88 16 0 31 2 45 7q9 3 6 13l-11 35q-3 10-13 7c-6-2-14-3-21-3-19 0-29 10-29 31v6h37q10 0 10 10v37q0 10-10 10h-37v155q0 11-11 11h-45q-11 0-11-11Z"/>
        <path d="M782 88q-6-15 9-15h51q9 0 13 10l48 132 45-132q3-10 13-10h49q15 0 9 15l-90 222c-19 47-47 71-98 71-14 0-28-2-40-6q-10-3-7-13l12-36q3-9 12-7c7 2 14 3 20 3 20 0 31-8 39-26l2-5Z"/>
        <path fillRule="evenodd" d="M1230 195q0 12-12 12h-147c6 26 26 41 56 41 21 0 37-6 53-19q7-6 15 0l22 20q8 8 1 16c-22 24-53 36-94 36-70 0-120-48-120-116 0-66 48-117 115-117 69 0 111 48 111 116Zm-159-32h94c-4-26-20-43-46-43-25 0-43 16-48 43Z"/>
      </g>
    </svg>
  );

  if (!to) return logo;

  return (
    <Link to={to} onClick={onClick} className="inline-flex transition-opacity hover:opacity-80">
      {logo}
    </Link>
  );
};

export default BrandLogo;
