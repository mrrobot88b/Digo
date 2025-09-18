import React from 'react';
import { ChatIcon } from './Icons';

interface FABProps {
  onClick: () => void;
}

const FloatingActionButton: React.FC<FABProps> = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 bg-primary-600 text-white w-16 h-16 rounded-full shadow-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 flex items-center justify-center transform transition-transform hover:scale-110 z-20"
      aria-label="Abrir chat com assistente IA"
    >
      <ChatIcon className="w-8 h-8" />
    </button>
  );
};

export default FloatingActionButton;
