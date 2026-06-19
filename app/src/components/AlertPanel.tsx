import React from 'react';
import { AlertTriangle, Clock, ShieldAlert, Trash2 } from 'lucide-react';

interface AlertPanelProps {
  alerts: any[];
  onClear: () => void;
}

export const AlertPanel: React.FC<AlertPanelProps> = ({ alerts, onClear }) => {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-stone-300/45 bg-stone-50 shadow-md shadow-stone-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-2xl">
      <div className="flex items-center justify-between border-b border-stone-300/45 bg-stone-200/35 p-4 dark:border-slate-800 dark:bg-slate-950/40">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-tighter text-rose-600 dark:text-rose-500">
          <ShieldAlert size={18} /> Emergency Alert Feed
        </h3>
        <button 
          onClick={onClear}
          className="rounded-lg p-1 text-stone-500 transition-colors hover:bg-stone-200/80 hover:text-stone-800 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-400"
          title="Clear alert feed (does not affect personnel status)"
        >
          <Trash2 size={16} />
        </button>
      </div>
      
      <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {alerts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-stone-600 opacity-60 dark:text-slate-600">
            <ShieldAlert size={40} className="mb-2" />
            <p className="text-xs font-bold uppercase tracking-widest">No active alerts</p>
          </div>
        )}
        
        {alerts.map((evt) => (
          <div
            key={`${evt.device_id}-${evt.timestamp}-${evt.alerts?.[0]?.type ?? ''}`}
            className={`rounded-lg border-l-4 bg-stone-100/90 p-3 dark:bg-slate-950/40 ${evt.status === 'critical' ? 'border-rose-600' : 'border-amber-600'}`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-black uppercase text-stone-900 dark:text-white">{evt.name}</span>
              <div className="flex items-center gap-1 font-mono text-[10px] text-stone-600 dark:text-slate-500">
                <Clock size={10} />
                {new Date(evt.timestamp).toLocaleTimeString([], { hour12: false })}
              </div>
            </div>
            
            <div className="space-y-1.5">
              {evt.alerts.map((a: any, j: number) => (
                <div key={j} className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${a.level === 'critical' ? 'bg-rose-500 text-white' : 'bg-amber-500 text-black'}`}>
                      {a.type}
                    </span>
                    <p className="text-[11px] font-medium text-stone-800 dark:text-slate-300">{a.message}</p>
                  </div>
                  <div className="pl-0.5 font-mono text-[9px] text-stone-600">
                    READING: <span className="font-bold text-stone-800 dark:text-slate-400">{a.value}</span> / LIMIT: <span className="text-stone-600 dark:text-slate-600">{a.threshold}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-2 text-right font-mono text-[8px] uppercase tracking-widest text-stone-600 dark:text-slate-600">
              ID: {evt.device_id}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
