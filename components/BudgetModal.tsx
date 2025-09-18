import React, { useState, useEffect, FormEvent } from 'react';
import { api } from '../services/api';
import type { Category, Budget } from '../types';
import { LoadingSpinner } from './Icons';
import { getYearMonth } from '../utils/helpers';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    categories: Category[];
    budgets: Budget[];
}

const BudgetModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess, categories, budgets }) => {
    const [limits, setLimits] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const currentMonth = getYearMonth(new Date());

    useEffect(() => {
        if (isOpen) {
            const initialLimits: Record<string, string> = {};
            const currentMonthBudgets = budgets.filter(b => b.month === currentMonth);
            
            categories.forEach(cat => {
                const existingBudget = currentMonthBudgets.find(b => b.categoryId === cat.id);
                initialLimits[cat.id] = existingBudget ? String(existingBudget.limit) : '';
            });
            setLimits(initialLimits);
            setError('');
        }
    }, [isOpen, categories, budgets, currentMonth]);

    const handleLimitChange = (categoryId: string, value: string) => {
        setLimits(prev => ({ ...prev, [categoryId]: value }));
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const newLimits: Record<string, number> = {};
            Object.entries(limits).forEach(([catId, limitStr]) => {
                const limitNum = parseFloat(limitStr);
                if (!isNaN(limitNum) && limitStr.trim() !== '') {
                    newLimits[catId] = Math.abs(limitNum);
                } else {
                    newLimits[catId] = 0; // Signal to remove budget
                }
            });
            
            await api.saveBudgets(currentMonth, newLimits);
            onSuccess();
        } catch (err) {
            setError('Falha ao salvar os orçamentos. Tente novamente.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit} className="flex flex-col h-full">
                    <header className="p-6 border-b border-slate-700 flex-shrink-0">
                        <h2 className="text-xl font-bold text-slate-100">Gerenciar Orçamentos de {new Date().toLocaleString('pt-BR', { month: 'long' })}</h2>
                        <p className="text-sm text-slate-400 mt-1">Defina seus limites de gastos mensais. Deixe em branco ou 0 para remover.</p>
                    </header>
                    <main className="p-6 space-y-4 overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            {categories.filter(c => c.name !== 'Salário').map(cat => (
                                <div key={cat.id} className="flex items-center justify-between">
                                    <label htmlFor={`cat-${cat.id}`} className="text-sm font-medium text-slate-300">{cat.name}</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">R$</span>
                                        <input
                                            id={`cat-${cat.id}`}
                                            type="number"
                                            value={limits[cat.id] || ''}
                                            onChange={e => handleLimitChange(cat.id, e.target.value)}
                                            placeholder="0.00"
                                            className="w-32 pl-9 pr-2 py-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200 text-right focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                            min="0"
                                            step="0.01"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                         {error && <p className="text-sm text-red-500">{error}</p>}
                    </main>
                    <footer className="p-6 border-t border-slate-700 flex justify-end gap-4 flex-shrink-0">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-semibold text-slate-300 bg-slate-700 rounded-lg hover:bg-slate-600">Cancelar</button>
                        <button type="submit" disabled={loading} className="px-5 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:bg-primary-300 flex items-center">
                            {loading && <LoadingSpinner />} {loading ? 'Salvando...' : 'Salvar Orçamentos'}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
};

export default BudgetModal;