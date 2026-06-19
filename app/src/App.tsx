import React, { useState, useEffect, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { apiUrl } from './api';
import { socket } from './socket';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { FirefighterCard } from './components/FirefighterCard';
import { AlertPanel } from './components/AlertPanel';
import { SensorChart } from './components/SensorChart';
import { SimulatorControls } from './components/SimulatorControls';
import { LogsTable } from './components/LogsTable';
import { IncidentOverlay } from './components/IncidentOverlay';
import { ThemeToggle } from './components/ThemeToggle';
import { Heart, Thermometer, Wind } from 'lucide-react';
import {
  applyScenarioToggleLocal,
  mergePreserveScenarioSelection,
  normalizeFirefighterPayload,
  resolvePrevForMerge,
} from './scenarioUtils';

/** Keep deck selection after toggle while HTTP/GET/socket catch up (stale baseline, 404 proxies, slow tick). */
const SCENARIO_TOGGLE_PROTECT_MS = 15000;
type QuickAction = 'normal' | 'emergency' | 'random' | 'gas' | null;

function mergeAlertFeed(prev: any[], incoming: any): any[] {
  const key = (a: any) => `${a.device_id}-${a.timestamp}`;
  const next = [incoming, ...prev];
  const seen = new Set<string>();
  return next.filter((a) => {
    const k = key(a);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 20);
}

function reduceAlertFeed(prev: any[], events: any[]): any[] {
  return events.reduce((acc, ev) => mergeAlertFeed(acc, ev), prev);
}

export default function App() {
  const [firefighters, setFirefighters] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [sensorHistory, setSensorHistory] = useState<any[]>([]);
  /** Shown in UI: stays Online during brief transport hiccups; flips Offline only after a grace period */
  const [connectionStable, setConnectionStable] = useState(socket.connected);
  const [sensorLogs, setSensorLogs] = useState<any[]>([]);
  const [alertLogs, setAlertLogs] = useState<any[]>([]);
  const [latestCritical, setLatestCritical] = useState<{name: string, type: string} | null>(null);
  const [activeQuickAction, setActiveQuickAction] = useState<QuickAction>('normal');
  const scenarioToggleAtRef = useRef<Record<string, number>>({});
  const firefightersRef = useRef<any[]>([]);

  useEffect(() => {
    let offlineGraceTimer: ReturnType<typeof setTimeout> | undefined;
    const OFFLINE_GRACE_MS = 2800;
    const sensorSeqRef = { current: 0 };

    function markConnected() {
      if (offlineGraceTimer !== undefined) {
        clearTimeout(offlineGraceTimer);
        offlineGraceTimer = undefined;
      }
      setConnectionStable(true);
    }

    function markDisconnected() {
      if (offlineGraceTimer !== undefined) {
        clearTimeout(offlineGraceTimer);
      }
      offlineGraceTimer = setTimeout(() => {
        setConnectionStable(false);
        offlineGraceTimer = undefined;
      }, OFFLINE_GRACE_MS);
    }

    // Initial data fetch (may finish after first UI interaction; merge so it does not wipe deck toggles)
    fetch(apiUrl('/api/firefighters'))
      .then((res) => res.json())
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        const toggledAt = scenarioToggleAtRef.current;
        const now = Date.now();
        setFirefighters((prev) => {
          const basePrev = resolvePrevForMerge(prev, firefightersRef.current);
          const merged = mergePreserveScenarioSelection(basePrev, rows, toggledAt, now, SCENARIO_TOGGLE_PROTECT_MS);
          firefightersRef.current = merged;
          return merged;
        });
      });
    fetch(apiUrl('/api/logs/sensors'))
      .then((res) => res.json())
      .then(setSensorLogs);
    fetch(apiUrl('/api/logs/alerts'))
      .then((res) => res.json())
      .then(setAlertLogs);

    function onConnect() {
      markConnected();
    }
    function onDisconnect() {
      markDisconnected();
    }

    if (socket.connected) {
      markConnected();
    }

    function onFirefightersUpdate(data: any[]) {
      if (!Array.isArray(data)) return;
      const toggledAt = scenarioToggleAtRef.current;
      const now = Date.now();

      flushSync(() => {
        setFirefighters((prev) => {
          const basePrev = resolvePrevForMerge(prev, firefightersRef.current);
          const merged = mergePreserveScenarioSelection(basePrev, data, toggledAt, now, SCENARIO_TOGGLE_PROTECT_MS);
          firefightersRef.current = merged;
          return merged;
        });
      });

      setLatestCritical((prevCrit) => {
        if (!prevCrit) return null;
        const ff = firefightersRef.current.find((f) => f.name === prevCrit.name);
        if (!ff || ff.status !== 'critical') return null;
        return prevCrit;
      });

      setSensorHistory((prev) => {
        sensorSeqRef.current += 1;
        const m = firefightersRef.current;
        const newReading = {
          time: sensorSeqRef.current,
          hr: m[0]?.heart_rate || 0,
          temp: m[0]?.body_temp || 0,
          co: m[0]?.co_ppm || 0,
        };
        const updated = [...prev, newReading];
        return updated.slice(-30);
      });
    }

    function onAlertsUpdate(alert: any) {
      setAlerts((prev) => mergeAlertFeed(prev, alert));

      if (alert.status === 'critical') {
        const mainAlert = alert.alerts.find((a: any) => a.level === 'critical') || alert.alerts[0];
        setLatestCritical({ name: alert.name, type: mainAlert.type });
        setTimeout(() => setLatestCritical(null), 6000);
      }

      fetch(apiUrl('/api/logs/alerts'))
        .then((res) => res.json())
        .then(setAlertLogs);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('firefighters:update', onFirefightersUpdate);
    socket.on('alerts:update', onAlertsUpdate);

    const logInterval = setInterval(() => {
      fetch(apiUrl('/api/logs/sensors'))
        .then((res) => res.json())
        .then(setSensorLogs);
    }, 5000);

    return () => {
      if (offlineGraceTimer !== undefined) {
        clearTimeout(offlineGraceTimer);
      }
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('firefighters:update', onFirefightersUpdate);
      socket.off('alerts:update', onAlertsUpdate);
      clearInterval(logInterval);
    };
  }, []);

  const summary = useMemo(() => {
    if (firefighters.length === 0) return { total: 0, normal: 0, warning: 0, critical: 0, avgTemp: 0, avgCo: 0 };
    
    return {
      total: firefighters.length,
      normal: firefighters.filter(f => f.status === 'normal').length,
      warning: firefighters.filter(f => f.status === 'warning').length,
      critical: firefighters.filter(f => f.status === 'critical').length,
      avgTemp: firefighters.reduce((acc, f) => acc + f.body_temp, 0) / firefighters.length,
      avgCo: firefighters.reduce((acc, f) => acc + f.co_ppm, 0) / firefighters.length,
    };
  }, [firefighters]);

  const handleSetMode = async (id: string, mode: string) => {
    setActiveQuickAction(null);
    try {
      const res = await fetch(apiUrl('/api/simulator/set-mode'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: id, mode }),
      });
      if (!res.ok) throw new Error('set-mode failed');
      const data = await res.json();
      if (Array.isArray(data.firefighters)) {
        setFirefighters((prev) => {
          const basePrev = resolvePrevForMerge(prev, firefightersRef.current);
          const merged = mergePreserveScenarioSelection(
            basePrev,
            data.firefighters,
            scenarioToggleAtRef.current,
            Date.now(),
            SCENARIO_TOGGLE_PROTECT_MS
          );
          firefightersRef.current = merged;
          return merged;
        });
      }
      if (data.alertEvent) {
        setAlerts((prev) => mergeAlertFeed(prev, data.alertEvent));
        if (data.alertEvent.status === 'critical') {
          const mainAlert =
            data.alertEvent.alerts.find((a: any) => a.level === 'critical') ||
            data.alertEvent.alerts[0];
          setLatestCritical({ name: data.alertEvent.name, type: mainAlert.type });
          setTimeout(() => setLatestCritical(null), 6000);
        }
        fetch(apiUrl('/api/logs/alerts'))
          .then((r) => r.json())
          .then(setAlertLogs);
      }
      return;
    } catch {
      socket.emit('simulator:setMode', { device_id: id, mode });
    }
  };

  const handleToggleMode = async (id: string, mode: string) => {
    setActiveQuickAction(null);
    scenarioToggleAtRef.current[id] = Date.now();

    setFirefighters((prev) => {
      const next = prev.map((f) => (f.device_id === id ? applyScenarioToggleLocal(f, mode) : f));
      firefightersRef.current = next;
      return next;
    });

    try {
      const res = await fetch(apiUrl('/api/simulator/toggle-mode'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: id, mode }),
      });
      if (!res.ok) throw new Error('toggle-mode failed');
      const data = await res.json();
      if (Array.isArray(data.firefighters)) {
        setFirefighters((prev) => {
          const basePrev = resolvePrevForMerge(prev, firefightersRef.current);
          const merged = mergePreserveScenarioSelection(
            basePrev,
            data.firefighters,
            scenarioToggleAtRef.current,
            Date.now(),
            SCENARIO_TOGGLE_PROTECT_MS
          );
          firefightersRef.current = merged;
          return merged;
        });
      }
      if (data.alertEvent) {
        setAlerts((prev) => mergeAlertFeed(prev, data.alertEvent));
        if (data.alertEvent.status === 'critical') {
          const mainAlert =
            data.alertEvent.alerts.find((a: any) => a.level === 'critical') ||
            data.alertEvent.alerts[0];
          setLatestCritical({ name: data.alertEvent.name, type: mainAlert.type });
          setTimeout(() => setLatestCritical(null), 6000);
        }
        fetch(apiUrl('/api/logs/alerts'))
          .then((r) => r.json())
          .then(setAlertLogs);
      }
    } catch {
      socket.emit('simulator:toggleMode', { device_id: id, mode });
      window.setTimeout(() => {
        fetch(apiUrl('/api/firefighters'))
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((rows: any[]) => {
            if (Array.isArray(rows)) {
              setFirefighters((prev) => {
                const basePrev = resolvePrevForMerge(prev, firefightersRef.current);
                const merged = mergePreserveScenarioSelection(
                  basePrev,
                  rows,
                  scenarioToggleAtRef.current,
                  Date.now(),
                  SCENARIO_TOGGLE_PROTECT_MS
                );
                firefightersRef.current = merged;
                return merged;
              });
            }
          })
          .catch(() => {});
      }, 450);
    }
  };

  const handleResetAll = async () => {
    setActiveQuickAction('normal');
    scenarioToggleAtRef.current = {};
    setLatestCritical(null);
    try {
      const res = await fetch(apiUrl('/api/simulator/reset-all'), {
        method: 'POST',
      });
      if (!res.ok) throw new Error('reset-all failed');
      const data = await res.json();
      if (Array.isArray(data.firefighters)) {
        const rows = data.firefighters.map(normalizeFirefighterPayload);
        firefightersRef.current = rows;
        setFirefighters(rows);
      }
      return;
    } catch {
      socket.emit('simulator:resetAll');
      window.setTimeout(() => {
        fetch(apiUrl('/api/firefighters'))
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((rows: any[]) => {
            if (Array.isArray(rows)) {
              const normalized = rows.map(normalizeFirefighterPayload);
              firefightersRef.current = normalized;
              setFirefighters(normalized);
            }
          })
          .catch(() => {});
      }, 450);
    }
  };

  const handleMitigate = (id: string) => {
    setActiveQuickAction(null);
    socket.emit('simulator:mitigate', { device_id: id });
  };

  const handleSetAllMode = async (mode: string) => {
    setActiveQuickAction(
      mode === 'critical_combo' ? 'emergency' : mode === 'high_co' ? 'gas' : null
    );
    scenarioToggleAtRef.current = {};
    try {
      const res = await fetch(apiUrl('/api/simulator/set-all-mode'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      if (!res.ok) throw new Error('set-all-mode failed');
      const data = await res.json();
      if (Array.isArray(data.firefighters)) {
        const rows = data.firefighters.map(normalizeFirefighterPayload);
        firefightersRef.current = rows;
        setFirefighters(rows);
      }
      const events =
        Array.isArray(data.alertEvents) && data.alertEvents.length > 0 ? data.alertEvents : [];
      if (events.length > 0) {
        setAlerts((prev) => reduceAlertFeed(prev, events));
        const critEv = events.find((e: any) => e.status === 'critical');
        if (critEv) {
          const mainAlert =
            critEv.alerts?.find((a: any) => a.level === 'critical') || critEv.alerts?.[0];
          if (mainAlert) {
            setLatestCritical({ name: critEv.name, type: mainAlert.type });
            setTimeout(() => setLatestCritical(null), 6000);
          }
        }
        fetch(apiUrl('/api/logs/alerts'))
          .then((r) => r.json())
          .then(setAlertLogs);
      }
      return;
    } catch {
      socket.emit('simulator:setAllMode', { mode });
      window.setTimeout(() => {
        fetch(apiUrl('/api/firefighters'))
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((rows: any[]) => {
            if (Array.isArray(rows)) {
              const normalized = rows.map(normalizeFirefighterPayload);
              firefightersRef.current = normalized;
              setFirefighters(normalized);
            }
          })
          .catch(() => {});
      }, 450);
    }
  };

  const handleSetName = (id: string, name: string) => {
    socket.emit('simulator:setName', { device_id: id, name });
  };

  // Expose to window for easy access in components
  (window as any).mitigate = handleMitigate;
  (window as any).setName = handleSetName;

  const handleRandomReading = async () => {
    setActiveQuickAction('random');
    scenarioToggleAtRef.current = {};
    try {
      const res = await fetch(apiUrl('/api/simulator/random-reading'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error('random-reading failed');
      const data = await res.json();
      if (Array.isArray(data.firefighters)) {
        const rows = data.firefighters.map(normalizeFirefighterPayload);
        firefightersRef.current = rows;
        setFirefighters(rows);
      }
      const events =
        Array.isArray(data.alertEvents) && data.alertEvents.length > 0
          ? data.alertEvents
          : data.alertEvent
            ? [data.alertEvent]
            : [];
      if (events.length > 0) {
        setAlerts((prev) => reduceAlertFeed(prev, events));
        const critEv = events.find((e: any) => e.status === 'critical');
        if (critEv) {
          const mainAlert =
            critEv.alerts?.find((a: any) => a.level === 'critical') || critEv.alerts?.[0];
          if (mainAlert) {
            setLatestCritical({ name: critEv.name, type: mainAlert.type });
            setTimeout(() => setLatestCritical(null), 6000);
          }
        }
        fetch(apiUrl('/api/logs/alerts'))
          .then((r) => r.json())
          .then(setAlertLogs);
      }
      return;
    } catch {
      scenarioToggleAtRef.current = {};
      socket.emit('simulator:randomReading', {});
      window.setTimeout(() => {
        fetch(apiUrl('/api/firefighters'))
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((rows: any[]) => {
            if (Array.isArray(rows)) {
              const normalized = rows.map(normalizeFirefighterPayload);
              firefightersRef.current = normalized;
              setFirefighters(normalized);
            }
          })
          .catch(() => {});
      }, 400);
    }
  };

  const handleClearAlerts = () => {
    setAlerts([]);
  };

  const handleResetLogs = () => {
    fetch(apiUrl('/api/reset-logs'), { method: 'POST' }).then(() => {
      setSensorLogs([]);
      setAlertLogs([]);
      socket.emit('logs:reset');
    });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-stone-100 font-sans text-stone-800 selection:bg-emerald-600/12 dark:bg-slate-950 dark:text-slate-200 dark:selection:bg-emerald-500/30">
      <ThemeToggle />
      <IncidentOverlay 
        active={!!latestCritical} 
        firefighterName={latestCritical?.name || ''} 
        type={latestCritical?.type || ''} 
      />
      
      <div className="flex flex-1 flex-col gap-3 overflow-hidden p-3 lg:p-5">
        <Header connected={connectionStable} />
        
        {/* Main Operational Grid */}
        <div className="grid flex-1 grid-cols-12 gap-3 overflow-hidden min-h-0">
          
          {/* Left Column: Mission Personnel (8 units) */}
          <div className="col-span-12 flex min-h-0 flex-col gap-3 overflow-hidden xl:col-span-8">
            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pr-1 custom-scrollbar">
              <div className="grid min-h-full w-full grid-cols-1 gap-3 auto-rows-[minmax(200px,1fr)] md:grid-cols-2 md:gap-3">
                {firefighters.map(ff => (
                  <FirefighterCard key={ff.device_id} ff={ff} />
                ))}
              </div>
            </div>

            {/* Telemetry: bounded height so FF grid gets the rest — less dead space */}
            <div className="grid h-[clamp(148px,24vh,272px)] shrink-0 grid-cols-12 gap-2 md:gap-3 min-h-0">
              <div className="col-span-12 lg:col-span-7 grid h-full min-h-0 grid-cols-3 gap-2">
                <SensorChart 
                  data={sensorHistory} 
                  dataKey="hr" 
                  color="#f43f5e" 
                  title="Cardiac" 
                  unit="BPM" 
                  icon={Heart}
                  domain={[40, 200]}
                />
                <SensorChart 
                  data={sensorHistory} 
                  dataKey="temp" 
                  color="#fbbf24" 
                  title="Thermal" 
                  unit="°C" 
                  icon={Thermometer}
                  domain={[34, 44]}
                />
                <SensorChart 
                  data={sensorHistory} 
                  dataKey="co" 
                  color="#22d3ee" 
                  title="Gas" 
                  unit="PPM" 
                  icon={Wind}
                  domain={[0, 300]}
                />
              </div>
              <div className="col-span-12 flex h-full min-h-0 flex-col overflow-hidden lg:col-span-5">
                <LogsTable sensorLogs={sensorLogs} alertLogs={alertLogs} />
              </div>
            </div>
          </div>

          {/* Right Column: summary → capped alerts → command deck (priority) */}
          <div className="col-span-12 flex min-h-0 flex-col gap-3 overflow-hidden xl:col-span-4">
            <div className="shrink-0">
               <SummaryCards data={summary} />
            </div>
            
            <div className="flex h-[min(34vh,300px)] max-h-[min(34vh,300px)] min-h-0 shrink-0 flex-col overflow-hidden">
              <AlertPanel alerts={alerts} onClear={handleClearAlerts} />
            </div>
            
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <SimulatorControls 
                firefighters={firefighters} 
                activeQuickAction={activeQuickAction}
                onSetMode={handleSetMode}
                onSetAllMode={handleSetAllMode}
                onToggleMode={handleToggleMode}
                onResetAll={handleResetAll}
                onRandomReading={handleRandomReading}
              />
            </div>
            
            <button
              type="button"
              onClick={handleResetLogs}
              title="Clears saved sensor and alert records on disk and in the log table only. Does not change firefighter status or scenarios."
              className="w-full shrink-0 rounded-md border border-stone-300/50 bg-stone-200/40 px-2 py-1 text-center text-[9px] font-bold uppercase leading-none tracking-normal text-stone-600 hover:border-rose-300/80 hover:bg-rose-50/80 hover:text-rose-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              Clear sensor and alert logs
            </button>
          </div>
        </div>
      </div>

      <footer className="flex shrink-0 items-center justify-center border-t border-stone-300/45 bg-stone-50/90 px-6 py-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-stone-600 dark:bg-slate-950 dark:border-slate-900 dark:text-slate-700">
        <span>LINK_SIM: LoRa-class RSSI/SNR · 1 Hz / unit · IoT command center (no hardware)</span>
      </footer>
    </div>
  );
}
