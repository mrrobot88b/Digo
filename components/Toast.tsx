import React, { useState, useEffect } from 'react';
import { classNames } from '../utils/helpers';
import { WarningIcon } from './Icons';

interface ToastProps {
  message: string;
  type: 'warning' | 'info' | 'success';
  onClose: () => void;
}

const toastConfig = {
    warning: {
        bg: 'bg-amber-500/90 border-amber-400',
        icon: <WarningIcon className="w-6 h-6 text-white" />,
    },
    // other types can be added here
};


const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true); // Trigger fade-in
        const timer = setTimeout(() => {
            setIsVisible(false); // Trigger fade-out
            setTimeout(onClose, 300); // Allow fade-out animation to finish
        }, 5000); // 5 seconds visibility

        return () => clearTimeout(timer);
    }, [onClose]);

    const config = toastConfig[type] || toastConfig.warning;

    return (
        <div 
            className={classNames(
                "fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 p-4 rounded-xl shadow-lg border text-white transition-all duration-300 ease-in-out",
                config.bg,
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'
            )}
            role="alert"
        >
            {config.icon}
            <span className="font-semibold">{message}</span>
        </div>
    );
};

export default Toast;
