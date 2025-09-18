import React, { useState, FormEvent } from 'react';
import { api } from '../services/api';
import type { Goal, GoalCategory } from '../types';
import { LoadingSpinner, TravelIcon, CarIcon, HouseIcon, SavingsIcon, OtherGoalIcon, EducationIcon } from './Icons';
import { classNames } from '../utils/helpers';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const goalCategories: { name: GoalCategory, icon: React.ElementType }[] = [
    { name: 'Viagem', icon: TravelIcon },
    { name: 'Automóvel', icon: CarIcon },
    { name: 'Casa', icon: HouseIcon },
    { name: 'Educação', icon: EducationIcon },
    { name: 'Emergência', icon: SavingsIcon },
    { name: 'Outro', icon: OtherGoalIcon },
];

const GoalModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [name, setName] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [currentAmount, setCurrentAmount] = useState('0');
    const [monthlyContribution, setMonthlyContribution] = useState('');
    const [category, setCategory] = useState<GoalCategory>('Outro');
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const resetForm = () => {
        setName('');
        setTargetAmount('');
        setCurrentAmount('0');
        setMonthlyContribution('');
        setCategory('Outro');
        setError('');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        
        const numTarget = parseFloat(targetAmount);
        const numCurrent = parseFloat(currentAmount);
        const numMonthly = parseFloat(monthlyContribution);

        if (!name.trim() || !targetAmount.trim() || isNaN(numTarget) || isNaN(numCurrent) || isNaN(numMonthly) || numTarget <= 0 || numMonthly <= 0) {
            setError('Por favor, preencha todos os campos com valores válidos.');
            return;
        }

        setLoading(true);
        try {
            const newGoal: Omit<Goal, 'id' | 'userId'> = {
                name,
                targetAmount: numTarget,
                currentAmount: numCurrent,
                monthlyContribution: numMonthly,
                category,
                startDate: new Date(),
            };
            await api.addGoal(newGoal);
            resetForm();
            onSuccess();
        } catch (err) {
            setError('Falha ao adicionar a meta. Tente novamente.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <header className="p-6 border-b border-slate-700">
                        <h2 className="text-xl font-bold text-slate-100">Criar Nova Meta Financeira</h2>
                    </header>
                    <main className="p-6 space-y-4">
                        <div>
                            <label htmlFor="goal-name" className="text-sm font-medium text-slate-300">Nome da Meta</label>
                            <input id="goal-name" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Viagem para a Europa" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200 focus:ring-2 focus:ring-primary-500" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="target-amount" className="text-sm font-medium text-slate-300">Valor Alvo (BRL)</label>
                                <input id="target-amount" type="number" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="15000.00" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                            </div>
                            <div>
                                <label htmlFor="current-amount" className="text-sm font-medium text-slate-300">Valor Atual (BRL)</label>
                                <input id="current-amount" type="number" value={currentAmount} onChange={e => setCurrentAmount(e.target.value)} placeholder="0.00" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                            </div>
                        </div>
                         <div>
                            <label htmlFor="monthly-contrib" className="text-sm font-medium text-slate-300">Aporte Mensal Planejado (BRL)</label>
                            <input id="monthly-contrib" type="number" value={monthlyContribution} onChange={e => setMonthlyContribution(e.target.value)} placeholder="500.00" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-300">Categoria</label>
                            <div className="mt-2 grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {goalCategories.map(cat => {
                                    const Icon = cat.icon;
                                    return (
                                        <button type="button" key={cat.name} onClick={() => setCategory(cat.name)} className={classNames(
                                            'p-2 flex flex-col items-center justify-center rounded-lg border-2 transition-colors',
                                            category === cat.name ? 'bg-primary-600 border-primary-400 text-white' : 'bg-slate-700 border-slate-600 hover:border-primary-500 text-slate-300'
                                        )}>
                                            <Icon className="w-6 h-6 mb-1"/>
                                            <span className="text-xs font-semibold">{cat.name}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                        {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                    </main>
                    <footer className="p-6 border-t border-slate-700 flex justify-end gap-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-semibold text-slate-300 bg-slate-700 rounded-lg hover:bg-slate-600">Cancelar</button>
                        <button type="submit" disabled={loading} className="px-5 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:bg-primary-300 flex items-center">
                            {loading && <LoadingSpinner />} {loading ? 'Salvando...' : 'Salvar Meta'}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
};

export default GoalModal;