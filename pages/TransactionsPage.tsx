import React, { useState, useEffect } from 'react';
import type { Transaction } from '../types';
import { api } from '../services/api';
import { formatBRL, formatDate, classNames } from '../utils/helpers';
import Card from '../components/Card';
import { RecurringIcon } from '../components/Icons';

const TableSkeleton: React.FC = () => (
    <div className="animate-pulse">
        <div className="h-8 bg-slate-700 rounded-md w-1/3 mb-6"></div>
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr>
                        <th className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></th>
                        <th className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></th>
                        <th className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></th>
                        <th className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></th>
                        <th className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="border-b border-slate-700/80">
                            <td className="px-6 py-4"><div className="h-4 bg-slate-700 rounded"></div></td>
                            <td className="px-6 py-4"><div className="h-4 bg-slate-700 rounded w-3/4"></div></td>
                            <td className="px-6 py-4"><div className="h-4 bg-slate-700 rounded w-1/2"></div></td>
                            <td className="px-6 py-4"><div className="h-4 bg-slate-700 rounded w-1/3"></div></td>
                            <td className="px-6 py-4"><div className="h-4 bg-slate-700 rounded w-1/4 ml-auto"></div></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const TransactionsPage: React.FC = () => {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        api.getTransactions()
            .then(setTransactions)
            .catch(err => console.error("Failed to load transactions", err))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <Card><TableSkeleton /></Card>;
    }

    return (
        <Card>
            <h1 className="text-3xl font-bold text-slate-100 mb-6">Histórico de Transações</h1>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-400">
                    <thead className="text-xs text-slate-400 uppercase bg-slate-800/80">
                        <tr>
                            <th scope="col" className="px-6 py-4 rounded-l-lg">Data</th>
                            <th scope="col" className="px-6 py-4">Descrição</th>
                            <th scope="col" className="px-6 py-4">Categoria</th>
                            <th scope="col" className="px-6 py-4">Conta</th>
                            <th scope="col" className="px-6 py-4 text-right rounded-r-lg">Valor</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map(t => (
                            <tr key={t.id} className="bg-slate-800/50 hover:bg-slate-800/90 border-b border-slate-700/80 last:border-0">
                                <td className="px-6 py-4 font-medium text-slate-200 whitespace-nowrap">{formatDate(t.postedAt)}</td>
                                <td className="px-6 py-4 font-medium text-slate-200">
                                    <div className="flex items-center gap-2">
                                        {/* FIX: Replaced invalid `title` prop with a child `<title>` element for SVG accessibility. */}
                                        {t.isRecurring && <RecurringIcon className="w-4 h-4 text-primary-400"><title>Transação Recorrente</title></RecurringIcon>}
                                        <span>{t.description}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-slate-700 text-slate-300">
                                        {t.category?.name ?? '—'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">{t.account?.name ?? 'N/A'}</td>
                                <td className={classNames(
                                    "px-6 py-4 text-right font-mono font-semibold",
                                    t.amount >= 0 ? 'text-secondary-400' : 'text-slate-200'
                                )}>
                                    {t.amount >= 0 ? '+' : ''}{formatBRL(t.amount)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};

export default TransactionsPage;