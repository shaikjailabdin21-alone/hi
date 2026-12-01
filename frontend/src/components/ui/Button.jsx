import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'btn-primary-gradient text-white font-semibold',
  secondary:
    'bg-[#151D32] hover:bg-[#1E2946] text-slate-100 border border-slate-700/80 font-medium',
  outline:
    'bg-transparent hover:bg-white/5 text-slate-200 border border-slate-600/80 font-medium',
  cyan:
    'bg-[#20D9F2]/15 hover:bg-[#20D9F2]/25 text-[#20D9F2] border border-[#20D9F2]/40 font-semibold',
  ghost: 'bg-transparent hover:bg-white/10 text-slate-300 hover:text-white font-medium',
  danger:
    'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 font-semibold',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2.5',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#20D9F2]/60 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
