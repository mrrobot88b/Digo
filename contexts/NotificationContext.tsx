import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import Toast from '../components/Toast';
import { eventBus } from '../services/eventBus';

type NotificationType = 'warning' | 'info' | 'success';

interface NotificationState {
  message: string;
  type: NotificationType;
}

interface NotificationContextValue {
  showNotification: (message: string, type?: NotificationType) => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotification must be used within a NotificationProvider');
    }
    return context;
};

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [notification, setNotification] = useState<NotificationState | null>(null);

    const showNotification = (message: string, type: NotificationType = 'warning') => {
        setNotification({ message, type });
    };

    useEffect(() => {
        const handleBudgetThreshold = (data: { categoryName: string, percentage: number }) => {
            let message = `Atenção: Você utilizou ${data.percentage}% do seu orçamento para ${data.categoryName}.`;
            if (data.percentage >= 100) {
                 message = `Atenção: Você atingiu 100% do seu orçamento para ${data.categoryName}.`;
            }
            showNotification(message, 'warning');
        };
        
        const unsubscribe = eventBus.on('budget-threshold-reached', handleBudgetThreshold);

        return () => {
            unsubscribe();
        };
    }, []);

    const handleClose = () => {
        setNotification(null);
    };

    return (
        <NotificationContext.Provider value={{ showNotification }}>
            {children}
            {notification && (
                <Toast 
                    message={notification.message}
                    type={notification.type}
                    onClose={handleClose}
                />
            )}
        </NotificationContext.Provider>
    );
};
