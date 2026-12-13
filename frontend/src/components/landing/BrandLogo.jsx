import React from 'react';
import { Link } from 'react-router-dom';

/**
 * The Unifye mark — a coral "U" tile plus the wordmark.
 * Mirrors the logo used inside the authenticated application.
 */
const BrandLogo = ({
  to = '/',
  inverted = false,
  markClass = 'h-9 w-9 rounded-xl text-base',
  wordClass = 'text-xl',
  className = '',
  onClick,
}) => {
  const content = (
    <>
      <span
        className={`flex shrink-0 items-center justify-center font-bold text-white ${markClass} ${
          inverted
            ? 'bg-white text-(--clay) shadow-black/10'
            : 'bg-(--forest) shadow-sm'
        }`}
      >
        U
      </span>
      <span
        className={`font-bold tracking-tight ${wordClass} ${
          inverted ? 'text-white' : 'text-(--forest)'
        }`}
      >
        Unifye
      </span>
    </>
  );

  if (!to) {
    return <span className={`inline-flex items-center gap-2.5 ${className}`}>{content}</span>;
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 transition-opacity hover:opacity-80 ${className}`}
    >
      {content}
    </Link>
  );
};

export default BrandLogo;
