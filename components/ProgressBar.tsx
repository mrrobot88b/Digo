import React from 'react';
import { classNames } from '../utils/helpers';

interface ProgressBarProps {
  percentage: number;
  color?: 'primary' | 'secondary' | 'red';
}

const ProgressBar: React.FC<ProgressBarProps> = ({ percentage, color = 'primary' }) => {
  const safePercentage = Math.max(0, Math.min(100, percentage));
  
  const colorClasses = {
    primary: 'from-primary-400 to-primary-600',
    secondary: 'from-secondary-400 to-cyan-400',
    red: 'from-red-500 to-orange-500',
  };

  return (
    <div className="w-full bg-slate-700 rounded-full h-3">
      <div
        className={classNames('h-3 rounded-full bg-gradient-to-r transition-all duration-700 ease-out', colorClasses[color])}
        style={{ width: `${safePercentage}%` }}
      ></div>
    </div>
  );
};

export default ProgressBar;