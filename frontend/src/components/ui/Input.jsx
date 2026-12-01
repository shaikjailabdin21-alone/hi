import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Input({
  label,
  error,
  hint,
  icon: Icon,
  type = 'text',
  id,
  className = '',
  required = false,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const generatedId = useId();
  const inputId = id || props.name || `input-${generatedId}`;
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {label}
          {required && <span className="text-[#20D9F2] ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl bg-[#0D1426] border ${
            error
              ? 'border-rose-500/80 focus:ring-rose-500/40'
              : 'border-slate-700/80 focus:border-[#20D9F2] focus:ring-[#20D9F2]/30'
          } text-slate-100 placeholder-slate-500 text-sm py-2.5 ${
            Icon ? 'pl-10' : 'px-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} focus:outline-none focus:ring-2 transition-colors ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  id,
  rows = 4,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || props.name || `textarea-${generatedId}`;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {label}
          {required && <span className="text-[#20D9F2] ml-1">*</span>}
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl bg-[#0D1426] border ${
          error
            ? 'border-rose-500/80 focus:ring-rose-500/40'
            : 'border-slate-700/80 focus:border-[#20D9F2] focus:ring-[#20D9F2]/30'
        } text-slate-100 placeholder-slate-500 text-sm p-3.5 focus:outline-none focus:ring-2 transition-colors ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
