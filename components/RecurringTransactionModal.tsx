import React, { useState, useEffect, FormEvent } from 'react';
import { api } from '../services/api';
import type { Category, RecurringTransaction, Account } from '../types';
import { LoadingSpinner } from './Icons';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const RecurringTransactionModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [type, setType] = useState<'expense' | 'income'>('expense');
    const [categoryId, setCategoryId] = useState('');
    const [accountId, setAccountId] = useState('');
    const [frequency, setFrequency] = useState<RecurringTransaction['frequency']>('monthly');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    
    const [categories, setCategories] = useState<Category[]>([]);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            Promise.all([api.getCategories(), api.getAccounts()]).then(([cats, accs]) => {
                setCategories(cats);
                setAccounts(accs);
                if (cats.length > 0) setCategoryId(cats[0].id);
                const checkingAccount = accs.find(a => a.type === 'checking');
                if (checkingAccount) setAccountId(checkingAccount.id);
            });
        }
    }, [isOpen]);
    
    const resetForm = () => {
        setDescription('');
        setAmount('');
        setType('expense');
        setFrequency('monthly');
        setStartDate(new Date().toISOString().split('T')[0]);
        setError('');
        if (categories.length > 0) setCategoryId(categories[0].id);
        const checkingAccount = accounts.find(a => a.type === 'checking');
        if (checkingAccount) setAccountId(checkingAccount.id);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        
        const numAmount = parseFloat(amount);
        if (!description.trim() || !amount.trim() || isNaN(numAmount) || !categoryId || !accountId) {
            setError('Por favor, preencha todos os campos corretamente.');
            return;
        }

        setLoading(true);
        try {
            const newItem: Omit<RecurringTransaction, 'id' | 'nextDueDate' | 'category'> = {
                description,
                amount: type === 'expense' ? -Math.abs(numAmount) : Math.abs(numAmount),
                categoryId,
                accountId,
                frequency,
                startDate: new Date(startDate),
            };
            await api.addRecurringTransaction(newItem);
            resetForm();
            onSuccess();
        } catch (err) {
            setError('Falha ao adicionar a transação. Tente novamente.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <header className="p-6 border-b border-slate-700">
                        <h2 className="text-xl font-bold text-slate-100">Adicionar Transação Recorrente</h2>
                    </header>
                    <main className="p-6 space-y-4">
                        <div>
                            <label htmlFor="desc" className="text-sm font-medium text-slate-300">Descrição</label>
                            <input id="desc" type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="Ex: Netflix, Salário" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="amount" className="text-sm font-medium text-slate-300">Valor (BRL)</label>
                                <input id="amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="29.90" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                            </div>
                            <div>
                                <label htmlFor="type" className="text-sm font-medium text-slate-300">Tipo</label>
                                <select id="type" value={type} onChange={e => setType(e.target.value as any)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200">
                                    <option value="expense">Despesa</option>
                                    <option value="income">Receita</option>
                                </select>
                            </div>
                        </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="category" className="text-sm font-medium text-slate-300">Categoria</label>
                                <select id="category" value={categoryId} onChange={e => setCategoryId(e.target.value)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200">
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="account" className="text-sm font-medium text-slate-300">Conta</label>
                                <select id="account" value={accountId} onChange={e => setAccountId(e.target.value)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200">
                                    {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="frequency" className="text-sm font-medium text-slate-300">Frequência</label>
                                <select id="frequency" value={frequency} onChange={e => setFrequency(e.target.value as any)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200">
                                    <option value="monthly">Mensal</option>
                                    <option value="yearly">Anual</option>
                                    <option value="weekly">Semanal</option>
                                    <option value="daily">Diário</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="start-date" className="text-sm font-medium text-slate-300">Data de Início</label>
                                <input id="start-date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200" />
                            </div>
                        </div>
                        {error && <p className="text-sm text-red-500">{error}</p>}
                    </main>
                    <footer className="p-6 border-t border-slate-700 flex justify-end gap-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-semibold text-slate-300 bg-slate-700 rounded-lg hover:bg-slate-600">Cancelar</button>
                        <button type="submit" disabled={loading} className="px-5 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:bg-primary-300 flex items-center">
                            {loading && <LoadingSpinner />} {loading ? 'Salvando...' : 'Salvar Recorrência'}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
};

export default RecurringTransactionModal;