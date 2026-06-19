import React from 'react';
import { useTheme } from '../theme/ThemeContext';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area 
} from 'recharts';

interface SensorChartProps {
  data: any[];
  dataKey: string;
  color: string;
  title: string;
  unit: string;
  icon: any;
  domain?: [number, number];
}

export const SensorChart: React.FC<SensorChartProps> = React.memo(function SensorChart({
  data, dataKey, color, title, unit, icon: Icon, domain 
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1e293b' : '#d6d3d1';
  const axisStroke = isDark ? '#475569' : '#78716c';
  const tooltipBg = isDark ? '#0f172a' : '#fafaf9';
  const tooltipBorder = isDark ? '#1e293b' : '#d6d3d1';
  const tooltipFg = isDark ? '#f8fafc' : '#1c1917';
  const tooltipMuted = isDark ? '#64748b' : '#78716c';

  return (
    <div className="group relative h-full min-h-0 overflow-hidden rounded-xl border border-stone-300/45 bg-stone-50 p-3 shadow-sm shadow-stone-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="flex items-center gap-1.5 text-[9px] font-black uppercase leading-none tracking-tighter text-stone-600 dark:text-slate-500">
          <Icon size={12} className={color} /> {title}
        </h4>
      </div>
      
      <div className="h-[calc(100%-12px)] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.2} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="time" hide />
            <YAxis 
              domain={domain || ['auto', 'auto']} 
              stroke={axisStroke} 
              fontSize={10} 
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => `${val}${unit === '%' ? '%' : ''}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: tooltipBg, 
                border: `1px solid ${tooltipBorder}`,
                borderRadius: '8px',
                fontSize: '10px',
                color: tooltipFg
              }} 
              itemStyle={{ color }}
              labelStyle={{ color: tooltipMuted, marginBottom: '4px' }}
            />
            <Area 
              type="monotone" 
              dataKey={dataKey} 
              stroke={color} 
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#gradient-${dataKey})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <Icon
        size={120}
        className={`pointer-events-none absolute -right-10 -bottom-10 opacity-[0.03] ${color}`}
        aria-hidden
      />
    </div>
  );
});
