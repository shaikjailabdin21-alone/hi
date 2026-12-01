import React from 'react';
import { FileText, Sparkles } from 'lucide-react';

export function BrandLogo({ size = 'md', showTagline = false }) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} theme-on-accent relative flex items-center justify-center bg-gradient-to-br from-[#7548F5] via-[#5B32D6] to-[#20D9F2] shadow-glow`}
      >
        <FileText className="h-5 w-5 text-white" />
        <Sparkles className="h-2.5 w-2.5 text-[#20D9F2] absolute -top-0.5 -right-0.5 bg-[#080D1B] rounded-full p-0.5" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`${textSize} font-bold tracking-tight text-white`}>
          Fullness <span className="text-[#20D9F2]">Labs</span>
        </span>
        {showTagline && (
          <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
            AI Resume Builder
          </span>
        )}
      </div>
    </div>
  );
}
