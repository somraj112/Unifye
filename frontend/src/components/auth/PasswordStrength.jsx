import React from 'react';

const LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

const SEGMENT_COLORS = [
  'bg-gray-200',
  'bg-red-400',
  'bg-amber-400',
  'bg-yellow-500',
  'bg-(--pine)',
];

const TEXT_COLORS = [
  'text-gray-400',
  'text-red-700',
  'text-amber-800',
  'text-yellow-800',
  'text-(--pine)',
];

const scorePassword = (password = '') => {
  if (!password) return 0;

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  return Math.min(score, 4);
};

const PasswordStrength = ({ password }) => {
  const score = scorePassword(password);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              index < score ? SEGMENT_COLORS[score] : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-xs font-semibold ${TEXT_COLORS[score]}`}>
        Password strength: {LABELS[score]}
      </p>
    </div>
  );
};

export default PasswordStrength;
