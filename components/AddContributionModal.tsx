import React, { useState, useEffect, FormEvent } from 'react';
import { api } from '../services/api';
import type { Goal, Account } from '../types';
import { LoadingSpinner } from './Icons';
import { formatBRL } from '../utils/helpers';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    goal: Goal;
}

const AddContributionModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess, goal }) => {
    const [amount, setAmount] = useState('');
    const [accountId, setAccountId] = useState('');
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

     useEffect(() => {
        if (isOpen) {
            api.getAccounts().then(accs => {
                setAccounts(accs);
                const primaryAccount = accs.find(a => a.type === 'checking');
                if (primaryAccount) {
                    setAccountId(primaryAccount.id);
                } else if (accs.length > 0) {
                    setAccountId(accs[0].id);
                }
            });
        }
    }, [isOpen]);
    
    const resetForm = () => {
        setAmount('');
        setError('');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        
        const numAmount = parseFloat(amount);
        if (!amount.trim() || isNaN(numAmount) || numAmount <= 0 || !accountId) {
            setError('Por favor, insira um valor válido e selecione uma conta.');
            return;
        }

        setLoading(true);
        try {
            await api.addContributionToGoal(goal.id, numAmount, accountId);
            resetForm();
            onSuccess();
        } catch (err: any) {
            setError(err.message || 'Falha ao adicionar contribuição. Tente novamente.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <header className="p-6 border-b border-slate-700">
                        <h2 className="text-xl font-bold text-slate-100">Adicionar Contribuição</h2>
                        <p className="text-sm text-slate-400 mt-1">Meta: <span className="font-semibold text-primary-300">{goal.name}</span></p>
                    </header>
                    <main className="p-6 space-y-4">
                        <div>
                            <label htmlFor="contrib-amount" className="text-sm font-medium text-slate-300">Valor da Contribuição (BRL)</label>
                            <input id="contrib-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="100.00" className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200 focus:ring-2 focus:ring-primary-500" />
                        </div>
                        <div>
                            <label htmlFor="contrib-account" className="text-sm font-medium text-slate-300">Debitar da Conta</label>
                            <select id="contrib-account" value={accountId} onChange={e => setAccountId(e.target.value)} className="mt-1 w-full p-2 border border-slate-600 rounded-lg bg-slate-700 text-slate-200 focus:ring-2 focus:ring-primary-500">
                                {accounts.map(a => (
                                    <option key={a.id} value={a.id}>{a.name} ({formatBRL(a.balance)})</option>
                                ))}
                            </select>
                        </div>
                        {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                    </main>
                    <footer className="p-6 border-t border-slate-700 flex justify-end gap-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-semibold text-slate-300 bg-slate-700 rounded-lg hover:bg-slate-600">Cancelar</button>
                        <button type="submit" disabled={loading} className="px-5 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:bg-primary-300 flex items-center">
                            {loading && <LoadingSpinner />} {loading ? 'Salvando...' : 'Adicionar'}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
};

export default AddContributionModal;
