'use client';

import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ExpenseCategory {
  name: string;
  value: number;
  color: string;
}

interface ExpenseDistributionWidgetProps {
  data: ExpenseCategory[];
  total: number;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number }> }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-brand-md">
        <p className="text-xs font-caption font-medium text-foreground">{payload[0].name}</p>
        <p className="text-sm font-data font-semibold text-foreground">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

const ExpenseDistributionWidget: React.FC<ExpenseDistributionWidgetProps> = ({ data, total }) => {
  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Distribuição de Gastos</h2>
        <span className="text-xs font-caption text-muted-foreground bg-muted px-2 py-1 rounded-md">Este mês</span>
      </div>

      <div className="w-full h-48" aria-label="Gráfico de distribuição de despesas por categoria">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={75}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              formatter={(value) => <span className="text-xs font-caption text-foreground">{value}</span>}
              iconSize={8}
              iconType="circle"
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 pt-3 border-t border-border flex items-center justify-between">
        <span className="text-xs font-caption text-muted-foreground">Total de despesas</span>
        <span className="text-sm font-data font-semibold text-foreground">{formatCurrency(total)}</span>
      </div>
    </div>
  );
};

export default ExpenseDistributionWidget;