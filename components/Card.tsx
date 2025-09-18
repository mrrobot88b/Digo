import React from 'react';
import { classNames } from '../utils/helpers';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => {
  return (
    <div
      className={classNames(
        'bg-slate-800/70 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 p-6',
        onClick ? 'cursor-pointer hover:shadow-md hover:shadow-black/20 transition-shadow duration-300' : '',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export default Card;