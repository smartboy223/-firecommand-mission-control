import React from 'react';
import { Database, FileJson, ArrowDownToLine, Trash2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

interface LogsTableProps {
  sensorLogs: any[];
  alertLogs: any[];
}

export const LogsTable: React.FC<LogsTableProps> = ({ sensorLogs, alertLogs }) => {
  const [activeTab, setActiveTab] = React.useState<'sensors' | 'alerts'>('sensors');

  const TableHeader = ({ children }: { children: React.ReactNode }) => (
    <th className="border-b border-stone-300/45 px-4 py-2 text-left text-[9px] font-black uppercase tracking-widest text-stone-600 dark:border-slate-800 dark:text-slate-500">
      {children}
    </th>
  );

  const TableCell = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
    <td className={`border-b border-stone-200/70 px-4 py-2 font-mono text-[10px] text-stone-800 dark:border-slate-800/40 dark:text-slate-300 ${className}`}>
      {children}
    </td>
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-stone-300/45 bg-stone-50 shadow-md shadow-stone-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-2xl">
      <div className="flex shrink-0 items-center justify-between border-b border-stone-300/45 bg-stone-200/35 p-3 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Database size={14} className="text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-[10px] font-black uppercase italic leading-none tracking-tighter text-stone-900 dark:text-white">
            Relational Logs
          </h3>
        </div>

        <div className="flex rounded border border-stone-300/50 bg-stone-200/50 p-0.5 dark:border-slate-800 dark:bg-slate-950">
          <button
            onClick={() => setActiveTab('sensors')}
            className={`rounded px-3 py-1 text-[8px] font-black uppercase transition-all ${
              activeTab === 'sensors' ? 'bg-stone-50 text-stone-900 shadow-sm dark:bg-slate-800 dark:text-white dark:shadow-lg' : 'text-stone-600 hover:text-stone-900 dark:text-slate-600 dark:hover:text-slate-400'
            }`}
          >
            Sensors
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            className={`rounded px-3 py-1 text-[8px] font-black uppercase transition-all ${
              activeTab === 'alerts' ? 'bg-stone-50 text-stone-900 shadow-sm dark:bg-slate-800 dark:text-white dark:shadow-lg' : 'text-stone-600 hover:text-stone-900 dark:text-slate-600 dark:hover:text-slate-400'
            }`}
          >
            Alerts
          </button>
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-x-auto overflow-y-auto bg-stone-100/40 dark:bg-slate-950/20">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 border-b border-stone-300/45 bg-stone-50 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {activeTab === 'sensors' ? (
              <tr>
                <TableHeader>Time</TableHeader>
                <TableHeader>ID</TableHeader>
                <TableHeader>HR</TableHeader>
                <TableHeader>Tmp</TableHeader>
                <TableHeader>CO</TableHeader>
                <TableHeader>Power</TableHeader>
                <TableHeader>Status</TableHeader>
              </tr>
            ) : (
              <tr>
                <TableHeader>Time</TableHeader>
                <TableHeader>ID</TableHeader>
                <TableHeader>Lvl</TableHeader>
                <TableHeader>Type</TableHeader>
                <TableHeader>Value</TableHeader>
              </tr>
            )}
          </thead>
          <tbody>
            {activeTab === 'sensors' ? (
              sensorLogs.length > 0 ? (
                sensorLogs.map((log) => (
                  <tr key={`${log.device_id}-${log.timestamp}`} className="transition-colors hover:bg-stone-200/45 dark:hover:bg-slate-800/30">
                    <TableCell className="whitespace-nowrap text-stone-600">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                    </TableCell>
                    <TableCell className="font-bold uppercase text-stone-900 dark:text-white">{log.device_id}</TableCell>
                    <TableCell>{log.heart_rate}</TableCell>
                    <TableCell>{log.body_temp}</TableCell>
                    <TableCell>{log.co_ppm}</TableCell>
                    <TableCell>{Math.floor(log.battery)}%</TableCell>
                    <TableCell><StatusBadge status={log.status} /></TableCell>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[10px] font-bold uppercase italic tracking-widest text-stone-600 opacity-50 dark:text-slate-600">
                    Initializing Stream...
                  </td>
                </tr>
              )
            ) : (
              alertLogs.length > 0 ? (
                alertLogs.map((log) => (
                  <tr key={`${log.device_id}-${log.timestamp}-${log.status}`} className="transition-colors hover:bg-stone-200/45 dark:hover:bg-slate-800/30">
                    <TableCell className="whitespace-nowrap text-stone-600">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                    </TableCell>
                    <TableCell className="font-bold uppercase text-stone-900 dark:text-white">{log.device_id}</TableCell>
                    <TableCell>
                      <span className={`px-1 rounded text-[8px] font-black uppercase ${
                        log.status === 'critical' ? 'bg-rose-500/20 text-rose-500' : 'bg-amber-500/20 text-amber-500'
                      }`}>
                        {log.status.charAt(0)}
                      </span>
                    </TableCell>
                    <TableCell className="text-[8px] font-bold uppercase text-stone-600 dark:text-slate-400">
                      {log.alerts[0]?.type || 'N/A'}
                    </TableCell>
                    <TableCell className="font-black text-rose-500">{log.alerts[0]?.value}</TableCell>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[10px] font-bold uppercase italic tracking-widest text-stone-600 opacity-50 dark:text-slate-600">
                    No Incidents
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
