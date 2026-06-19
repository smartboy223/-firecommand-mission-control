import React from 'react';
import { SmoothedNumber } from './SmoothedNumber';

interface SummaryCardsProps {
  data: {
    total: number;
    normal: number;
    warning: number;
    critical: number;
    avgTemp: number;
    avgCo: number;
  };
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ data }) => {
  const alertCount = data.critical + data.warning;
  const cards = [
    { label: 'Active Deployments', value: data.total, decimals: 0 as const, suffix: '', color: 'text-stone-900 dark:text-white' },
    { label: 'Active Alerts', value: alertCount, decimals: 0 as const, suffix: '', color: data.critical > 0 ? 'text-rose-600 dark:text-rose-500' : 'text-stone-600 dark:text-slate-400' },
    { label: 'Avg Task Temp', value: data.avgTemp, decimals: 1 as const, suffix: '°C', color: 'text-orange-700 dark:text-orange-400' },
    { label: 'Avg CO Atmosphere', value: data.avgCo, decimals: 0 as const, suffix: ' PPM', color: 'text-cyan-800 dark:text-cyan-400' },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 shrink-0">
      {cards.map((card, i) => (
        <div key={i} className="flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-stone-300/45 bg-stone-50/90 px-3 py-2 dark:border-slate-800/50 dark:bg-slate-900/40">
          <p className="mb-1 text-[7px] font-black uppercase tracking-[0.2em] text-stone-600 dark:text-slate-600">{card.label}</p>
          <p className={`text-xl font-black leading-none tabular-nums flex items-baseline gap-0.5 ${card.color}`}>
            <SmoothedNumber value={card.value} decimals={card.decimals} className={card.color} />
            {card.suffix ? <span className={card.color}>{card.suffix}</span> : null}
          </p>
        </div>
      ))}
    </div>
  );
};
