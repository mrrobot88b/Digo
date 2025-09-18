import React from 'react';
import { formatBRL } from '../utils/helpers';

interface ChartData {
  label: string;
  value: number;
  color: string;
}

interface DoughnutChartProps {
  data: ChartData[];
}

const DoughnutChart: React.FC<DoughnutChartProps> = ({ data }) => {
  const totalValue = data.reduce((sum, item) => sum + item.value, 0);
  
  if (data.length === 0) {
    return <div className="text-center py-10 text-slate-400">Nenhum dado de gasto para exibir.</div>;
  }

  let cumulativePercentage = 0;

  const segments = data.map(item => {
    const percentage = (item.value / totalValue) * 100;
    const dashOffset = 100 - cumulativePercentage;
    cumulativePercentage += percentage;
    return {
      ...item,
      percentage,
      dashOffset
    };
  });

  return (
    <div className="flex flex-col md:flex-row items-center gap-8">
      <div className="relative w-48 h-48 flex-shrink-0">
        <svg viewBox="0 0 36 36" className="transform -rotate-90">
          {segments.map((segment, index) => (
            <circle
              key={index}
              cx="18"
              cy="18"
              r="15.9155"
              fill="transparent"
              stroke={segment.color}
              strokeWidth="3.8"
              strokeDasharray={`${segment.percentage} ${100 - segment.percentage}`}
              strokeDashoffset={-cumulativePercentage + segment.percentage}
              className="transition-all duration-700 ease-out"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-slate-400">Total Gasto</span>
            <span className="text-2xl font-bold text-slate-100">{formatBRL(totalValue)}</span>
        </div>
      </div>
      <div className="w-full">
        <ul className="space-y-2">
            {data.slice(0, 5).map((item, index) => (
                <li key={index} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                        <span className="block w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                        <span className="font-medium text-slate-300">{item.label}</span>
                    </div>
                    <span className="font-mono text-slate-400">{formatBRL(item.value)}</span>
                </li>
            ))}
        </ul>
      </div>
    </div>
  );
};

export default DoughnutChart;