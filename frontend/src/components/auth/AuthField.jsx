import React, { useId } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';

const AuthField = ({
  label,
  icon: Icon,
  error,
  hint,
  id: idProp,
  showPasswordToggle = false,
  showPassword = false,
  onTogglePassword,
  className = '',
  ...props
}) => {
  const generatedId = useId();
  const id = idProp || generatedId;
  const messageId = `${id}-message`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-gray-700">
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400"
          />
        )}

        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`block w-full rounded-xl border bg-white py-3 text-[15px] text-gray-900 shadow-sm transition placeholder:text-gray-400 focus:outline-none focus:ring-4 disabled:bg-gray-50 disabled:text-gray-500 ${
            Icon ? 'pl-11' : 'pl-4'
          } ${showPasswordToggle ? 'pr-12' : 'pr-4'} ${
            error
              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
              : 'border-gray-200 focus:border-(--pine) focus:ring-(--pine)/15'
          }`}
          {...props}
        />

        {showPasswordToggle && (
          <button
            type="button"
            onClick={onTogglePassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-(--pine)"
          >
            {showPassword ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p
          id={messageId}
          className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-red-600"
        >
          <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1.5 text-[13px] text-gray-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export default AuthField;
