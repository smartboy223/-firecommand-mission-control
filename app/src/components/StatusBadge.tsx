import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const variants: Record<string, { shell: string; dot: string; label: string }> = {
    normal: {
      shell:
        'border-emerald-500/25 bg-emerald-500/8 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-200',
      dot: 'bg-emerald-500 dark:bg-emerald-400',
      label: 'OK',
    },
    warning: {
      shell:
        'border-amber-500/50 bg-gradient-to-b from-amber-500/16 to-amber-600/10 text-amber-950 shadow-sm shadow-amber-900/8 ring-1 ring-white/35 dark:border-amber-400/45 dark:from-amber-500/20 dark:to-amber-600/12 dark:text-amber-100 dark:shadow-amber-950/25 dark:ring-white/5',
      dot: 'bg-amber-500 ring-2 ring-amber-400/40 dark:bg-amber-400 dark:ring-amber-500/35',
      label: 'warning',
    },
    critical: {
      shell:
        'border-rose-500/55 bg-gradient-to-b from-rose-500/22 to-rose-600/12 text-rose-950 shadow-sm shadow-rose-900/10 ring-1 ring-white/30 dark:border-rose-400/50 dark:from-rose-500/24 dark:to-rose-600/14 dark:text-rose-50 dark:shadow-rose-950/35 dark:ring-white/5',
      dot: 'bg-rose-500 ring-2 ring-rose-400/45 dark:bg-rose-400 dark:ring-rose-500/40',
      label: 'critical',
    },
  };

  const v =
    variants[status] || {
      shell:
        'border-stone-400/50 bg-gradient-to-b from-stone-200/90 to-stone-300/50 text-stone-800 ring-1 ring-white/50 dark:border-slate-600 dark:from-slate-700/90 dark:to-slate-800/70 dark:text-slate-200 dark:ring-white/5',
      dot: 'bg-stone-500 ring-2 ring-stone-400/40 dark:bg-slate-400 dark:ring-slate-500/30',
      label: status,
    };

  const compact = status === 'normal';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border font-black uppercase leading-none whitespace-nowrap ${
        compact
          ? 'gap-1 px-1.5 py-0.5 text-[7px] tracking-widest'
          : 'gap-2 px-3 py-1 pl-2.5 text-[9px] tracking-[0.14em]'
      } ${v.shell}`}
    >
      <span
        className={`${compact ? 'h-1.5 w-1.5' : 'h-2 w-2'} shrink-0 rounded-full ${v.dot}`}
        aria-hidden
      />
      <span className={compact ? '' : 'pr-0.5'}>{v.label}</span>
    </span>
  );
};
