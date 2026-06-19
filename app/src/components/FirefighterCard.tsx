import React from 'react';
import {
  Heart,
  Thermometer,
  Wind,
  Battery,
  Activity,
  Zap,
  User,
  MapPin,
  Snowflake,
  Flame,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { SmoothedNumber } from './SmoothedNumber';
import { hasActiveScenarios, incidentModes, scenarioCardLabel, scenarioSummaryLabel } from '../scenarioUtils';

interface FirefighterCardProps {
  ff: any;
}

function battFillClass(pct: number) {
  if (pct >= 55) return 'bg-emerald-500';
  if (pct >= 22) return 'bg-amber-400';
  return 'bg-rose-500';
}

function tempVisual(bodyTemp: number) {
  if (bodyTemp < 36.1)
    return {
      label: 'Cool',
      icon: Snowflake,
      iconClass: 'text-sky-400',
      tube: 'from-sky-400/70 via-sky-200/50 to-stone-100/30',
      glow: 'shadow-sky-500/20',
    };
  if (bodyTemp > 38.4)
    return {
      label: 'Heat',
      icon: Flame,
      iconClass: 'text-orange-500',
      tube: 'from-amber-500/80 via-rose-500/70 to-rose-600/50',
      glow: 'shadow-orange-500/25',
    };
  return {
    label: 'Stable',
    icon: Thermometer,
    iconClass: 'text-emerald-500',
    tube: 'from-emerald-400/60 via-teal-400/40 to-stone-100/20',
    glow: 'shadow-emerald-500/15',
  };
}

function scenarioChipShell(mode: string): string {
  const base =
    'rounded-md border px-1.5 py-0.5 text-[7px] font-black uppercase leading-none tracking-wide';
  switch (mode) {
    case 'high_temperature':
      return `${base} border-orange-500/50 bg-orange-500/14 text-orange-950 dark:text-orange-100`;
    case 'high_co':
      return `${base} border-cyan-500/50 bg-cyan-500/12 text-cyan-950 dark:text-cyan-100`;
    case 'fall_detected':
      return `${base} border-rose-500/50 bg-rose-500/12 text-rose-950 dark:text-rose-100`;
    case 'no_movement':
      return `${base} border-violet-500/50 bg-violet-500/12 text-violet-950 dark:text-violet-100`;
    case 'low_battery':
      return `${base} border-amber-500/50 bg-amber-500/14 text-amber-950 dark:text-amber-100`;
    case 'critical_combo':
      return `${base} border-rose-600/55 bg-rose-600/18 text-rose-950 dark:text-rose-50`;
    default:
      return `${base} border-stone-400/55 bg-stone-200/45 text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100`;
  }
}

/** BPM-driven ECG-style wave (visual only). Slower at rest; speeds up when HR is elevated. */
function HrWaveVisual({ bpm, alert }: { bpm: number; alert: boolean }) {
  const clamped = Math.min(195, Math.max(40, Number(bpm) || 72));
  // Longer period (slower scroll) at low BPM; shortens toward stress HR.
  const periodSec = Math.max(0.48, 2.55 - (clamped / 195) * 1.92);
  const wavePath =
    'M0,14 L6,14 L8,4 L11,22 L14,14 L28,14 L30,6 L33,20 L36,14 L56,14 L58,8 L60,18 L64,14 L80,14 L82,5 L85,21 L88,14 L100,14';

  return (
    <div
      className={`relative h-11 w-full overflow-hidden rounded-lg ${alert ? 'bg-rose-500/15 ring-1 ring-rose-500/30' : 'bg-rose-500/[0.07] dark:bg-rose-950/35'}`}
      aria-hidden
    >
      <div
        key={Math.round(clamped / 10)}
        className="hr-wave-scroller absolute inset-y-0 left-0 flex w-[200%]"
        style={{
          animationDuration: `${periodSec}s`,
        }}
      >
        {[0, 1].map((k) => (
          <svg
            key={k}
            className="h-full w-1/2 shrink-0"
            viewBox="0 0 100 28"
            preserveAspectRatio="none"
          >
            <path
              d={wavePath}
              fill="none"
              strokeWidth="1.35"
              vectorEffect="non-scaling-stroke"
              className={alert ? 'stroke-rose-500' : 'stroke-rose-400 dark:stroke-rose-400/90'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-stone-50/90 via-transparent to-stone-50/90 dark:from-slate-950/80 dark:via-transparent dark:to-slate-950/80" />
    </div>
  );
}

function BatteryGlyph({ level, critical }: { level: number; critical: boolean }) {
  const h = Math.min(100, Math.max(6, level));
  const tone = battFillClass(level);
  return (
    <div
      className={`relative flex h-[4.5rem] w-[1.35rem] shrink-0 flex-col items-stretch pt-[5px] ${critical ? 'rounded-md ring-1 ring-rose-500/50' : ''}`}
      title={`Battery ${Math.round(level)}%`}
      aria-hidden
    >
      <div className="absolute top-0 left-1/2 z-10 h-[5px] w-[0.62rem] -translate-x-1/2 rounded-t-[2px] bg-stone-500/95 dark:bg-slate-500" />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border-2 border-stone-400/80 bg-stone-200/50 p-[2px] dark:border-slate-600 dark:bg-slate-800/80">
        <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden rounded-[4px] bg-stone-300/40 dark:bg-slate-900/90">
          <div
            className={`w-full rounded-sm transition-[height] duration-200 ease-out motion-reduce:transition-none ${tone}`}
            style={{ height: `${h}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export const FirefighterCard = React.memo(function FirefighterCard({ ff }: FirefighterCardProps) {
  const modes = incidentModes(ff);
  const modeSet = new Set(modes);
  const simHeat = modeSet.has('high_temperature');
  const simGas = modeSet.has('high_co');
  const simCrit = modeSet.has('critical_combo');
  const simFall = modeSet.has('fall_detected');
  const simStill = modeSet.has('no_movement');
  const simBatt = modeSet.has('low_battery');
  const scenarioActive = modes.length > 0;

  const isCritical = ff.status === 'critical';
  const displayBadgeStatus = isCritical
    ? 'critical'
    : ff.status === 'warning' || (ff.status === 'normal' && scenarioActive)
      ? 'warning'
      : 'normal';

  const pulseHr = ff.heart_rate > 150 || simHeat || simGas || simCrit;
  const isHypotension = ff.systolic < 90;
  const isHypertension = ff.systolic > 160;
  const bpStress = isHypotension || isHypertension || simCrit || simHeat;
  let gasPct = Math.min(100, (ff.co_ppm / 220) * 100);
  if (simGas || simCrit) gasPct = Math.max(gasPct, 42);
  const tempBand = simHeat || simCrit
    ? {
        label: simCrit ? 'Critical heat' : 'Heat stress',
        icon: Flame,
        iconClass: 'text-orange-500',
        tube: 'from-amber-500/80 via-rose-500/70 to-rose-600/50',
        glow: 'shadow-orange-500/25',
      }
    : tempVisual(ff.body_temp);
  const TempIcon = tempBand.icon;
  let tempFillPct = Math.min(100, Math.max(4, ((ff.body_temp - 34) / 8) * 100));
  if (simHeat || simCrit) tempFillPct = Math.max(tempFillPct, 68);
  const battCrit = ff.battery < 22 || simBatt || simCrit;

  const lat = typeof ff.lat === 'number' ? ff.lat : Number.NaN;
  const lng = typeof ff.lng === 'number' ? ff.lng : Number.NaN;
  const hasPosition = Number.isFinite(lat) && Number.isFinite(lng);
  const positionText = hasPosition ? `${lat.toFixed(5)}°, ${lng.toFixed(5)}°` : 'No fix';
  const positionTitle = hasPosition ? `WGS84 lat ${lat}, lng ${lng}` : undefined;

  const statusBorder = isCritical
    ? 'border-rose-500 shadow-rose-950/40 shadow-2xl'
    : ff.status === 'warning' || (scenarioActive && ff.status === 'normal')
      ? 'border-amber-500 shadow-amber-900/15 ring-1 ring-amber-500/25'
      : 'border-stone-300/55 dark:border-slate-800';

  const tileShell = (extra: string) =>
    `flex h-full min-h-0 flex-col justify-between rounded-xl border border-stone-300/40 bg-stone-50/80 p-2 transition-colors duration-150 dark:border-slate-800/50 dark:bg-slate-950/80 ${extra}`;

  return (
    <div
      className={`group relative flex h-full min-h-[200px] flex-col justify-between overflow-hidden rounded-3xl border-2 bg-stone-50 p-5 shadow-sm shadow-stone-900/6 transition-[border-color] duration-200 dark:bg-slate-900 dark:shadow-lg ${statusBorder}`}
    >
      {isCritical && (
        <div
          className="pointer-events-none absolute inset-0 bg-rose-600/10 motion-reduce:bg-rose-600/15"
          aria-hidden
        />
      )}
      {!isCritical && scenarioActive && (
        <div
          className="pointer-events-none absolute inset-0 bg-amber-500/[0.06] motion-reduce:bg-amber-500/10 dark:bg-amber-500/[0.07]"
          aria-hidden
        />
      )}

      <div className="relative z-10 flex shrink-0 justify-between">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border-2 transition-transform duration-200 ${pulseHr ? 'scale-105' : 'scale-100'} ${isCritical ? 'rotate-6 border-rose-400 bg-rose-500' : 'border-stone-300/55 bg-stone-200/60 shadow-sm dark:border-slate-700 dark:bg-slate-800'}`}
          >
            <User size={28} className={isCritical ? 'text-white' : 'text-stone-500 dark:text-slate-400'} />
          </div>
          <div>
            <h3 className="mb-1.5 flex items-center gap-2 text-xl font-black uppercase leading-none tracking-tighter text-stone-900 dark:text-white">
              {ff.name}
            </h3>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <div
                className="flex max-w-full items-start gap-1 rounded-md border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-1 dark:border-cyan-500/30 dark:bg-cyan-950/40"
                title={positionTitle}
              >
                <MapPin size={10} className="mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[7px] font-black uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                    Position (WGS84)
                  </span>
                  <span className="block font-mono text-[9px] font-bold tracking-tight text-cyan-950 dark:text-cyan-100">
                    {positionText}
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-mono uppercase tracking-widest text-stone-600 dark:text-slate-500">
                {ff.device_id}
              </span>
            </div>
            {scenarioActive && (
              <div className="mt-2 flex flex-wrap gap-1" role="list" aria-label="Active simulator scenarios">
                {modes.map((m) => (
                  <span key={m} role="listitem" className={scenarioChipShell(m)} title={scenarioCardLabel(m)}>
                    {scenarioCardLabel(m)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <StatusBadge status={displayBadgeStatus} />
      </div>

      <div className="relative z-10 my-1 grid min-h-0 flex-1 grid-cols-5 items-stretch gap-2">
        {/* HR — waveform */}
        <div className={tileShell(pulseHr ? 'border-rose-500/70 ring-1 ring-rose-500/25' : '')}>
          <div className="mb-1 flex items-center justify-between opacity-80">
            <div className="flex items-center gap-1">
              <Heart size={10} className="text-rose-500" />
              <span className="text-[8px] font-black uppercase tracking-tighter text-stone-600 dark:text-slate-400">
                Cardiac
              </span>
            </div>
            {pulseHr && (
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 ring-1 ring-rose-400/60 motion-reduce:ring-0" />
            )}
          </div>
          <HrWaveVisual bpm={Number(ff.heart_rate) || 0} alert={pulseHr} />
          <div className="mt-1.5 text-center font-mono text-[10px] font-bold tabular-nums text-stone-800 dark:text-slate-200">
            {Math.round(Number(ff.heart_rate) || 0)}
            <span className="ml-0.5 text-[7px] font-semibold uppercase text-stone-500">bpm</span>
          </div>
        </div>

        {/* BP — vertical bars (fits narrow tile height) */}
        <div
          className={tileShell(bpStress ? 'border-amber-500/80 ring-1 ring-amber-400/25' : '')}
        >
          <div className="mb-1 flex items-center justify-between opacity-80">
            <div className="flex items-center gap-1">
              <Activity size={10} className="text-violet-400" />
              <span className="text-[8px] font-black uppercase tracking-tighter text-stone-600 dark:text-slate-400">
                Pressure
              </span>
            </div>
            {bpStress ? (
              <span
                className="max-w-[4.5rem] text-right text-[6px] font-black uppercase leading-none tracking-wide text-amber-700 dark:text-amber-400"
                title={isHypertension || simHeat || simCrit ? 'Hypertension / stress' : 'Blood pressure concern'}
              >
                {isHypertension || simHeat || simCrit ? 'High / stress' : isHypotension ? 'Low BP' : 'Watch'}
              </span>
            ) : null}
          </div>
          <div className="grid min-h-[4.5rem] flex-1 grid-cols-2 items-end gap-2 px-0.5">
            <div className="flex h-full min-h-[3.5rem] flex-col items-center justify-end gap-1">
              <div className="flex w-full max-w-[2.25rem] flex-1 flex-col justify-end">
                <div className="relative mx-auto h-full w-4 overflow-hidden rounded-full bg-stone-300/70 dark:bg-slate-800">
                  <div
                    className={`absolute bottom-0 left-0 right-0 rounded-b-full transition-[height] duration-200 ease-out motion-reduce:transition-none ${bpStress ? 'bg-amber-500' : 'bg-violet-500/90 dark:bg-violet-400'}`}
                    style={{ height: `${Math.min(100, (Number(ff.systolic) / 200) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="w-full text-center text-[7px] font-bold uppercase leading-none text-stone-500 dark:text-slate-500">
                Sys
              </div>
              <div className="font-mono text-[9px] font-bold tabular-nums leading-none text-stone-800 dark:text-slate-200">
                <SmoothedNumber value={ff.systolic} durationMs={180} className="inline" />
              </div>
            </div>
            <div className="flex h-full min-h-[3.5rem] flex-col items-center justify-end gap-1">
              <div className="flex w-full max-w-[2.25rem] flex-1 flex-col justify-end">
                <div className="relative mx-auto h-full w-4 overflow-hidden rounded-full bg-stone-300/70 dark:bg-slate-800">
                  <div
                    className={`absolute bottom-0 left-0 right-0 rounded-b-full transition-[height] duration-200 ease-out motion-reduce:transition-none ${bpStress ? 'bg-amber-400/90' : 'bg-violet-400/75 dark:bg-violet-500/55'}`}
                    style={{ height: `${Math.min(100, (Number(ff.diastolic) / 120) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="w-full text-center text-[7px] font-bold uppercase leading-none text-stone-500 dark:text-slate-500">
                Dia
              </div>
              <div className="font-mono text-[9px] font-bold tabular-nums leading-none text-stone-800 dark:text-slate-200">
                <SmoothedNumber value={ff.diastolic} durationMs={180} className="inline" />
              </div>
            </div>
          </div>
        </div>

        {/* Temp — heat / cold metaphor */}
        <div
          className={tileShell(
            simHeat || simCrit || ff.body_temp > 39 ? 'border-orange-500/55 ring-1 ring-orange-400/25' : ''
          )}
        >
          <div className="mb-1 flex items-center justify-between opacity-90">
            <div className="flex items-center gap-1">
              <TempIcon size={10} className={tempBand.iconClass} />
              <span className="text-[8px] font-black uppercase tracking-tighter text-stone-600 dark:text-slate-400">
                Temp
              </span>
            </div>
            <span className="text-[7px] font-black uppercase tracking-wider text-stone-500 dark:text-slate-500">
              {tempBand.label}
            </span>
          </div>
          <div className="flex min-h-[3.25rem] items-stretch justify-center gap-2">
            <div
              className={`relative w-3 overflow-hidden rounded-full bg-stone-200/90 shadow-inner dark:bg-slate-800 ${tempBand.glow} shadow-lg`}
            >
              <div
                className={`absolute bottom-0 left-0 right-0 rounded-b-full bg-gradient-to-t transition-[height] duration-200 ease-out motion-reduce:transition-none ${tempBand.tube}`}
                style={{ height: `${tempFillPct}%` }}
              />
            </div>
            <div className="flex flex-1 flex-col items-center justify-center rounded-md bg-stone-200/30 dark:bg-slate-900/50">
              <Snowflake
                className={`mb-0.5 h-6 w-6 ${ff.body_temp < 36.1 && !simHeat && !simCrit ? 'text-sky-400 opacity-90' : 'text-slate-300 opacity-15 dark:text-slate-600'}`}
                strokeWidth={1.75}
                aria-hidden
              />
              <Flame
                className={`h-6 w-6 ${ff.body_temp > 38.4 || simHeat || simCrit ? 'text-orange-500 opacity-95' : 'text-slate-300 opacity-15 dark:text-slate-600'}`}
                strokeWidth={1.75}
                aria-hidden
              />
            </div>
          </div>
          <div className="mt-1 text-center font-mono text-[10px] font-bold tabular-nums text-stone-800 dark:text-slate-200">
            <SmoothedNumber value={ff.body_temp} decimals={1} className="inline" />
            <span className="text-[7px] font-semibold uppercase text-stone-500">°C</span>
          </div>
        </div>

        {/* Gas — rising vapor fill + soft waves */}
        <div
          className={tileShell(
            simGas || simCrit || ff.co_ppm > 80 ? 'border-cyan-500/60 ring-1 ring-cyan-400/30' : ''
          )}
        >
          <div className="mb-1 flex items-center justify-between opacity-80">
            <div className="flex items-center gap-1">
              <Wind size={10} className="text-cyan-500" />
              <span className="text-[8px] font-black uppercase tracking-tighter text-stone-600 dark:text-slate-400">
                Atmos
              </span>
            </div>
            {simGas || simCrit || ff.co_ppm > 80 ? (
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 ring-1 ring-cyan-300/50 motion-reduce:ring-0" />
            ) : null}
          </div>
          <div className="relative min-h-[3.25rem] overflow-hidden rounded-lg bg-gradient-to-b from-cyan-500/25 to-stone-100/50 dark:from-cyan-950/50 dark:to-slate-900/80">
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cyan-500/75 via-cyan-400/35 to-transparent transition-[height] duration-200 ease-out motion-reduce:transition-none dark:from-cyan-400/50"
              style={{ height: `${gasPct}%` }}
            />
          </div>
          <div className="mt-1 text-center font-mono text-[10px] font-bold tabular-nums text-stone-800 dark:text-slate-200">
            <SmoothedNumber value={ff.co_ppm} className="inline" />
            <span className="ml-0.5 text-[7px] font-semibold uppercase text-stone-500">ppm</span>
          </div>
        </div>

        {/* Battery — fill glyph */}
        <div className={tileShell(battCrit ? 'border-rose-500/55 ring-1 ring-rose-400/25' : '')}>
          <div className="mb-1 flex items-center justify-between opacity-80">
            <div className="flex items-center gap-1">
              <Battery size={10} className={`shrink-0 rotate-90 ${battCrit ? 'text-rose-500' : 'text-emerald-500'}`} />
              <span className="text-[8px] font-black uppercase tracking-tighter text-stone-600 dark:text-slate-400">
                Pwr
              </span>
            </div>
          </div>
          <div className="flex min-h-[4.75rem] flex-1 items-center justify-center">
            <BatteryGlyph level={ff.battery} critical={battCrit} />
          </div>
          <div className="mt-1 text-center font-mono text-[10px] font-bold tabular-nums text-stone-800 dark:text-slate-200">
            <SmoothedNumber
              value={ff.battery}
              decimals={0}
              className={`inline ${battCrit ? 'text-rose-600 dark:text-rose-400' : ''}`}
            />
            <span className="text-[7px] font-semibold uppercase text-stone-500">%</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 shrink-0 space-y-3 border-t border-stone-300/50 pt-4 dark:border-slate-800/60">
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] text-stone-600 dark:text-slate-500"
          title="Final-project simulation: LoRa-style uplink metrics only — no physical radio or wearables."
        >
          <span>
            LoRa RSSI <span className="font-bold text-stone-800 dark:text-slate-300">{ff.rssi}</span> dBm
          </span>
          <span>
            SNR{' '}
            <span className="font-bold text-stone-800 dark:text-slate-300">
              {typeof ff.lora_snr_db === 'number' ? ff.lora_snr_db.toFixed(1) : '—'}
            </span>{' '}
            dB
          </span>
          <span className="uppercase tracking-wider text-stone-500">SF7 · 125 kHz · 1 Hz (sim)</span>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-stone-700 dark:text-slate-500">
          <div className="flex items-center gap-2">
            <Activity size={12} className={isCritical ? 'text-rose-500' : 'text-stone-500'} />
            <span
              className={`font-black uppercase tracking-widest ${isCritical || simFall ? 'text-rose-600 dark:text-rose-400' : simStill ? 'text-violet-600 dark:text-violet-300' : 'text-stone-700 dark:text-slate-600'}`}
            >
              {ff.motion_status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {ff.status !== 'normal' || hasActiveScenarios(ff) ? (
              <button
                type="button"
                onClick={() => (window as any).mitigate(ff.device_id)}
                className="rounded-full border border-emerald-400/50 bg-emerald-600 px-4 py-1.5 text-[8px] font-black uppercase text-white transition-colors duration-150 hover:bg-emerald-500 active:scale-[0.98]"
              >
                RESOLVE ALERT
              </button>
            ) : null}
            <div
              className={`flex min-w-0 max-w-full items-center gap-1 rounded-lg px-2 py-1 text-[8px] text-stone-600 dark:text-slate-400 ${hasActiveScenarios(ff) ? 'border border-stone-300/55 bg-stone-200/45 font-bold text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:font-bold dark:text-slate-200' : ''}`}
            >
              <Zap
                size={10}
                className={hasActiveScenarios(ff) ? 'text-amber-500 dark:text-amber-400' : 'text-stone-500 dark:text-slate-700'}
              />
              <span className="truncate uppercase" title={scenarioSummaryLabel(ff)}>
                {scenarioSummaryLabel(ff)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
