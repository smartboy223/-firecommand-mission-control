import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface IncidentOverlayProps {
  active: boolean;
  firefighterName: string;
  type: string;
}

export const IncidentOverlay: React.FC<IncidentOverlayProps> = ({
  active,
  firefighterName,
  type,
}) => {
  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[100]"
      role="alert"
      aria-live="assertive"
    >
      <div
        className="absolute inset-0 border-[60px] border-rose-600/15 opacity-[0.18] shadow-[inset_0_0_120px_rgba(225,29,72,0.28)] blur-3xl"
        aria-hidden
      />

      <div className="pointer-events-auto absolute top-4 left-1/2 flex min-w-[min(400px,calc(100vw-2rem))] -translate-x-1/2 items-center justify-center overflow-hidden rounded-full border border-rose-500 bg-rose-700/90 px-8 py-2 text-white shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <div
          className="pointer-events-none absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5"
          aria-hidden
        />

        <div className="relative z-10 flex items-center gap-4">
          <AlertTriangle size={18} className="shrink-0 text-rose-300" aria-hidden />

          <div className="flex min-w-0 flex-col items-center">
            <h2 className="mb-1 text-[10px] font-black uppercase leading-none tracking-[0.3em] text-rose-300/80">
              Emergency In Progress
            </h2>
            <h2 className="text-sm font-black uppercase leading-none tracking-[0.1em]">
              {firefighterName} : <span className="text-white">{type.replace('_', ' ')}</span>
            </h2>
          </div>

          <AlertTriangle size={18} className="shrink-0 text-rose-300" aria-hidden />
        </div>
      </div>
    </div>
  );
};
