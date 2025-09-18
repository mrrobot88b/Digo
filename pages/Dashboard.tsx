import React, { useState, useEffect, useMemo } from 'react';
import type { Account, Transaction, Category, RecurringTransaction } from '../types';
import { api } from '../services/api';
import { summarizeSpending } from '../services/geminiService';
import { formatBRL, getYearMonth, formatDate } from '../utils/helpers';
import Card from '../components/Card';
import { MonarchIcon } from '../components/Icons';
import DoughnutChart from '../components/DoughnutChart';
import { addDays, differenceInDays } from 'date-fns';

const DashboardSkeleton: React.FC = () => (
    <div className="space-y-8 animate-pulse">
        <div>
            <div className="h-8 bg-slate-700 rounded-md w-3/4"></div>
            <div className="h-4 bg-slate-700 rounded-md w-1/2 mt-2"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
                <div className="h-28 bg-slate-800 rounded-2xl"></div>
                <div className="p-6 bg-slate-800 rounded-2xl">
                    <div className="h-6 bg-slate-700 rounded-md w-1/3 mb-4"></div>
                    <div className="space-y-4">
                        <div className="h-16 bg-slate-700 rounded-lg"></div>
                        <div className="h-16 bg-slate-700 rounded-lg"></div>
                    </div>
                </div>
                 <div className="p-6 bg-slate-800 rounded-2xl">
                     <div className="h-6 bg-slate-700 rounded-md w-1/3 mb-4"></div>
                     <div className="h-24 bg-slate-700 rounded-lg"></div>
                </div>
                <div className="p-6 bg-slate-800 rounded-2xl">
                     <div className="h-6 bg-slate-700 rounded-md w-1/3 mb-4"></div>
                     <div className="h-40 bg-slate-700 rounded-lg"></div>
                </div>
            </div>
            <div className="lg:col-span-1">
                <div className="h-full bg-slate-800 rounded-2xl p-6">
                    <div className="h-6 bg-slate-700 rounded-md w-2/3 mb-4"></div>
                    <div className="h-full bg-slate-700 rounded-lg"></div>
                </div>
            </div>
        </div>
    </div>
);

