import React, { useId } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';

const AuthSelect = ({
  label,
  icon: Icon,
  error,
  hint,
  id: idProp,
  className = '',
  children,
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

        <select
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`block w-full appearance-none rounded-xl border bg-white py-3 text-[15px] text-gray-900 shadow-sm transition focus:outline-none focus:ring-4 disabled:bg-gray-50 disabled:text-gray-500 ${
            Icon ? 'pl-11' : 'pl-4'
          } pr-11 ${
            error
              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
              : 'border-gray-200 focus:border-(--pine) focus:ring-(--pine)/15'
          }`}
          {...props}
        >
          {children}
        </select>

        <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
          <ChevronDown className="h-[18px] w-[18px] text-gray-400" />
        </div>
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

export default AuthSelect;
