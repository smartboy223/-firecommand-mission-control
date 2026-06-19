import React from 'react';
import { ShieldCheck, Clock, Wifi, WifiOff } from 'lucide-react';

interface HeaderProps {
  connected: boolean;
}

export const Header: React.FC<HeaderProps> = ({ connected }) => {
  const [time, setTime] = React.useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="mb-4 flex flex-col items-center justify-between gap-4 border-b border-stone-300/40 pb-4 md:flex-row dark:border-slate-800">
      <div className="flex items-center gap-4">
        <div className="bg-emerald-500 p-2 rounded-lg shadow-sm">
          <ShieldCheck size={32} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black uppercase italic tracking-tight text-stone-900 dark:text-white">
            FireCommand <span className="text-emerald-700 dark:text-emerald-500">Mission Control</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-6 pr-14 md:pr-16">
        <div className="flex items-center gap-2 text-stone-700 dark:text-slate-400">
          <Clock size={16} />
          <span className="text-sm font-mono font-bold">
            {time.toLocaleTimeString([], { hour12: false })}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-stone-300/50 bg-stone-200/35 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
          {connected ? (
            <Wifi size={14} className="text-emerald-500" />
          ) : (
            <WifiOff size={14} className="text-rose-500" />
          )}
          <span className={`text-[10px] font-bold uppercase tracking-tighter ${connected ? 'text-emerald-500' : 'text-rose-500'}`}>
            {connected ? 'System Online' : 'System Offline'}
          </span>
        </div>
      </div>
    </header>
  );
};
