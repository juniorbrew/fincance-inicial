'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface MonthlyData {
  month: string;
  receitas: number;
  despesas: number;
}

interface MonthlyEvolutionWidgetProps {
  data: MonthlyData[];
}

const formatCurrencyShort = (value: number) => {
  if (value >= 1000) return `R$${(value / 1000).toFixed(1)}k`;
  return `R$${value}`;
};

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-brand-md">
        <p className="text-xs font-caption font-medium text-foreground mb-1">{label}</p>
        {payload.map((entry, i) => (
          <p key={i} className="text-xs font-data" style={{ color: entry.color }}>
            {entry.name}: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const MonthlyEvolutionWidget: React.FC<MonthlyEvolutionWidgetProps> = ({ data }) => {
  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Evolução Mensal</h2>
        <span className="text-xs font-caption text-muted-foreground bg-muted px-2 py-1 rounded-md">Últimos 6 meses</span>
      </div>

      <div className="w-full h-52" aria-label="Gráfico de evolução mensal de receitas e despesas">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="colorReceitas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22C55E" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorDespesas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#DC2626" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,90,61,0.08)" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fontFamily: 'Inter Tight' }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={formatCurrencyShort} tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend formatter={(value) => <span className="text-xs font-caption text-foreground capitalize">{value}</span>} iconSize={8} iconType="circle" />
            <Area type="monotone" dataKey="receitas" stroke="#22C55E" strokeWidth={2} fill="url(#colorReceitas)" dot={false} activeDot={{ r: 4 }} />
            <Area type="monotone" dataKey="despesas" stroke="#DC2626" strokeWidth={2} fill="url(#colorDespesas)" dot={false} activeDot={{ r: 4 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default MonthlyEvolutionWidget;