const Dashboard: React.FC = () => {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
    const [aiNote, setAiNote] = useState<string>('Gerando seu resumo financeiro inteligente...');
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [accs, txs, cats, recs] = await Promise.all([
                    api.getAccounts(), 
                    api.getTransactions(), 
                    api.getCategories(),
                    api.getRecurringTransactions(),
                ]);
                setAccounts(accs);
                setTransactions(txs);
                setCategories(cats);
                setRecurring(recs);
            } catch (error) {
                console.error("Failed to fetch dashboard data", error);
                setAiNote("Não foi possível carregar os dados do painel.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const { totalNetWorth, catTotals, currentMonth, spendingChartData, upcomingBills } = useMemo(() => {
        const total = accounts.reduce((sum, a) => sum + a.balance, 0);
        
        const now = new Date();
        const month = getYearMonth(now);
        const monthTxs = transactions.filter(t => getYearMonth(t.postedAt) === month);

        const categoryTotals: Record<string, number> = {};
        for (const t of monthTxs) {
            const categoryName = t.category?.name || 'Sem Categoria';
            categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + t.amount;
        }
        
        const monthFormatted = now.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
        
        const spending = Object.entries(categoryTotals)
            .filter(([, amount]) => amount < 0)
            .map(([category, amount]) => {
                const catInfo = categories.find(c => c.name === category);
                return { 
                    label: category, 
                    value: Math.abs(amount),
                    color: catInfo?.color || '#6b7280'
                }
            })
            .sort((a, b) => b.value - a.value);
        
        const upcoming = recurring
            .filter(r => r.amount < 0 && r.nextDueDate >= now && r.nextDueDate <= addDays(now, 30))
            .sort((a, b) => a.nextDueDate.getTime() - b.nextDueDate.getTime());

        return { 
            totalNetWorth: total, 
            catTotals: categoryTotals, 
            currentMonth: monthFormatted,
            spendingChartData: spending,
            upcomingBills: upcoming,
        };
    }, [accounts, transactions, categories, recurring]);

    useEffect(() => {
        if (!loading && Object.keys(catTotals).length > 0) {
            summarizeSpending(currentMonth, catTotals).then(setAiNote);
        } else if (!loading) {
            setAiNote(`Nenhuma transação encontrada para ${currentMonth}. Adicione algumas para começar!`);
        }
    }, [loading, catTotals, currentMonth]);

    if (loading) {
        return <DashboardSkeleton />;
    }

    const getDaysUntilDue = (date: Date) => {
        const days = differenceInDays(date, new Date());
        if (days === 0) return 'Hoje';
        if (days === 1) return 'Amanhã';
        return `em ${days} dias`;
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-100">Olá, Demo User! 👋</h1>
                <p className="text-slate-400 mt-1">Bem-vindo(a) de volta ao seu centro de controle financeiro.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Column */}
                <div className="lg:col-span-2 space-y-8">
                    <Card className="bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-xl shadow-primary-500/30">
                        <h2 className="text-lg font-medium text-primary-200">Patrimônio Líquido</h2>
                        <p className="text-5xl font-bold mt-2 tracking-tight">{formatBRL(totalNetWorth)}</p>
                    </Card>

                    <Card>
                        <h2 className="text-xl font-semibold text-slate-100 mb-4">Suas Contas</h2>
                        <div className="space-y-4">
                            {accounts.map(a => (
                                <div key={a.id} className="flex items-center justify-between p-4 rounded-lg bg-slate-800/50 border border-slate-700/80">
                                    <div>
                                        <div className="font-semibold text-slate-100">{a.name}</div>
                                        <div className="text-sm text-slate-400">{a.institution}</div>
                                    </div>
                                    <div className={`text-xl font-mono font-medium ${a.balance >= 0 ? 'text-slate-200' : 'text-red-500'}`}>
                                        {formatBRL(a.balance)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card>
                        <h2 className="text-xl font-semibold text-slate-100 mb-4">Contas a Vencer (Próximos 30 dias)</h2>
                        {upcomingBills.length > 0 ? (
                            <div className="space-y-3">
                                {upcomingBills.map(bill => (
                                    <div key={bill.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50">
                                        <div>
                                            <p className="font-semibold text-slate-200">{bill.description}</p>
                                            <p className="text-sm text-slate-400">Vence {getDaysUntilDue(bill.nextDueDate)} ({formatDate(bill.nextDueDate)})</p>
                                        </div>
                                        <p className="font-mono font-semibold text-red-500">{formatBRL(bill.amount)}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                             <p className="text-center py-4 text-slate-400">Nenhuma conta a vencer nos próximos 30 dias. 🎉</p>
                        )}
                    </Card>

                     <Card>
                        <h2 className="text-xl font-semibold text-slate-100 mb-4">Gastos de {currentMonth}</h2>
                        <DoughnutChart data={spendingChartData} />
                    </Card>
                </div>

                {/* AI Assistant Column */}
                <div className="lg:col-span-1">
                    <Card className="h-full flex flex-col bg-gradient-to-b from-slate-800 to-slate-900 text-slate-200 shadow-xl shadow-black/20">
                        <h2 className="text-xl font-semibold text-white mb-3 flex items-center gap-2">
                           <MonarchIcon className="w-6 h-6"/> Assistente MagIA
                        </h2>
                        <div className="whitespace-pre-wrap text-sm text-slate-300 bg-black/20 p-4 rounded-lg flex-grow font-sans leading-relaxed">
                           {aiNote.split('**').map((part, i) => i % 2 === 1 ? <strong key={i} className="text-primary-300 font-bold">{part}</strong> : part)}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;