import React, { useState } from 'react';
import { HashRouter, Routes, Route, NavLink } from 'react-router-dom';

import Dashboard from './pages/Dashboard';
import TransactionsPage from './pages/TransactionsPage';
import BudgetsPage from './pages/BudgetsPage';
import GoalsPage from './pages/GoalsPage';
import ImportPage from './pages/ImportPage';
import RecurringPage from './pages/RecurringPage';
import { MonarchIcon, DashboardIcon, TransactionsIcon, BudgetsIcon, GoalsIcon, ImportIcon, RecurringIcon } from './components/Icons';
import FloatingActionButton from './components/FloatingActionButton';
import AIChat from './components/AIChat';
import { NotificationProvider } from './contexts/NotificationContext';

const App: React.FC = () => {
    const [isChatOpen, setChatOpen] = useState(false);

    const navLinkClass = ({ isActive }: { isActive: boolean }): string =>
        `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${
            isActive
                ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white shadow-lg shadow-primary-500/20'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
        }`;

    return (
        <HashRouter>
            <NotificationProvider>
                <div className="min-h-screen flex flex-col font-sans">
                    <header className="bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/80 sticky top-0 z-30">
                        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex items-center justify-between h-20">
                                <div className="flex items-center">
                                    <NavLink to="/" className="flex-shrink-0 flex items-center gap-2 text-2xl font-bold">
                                        <MonarchIcon className="h-8 w-8" />
                                        <span className="bg-gradient-to-r from-primary-500 to-secondary-500 text-transparent bg-clip-text">MagIA</span>
                                    </NavLink>
                                </div>
                                <div className="hidden md:block">
                                    <div className="ml-10 flex items-baseline space-x-2">
                                        <NavLink to="/" className={navLinkClass}><DashboardIcon className="h-5 w-5"/>Visão Geral</NavLink>
                                        <NavLink to="/transactions" className={navLinkClass}><TransactionsIcon className="h-5 w-5"/>Transações</NavLink>
                                        <NavLink to="/recurring" className={navLinkClass}><RecurringIcon className="h-5 w-5"/>Recorrências</NavLink>
                                        <NavLink to="/budgets" className={navLinkClass}><BudgetsIcon className="h-5 w-5"/>Orçamentos</NavLink>
                                        <NavLink to="/goals" className={navLinkClass}><GoalsIcon className="h-5 w-5"/>Metas</NavLink>
                                        <NavLink to="/import" className={navLinkClass}><ImportIcon className="h-5 w-5"/>Importar</NavLink>
                                    </div>
                                </div>
                            </div>
                        </nav>
                    </header>
                    <main className="flex-grow p-4 sm:p-6 lg:p-8 bg-transparent">
                        <div className="max-w-7xl mx-auto">
                            <Routes>
                                <Route path="/" element={<Dashboard />} />
                                <Route path="/transactions" element={<TransactionsPage />} />
                                <Route path="/recurring" element={<RecurringPage />} />
                                <Route path="/budgets" element={<BudgetsPage />} />
                                <Route path="/goals" element={<GoalsPage />} />
                                <Route path="/import" element={<ImportPage />} />
                            </Routes>
                        </div>
                    </main>
                    <FloatingActionButton onClick={() => setChatOpen(true)} />
                    <AIChat isOpen={isChatOpen} onClose={() => setChatOpen(false)} />
                </div>
            </NotificationProvider>
        </HashRouter>
    );
};

export default App;