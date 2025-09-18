import React, { useState, useEffect } from 'react';
import type { RecurringTransaction } from '../types';
import { api } from '../services/api';
import { formatBRL, formatDate, classNames } from '../utils/helpers';
import Card from '../components/Card';
import RecurringTransactionModal from '../components/RecurringTransactionModal';

const RecurringSkeleton: React.FC = () => (
    <div className="animate-pulse">
        <div className="flex justify-between items-center mb-6">
            <div className="h-8 bg-slate-700 rounded-md w-1/3"></div>
            <div className="h-10 bg-slate-700 rounded-lg w-36"></div>
        </div>
        <div className="overflow-x-auto">
            <div className="h-10 bg-slate-700 rounded-lg w-full mb-2"></div>
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-700 rounded-lg w-full mt-2"></div>
            ))}
        </div>
    </div>
);


const RecurringPage: React.FC = () => {
    const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [isModalOpen, setModalOpen] = useState(false);

    const frequencyMap = {
        daily: 'Diário',
        weekly: 'Semanal',
        monthly: 'Mensal',
        yearly: 'Anual'
    };

    const fetchData = () => {
        setLoading(true);
        api.getRecurringTransactions()
            .then(setRecurring)
            .catch(err => console.error("Failed to load recurring transactions", err))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchData();
    }, []);
    
    const handleSuccess = () => {
        setModalOpen(false);
        fetchData(); // Refresh list after adding a new item
    };

    if (loading) {
        return <Card><RecurringSkeleton /></Card>;
    }

    return (
        <>
            <Card>
                <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                    <h1 className="text-3xl font-bold text-slate-100">Transações Recorrentes</h1>
                    <button 
                        onClick={() => setModalOpen(true)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 rounded-lg shadow-md hover:bg-primary-700 transition-colors"
                    >
                        Adicionar Recorrência
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-400">
                        <thead className="text-xs text-slate-400 uppercase bg-slate-800/80">
                            <tr>
                                <th scope="col" className="px-6 py-4 rounded-l-lg">Descrição</th>
                                <th scope="col" className="px-6 py-4">Categoria</th>
                                <th scope="col" className="px-6 py-4">Frequência</th>
                                <th scope="col" className="px-6 py-4">Próximo Vencimento</th>
                                <th scope="col" className="px-6 py-4 text-right rounded-r-lg">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recurring.map(r => (
                                <tr key={r.id} className="bg-slate-800/50 hover:bg-slate-800/90 border-b border-slate-700/80 last:border-0">
                                    <td className="px-6 py-4 font-medium text-slate-200">{r.description}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-slate-700 text-slate-300">
                                            {r.category?.name ?? '—'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{frequencyMap[r.frequency]}</td>
                                    <td className="px-6 py-4 font-medium text-slate-200 whitespace-nowrap">{formatDate(r.nextDueDate)}</td>
                                    <td className={classNames(
                                        "px-6 py-4 text-right font-mono font-semibold",
                                        r.amount >= 0 ? 'text-secondary-400' : 'text-slate-200'
                                    )}>
                                        {r.amount >= 0 ? '+' : ''}{formatBRL(r.amount)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                 {recurring.length === 0 && (
                    <div className="text-center py-10 text-slate-400">
                        <p>Nenhuma transação recorrente encontrada.</p>
                        <p>Adicione salários, aluguéis ou assinaturas para começar.</p>
                    </div>
                )}
            </Card>
            <RecurringTransactionModal 
                isOpen={isModalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={handleSuccess}
            />
        </>
    );
};

export default RecurringPage;