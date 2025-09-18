import React, { useState, useEffect, useMemo } from 'react';
import type { Budget, Transaction, Category } from '../types';
import { api } from '../services/api';
import { formatBRL, getYearMonth } from '../utils/helpers';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import BudgetModal from '../components/BudgetModal';

const BudgetsSkeleton: React.FC = () => (
    <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-700 rounded-md w-1/2"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-6 bg-slate-800 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                        <div className="h-5 bg-slate-700 rounded w-1/2"></div>
                        <div className="h-4 bg-slate-700 rounded w-1/4"></div>
                    </div>
                    <div className="h-3 bg-slate-700 rounded-full mb-2"></div>
                    <div className="flex justify-between items-center mt-2">
                         <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                         <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);


const BudgetsPage: React.FC = () => {
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [isModalOpen, setModalOpen] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [buds, txs, cats] = await Promise.all([
                api.getBudgets(), 
                api.getTransactions(),
                api.getCategories()
            ]);
            setBudgets(buds);
            setTransactions(txs);
            setCategories(cats);
        } catch (err) {
            console.error("Failed to load budget data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const processedBudgets = useMemo(() => {
        const now = new Date();
        const month = getYearMonth(now);
        
        const spentByCat: Record<string, number> = {};
        for (const t of transactions.filter(t => getYearMonth(t.postedAt) === month && t.amount < 0)) {
            const key = t.categoryId || 'uncategorized';
            spentByCat[key] = (spentByCat[key] || 0) + Math.abs(t.amount);
        }

        return budgets.map(b => {
            const spent = spentByCat[b.categoryId ?? 'uncategorized'] || 0;
            const percentage = b.limit > 0 ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
            const remaining = b.limit - spent;
            return { ...b, spent, percentage, remaining };
        });
    }, [budgets, transactions]);
    
    const handleSuccess = () => {
        setModalOpen(false);
        fetchData(); // Refetch all data to show updates
    };

    if (loading) {
        return <BudgetsSkeleton />;
    }

    const currentMonthFormatted = new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

    return (
        <>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h1 className="text-3xl font-bold text-slate-100">Orçamentos de {currentMonthFormatted}</h1>
                     <button 
                        onClick={() => setModalOpen(true)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 rounded-lg shadow-md hover:bg-primary-700 transition-colors"
                    >
                        Gerenciar Orçamentos
                    </button>
                </div>

                {processedBudgets.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {processedBudgets.map(b => (
                            <Card key={b.id}>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-lg font-semibold text-slate-100">{b.category?.name ?? '—'}</span>
                                    <span className="text-sm font-medium text-slate-400">{b.percentage}%</span>
                                </div>
                                <ProgressBar percentage={b.percentage} color={b.percentage > 90 ? 'red' : 'primary'} />
                                <div className="flex justify-between items-center mt-2 text-sm">
                                    <span className="text-slate-300">Gasto: <span className="font-semibold text-slate-100">{formatBRL(b.spent)}</span></span>
                                    <span className="text-slate-400">Limite: {formatBRL(b.limit)}</span>
                                </div>
                                <div className="mt-1 text-right text-xs text-slate-400">
                                    {b.remaining >= 0 ? `${formatBRL(b.remaining)} restante` : `${formatBRL(Math.abs(b.remaining))} acima`}
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                     <div className="text-center py-16 text-slate-400 bg-slate-800/50 rounded-2xl">
                        <p className="text-lg">Nenhum orçamento definido para este mês.</p>
                        <p>Clique em "Gerenciar Orçamentos" para começar a planejar.</p>
                    </div>
                )}
            </div>
            <BudgetModal 
                isOpen={isModalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={handleSuccess}
                budgets={budgets}
                categories={categories}
            />
        </>
    );
};

export default BudgetsPage;