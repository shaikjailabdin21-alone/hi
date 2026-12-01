import React from 'react';
import { FilePlus2 } from 'lucide-react';
import { Button } from './Button.jsx';

export function EmptyState({
  icon: Icon = FilePlus2,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="glass-panel rounded-2xl p-10 text-center flex flex-col items-center justify-center max-w-xl mx-auto">
      <div className="h-14 w-14 rounded-2xl bg-[#7548F5]/20 border border-[#7548F5]/40 flex items-center justify-center mb-4">
        <Icon className="h-7 w-7 text-[#20D9F2]" />
      </div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-sm text-slate-400 mt-2 max-w-md">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
