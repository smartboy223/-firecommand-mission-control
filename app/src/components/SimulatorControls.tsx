import React from 'react';
import {
  Zap,
  Thermometer,
  Wind,
  AlertCircle,
  Skull,
  Activity,
  Battery,
  User,
  Shuffle,
  ShieldCheck,
  Siren,
  MapPin,
} from 'lucide-react';
import {
  hasActiveScenarios,
  incidentModes,
  scenarioSummaryLabel,
} from '../scenarioUtils';

interface SimulatorControlsProps {
  firefighters: any[];
  activeQuickAction?: 'normal' | 'emergency' | 'random' | 'gas' | null;
  /** Replaces scenarios (quick actions, single-mode set). */
  onSetMode: (id: string, mode: string) => void;
  /** One API/socket path for entire roster (emergency, gas leak all units). */
  onSetAllMode?: (mode: string) => void | Promise<void>;
  /** Per-icon multi-select: toggle scenario on/off; `normal` clears all. */
  onToggleMode: (id: string, mode: string) => void;
  onResetAll: () => void;
  onRandomReading: () => void;
}

export const SimulatorControls: React.FC<SimulatorControlsProps> = ({
  firefighters,
  activeQuickAction,
  onSetMode,
  onSetAllMode,
  onToggleMode,
  onResetAll,
  onRandomReading,
}) => {
  const modes = [
    { value: 'normal', label: 'Healthy', short: 'OK', icon: ShieldActive, color: 'text-emerald-500' },
    { value: 'high_temperature', label: 'Heat Stress', short: 'HEAT', icon: Thermometer, color: 'text-orange-500' },
    { value: 'high_co', label: 'Toxic Gas', short: 'GAS', icon: Wind, color: 'text-cyan-500' },
    { value: 'fall_detected', label: 'Fall Alert', short: 'FALL', icon: AlertCircle, color: 'text-rose-500' },
    { value: 'no_movement', label: 'No Motion', short: 'STOP', icon: Activity, color: 'text-violet-500' },
    { value: 'low_battery', label: 'Battery', short: 'BAT', icon: Battery, color: 'text-amber-500' },
    { value: 'critical_combo', label: 'Critical', short: 'MAX', icon: Skull, color: 'text-rose-700' },
  ];

  function ShieldActive({ size, className }: { size?: number; className?: string }) {
    return <Zap size={size} className={className} />;
  }

  const quickBtnBase =
    'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-[10px] font-black uppercase tracking-wide disabled:pointer-events-none disabled:opacity-40';

  const quickSelected =
    'ring-2 ring-offset-2 ring-offset-stone-50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.65)] dark:ring-offset-slate-900 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]';

  const quickTone = {
    emerald:
      'border-emerald-600/50 bg-emerald-50 text-emerald-900 dark:border-emerald-600/40 dark:bg-emerald-950/70 dark:text-emerald-200',
    rose:
      'border-rose-500/50 bg-rose-50 text-rose-900 dark:border-rose-600/45 dark:bg-rose-950/70 dark:text-rose-100',
    violet:
      'border-violet-500/45 bg-violet-50 text-violet-900 dark:border-violet-600/40 dark:bg-violet-950/70 dark:text-violet-200',
    cyan:
      'border-cyan-600/40 bg-cyan-50/80 text-cyan-900 dark:border-cyan-700/40 dark:bg-slate-950 dark:text-cyan-200',
  } as const;

  type QuickTone = keyof typeof quickTone;

  const QuickBtn = ({
    id,
    label,
    icon: Icon,
    tone,
    onClick,
  }: {
    id: NonNullable<SimulatorControlsProps['activeQuickAction']>;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    tone: QuickTone;
    onClick: () => void;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={!firefighters.length}
      aria-pressed={activeQuickAction === id}
      className={`${quickBtnBase} ${quickTone[tone]} ${
        activeQuickAction === id
          ? `${quickSelected} ${
              tone === 'emerald'
                ? 'ring-emerald-500/70'
                : tone === 'rose'
                  ? 'ring-rose-500/70'
                  : tone === 'violet'
                    ? 'ring-violet-500/70'
                    : 'ring-cyan-500/70'
            }`
          : ''
      }`}
    >
      <Icon size={14} className="shrink-0 opacity-95" aria-hidden />
      <span className="leading-tight text-center">{label}</span>
    </button>
  );

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border-2 border-stone-300/45 bg-stone-50 p-3 shadow-md shadow-stone-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-2xl md:p-4">
      <div className="mb-3 shrink-0">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase italic tracking-tighter text-stone-900 dark:text-white">
          <Zap size={16} className="text-amber-400" /> MISSION COMMAND DECK
        </h3>
      </div>

      <div className="shrink-0 border-b border-stone-300/45 pb-3 dark:border-slate-800">
        <div className="grid grid-cols-2 gap-2">
          <QuickBtn
            id="normal"
            label="Normal"
            icon={ShieldCheck}
            tone="emerald"
            onClick={onResetAll}
          />
          <QuickBtn
            id="emergency"
            label="Emergency"
            icon={Siren}
            tone="rose"
            onClick={() =>
              onSetAllMode
                ? void onSetAllMode('critical_combo')
                : firefighters.forEach((f) => onSetMode(f.device_id, 'critical_combo'))
            }
          />
          <QuickBtn
            id="random"
            label="Random"
            icon={Shuffle}
            tone="violet"
            onClick={onRandomReading}
          />
          <QuickBtn
            id="gas"
            label="Gas leak · all units"
            icon={Wind}
            tone="cyan"
            onClick={() =>
              onSetAllMode
                ? void onSetAllMode('high_co')
                : firefighters.forEach((f) => onSetMode(f.device_id, 'high_co'))
            }
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pt-3 pr-1 custom-scrollbar">
        {firefighters.map((ff) => (
          <div
            key={ff.device_id}
            className="group relative rounded-2xl border border-stone-300/40 bg-stone-100/70 p-3 transition-all hover:border-stone-400/60 dark:border-slate-800/80 dark:bg-slate-950/40 dark:hover:border-slate-700 md:p-4"
          >
            <div className="mb-3 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      ff.status === 'critical'
                        ? 'animate-pulse bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                        : ff.status === 'warning'
                          ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.45)]'
                          : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    }`}
                  />
                  <p className="text-[11px] font-black uppercase tracking-widest text-stone-700 dark:text-slate-400">
                    {ff.device_id}
                  </p>
                </div>
                {hasActiveScenarios(ff) && (
                  <span
                    className="max-w-[min(220px,48vw)] truncate text-[8px] font-black uppercase text-amber-600 dark:text-amber-400 px-2 py-0.5 bg-amber-500/15 rounded-full border border-amber-500/30 dark:border-amber-500/40"
                    title={scenarioSummaryLabel(ff)}
                  >
                    {scenarioSummaryLabel(ff)}
                  </span>
                )}
              </div>

              <div className="relative group/input">
                <input
                  type="text"
                  value={ff.name}
                  onChange={(e) => (window as any).setName(ff.device_id, e.target.value)}
                  className="w-full rounded-lg border border-stone-300/50 bg-stone-50 px-3 py-2 text-xs font-black uppercase italic text-stone-900 transition-all placeholder:text-stone-500 focus:border-cyan-500/50 focus:outline-none dark:border-slate-800 dark:bg-slate-950/50 dark:text-white dark:placeholder:text-slate-400"
                  placeholder="Personnel Name"
                />
                <User
                  size={12}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 group-focus-within/input:text-cyan-500 dark:text-slate-700"
                />
              </div>
              {typeof ff.lat === 'number' &&
                typeof ff.lng === 'number' &&
                Number.isFinite(ff.lat) &&
                Number.isFinite(ff.lng) && (
                  <p
                    className="flex items-center gap-1.5 text-[8px] font-mono text-stone-600 dark:text-slate-500"
                    title={`WGS84 lat ${ff.lat}, lng ${ff.lng}`}
                  >
                    <MapPin size={11} className="shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden />
                    <span className="tabular-nums">
                      {ff.lat.toFixed(5)}, {ff.lng.toFixed(5)}
                    </span>
                  </p>
                )}
            </div>

            <div
              className="grid grid-cols-4 gap-2"
              role="group"
              aria-label={`Scenarios for ${ff.device_id}`}
            >
              {modes.map((mode) => {
                const active =
                  mode.value === 'normal'
                    ? !hasActiveScenarios(ff)
                    : incidentModes(ff).includes(mode.value);
                const handlePress = () => {
                  if (mode.value === 'normal') {
                    if (hasActiveScenarios(ff)) onToggleMode(ff.device_id, 'normal');
                  } else {
                    void onToggleMode(ff.device_id, mode.value);
                  }
                };
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={active}
                    title={
                      mode.value === 'normal'
                        ? hasActiveScenarios(ff)
                          ? 'Clear all incidents'
                          : 'Healthy baseline (no scenarios)'
                        : `${mode.label} — ${active ? 'click to turn off' : 'click to add'}`
                    }
                    onClick={handlePress}
                    className={`flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 transition-all duration-150 ${
                      active
                        ? 'z-10 border-cyan-600 bg-cyan-500/15 shadow-md shadow-cyan-900/10 ring-2 ring-cyan-500/35 dark:border-cyan-400/80 dark:bg-cyan-950/50 dark:shadow-cyan-950/30 dark:ring-cyan-400/45'
                        : 'border-stone-300/70 bg-stone-200/35 hover:border-stone-400 hover:bg-stone-200/60 dark:border-slate-600/80 dark:bg-slate-900/50 dark:hover:border-slate-500 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <mode.icon
                      size={18}
                      className={`${
                        active
                          ? mode.color
                          : 'text-stone-600 opacity-90 dark:text-slate-400 dark:opacity-100'
                      } ${mode.value === 'low_battery' ? 'rotate-90' : ''}`}
                      aria-hidden
                    />
                    <span
                      className={`max-w-full truncate text-center text-[6px] font-black uppercase leading-none tracking-wide ${
                        active
                          ? 'text-cyan-950 dark:text-cyan-100'
                          : 'text-stone-500 dark:text-slate-500'
                      }`}
                    >
                      {mode.short}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
