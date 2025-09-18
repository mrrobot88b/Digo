import React, { useState, useEffect, useMemo } from 'react';
import type { Goal, GoalCategory } from '../types';
import { api } from '../services/api';
import { generateGoalPredictions, type GoalAnalysis } from '../services/geminiService';
import { formatBRL, formatDate, classNames } from '../utils/helpers';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import GoalModal from '../components/GoalModal';
import AddContributionModal from '../components/AddContributionModal';
import { addMonths } from 'date-fns';
import { TravelIcon, CarIcon, HouseIcon, SavingsIcon, OtherGoalIcon, PlusCircleIcon, MonarchIcon, EducationIcon, ChevronDownIcon } from '../components/Icons';

interface SavingsTrend {
    averageSavings: number;
    monthlyTrends: { month: string; saved: number }[];
}

const GoalsSkeleton: React.FC = () => (
    <div className="space-y-6 animate-pulse">
        <div className="flex justify-between items-center">
            <div className="h-8 bg-slate-700 rounded-md w-1/3"></div>
            <div className="h-10 bg-slate-700 rounded-lg w-36"></div>
        </div>
        <div className="p-6 bg-slate-800 rounded-2xl space-y-3">
            <div className="h-6 bg-slate-700 rounded w-1/2"></div>
            <div className="h-4 bg-slate-700 rounded w-3/4"></div>
            <div className="h-4 bg-slate-700 rounded w-full"></div>
            <div className="h-4 bg-slate-700 rounded w-2/3"></div>
        </div>
        <div className="space-y-4">
             {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="bg-slate-800 rounded-2xl">
                    <div className="h-16 p-6"></div>
                    <div className="p-6 border-t border-slate-700">
                         <div className="h-40 bg-slate-700 rounded-lg"></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const GoalCategoryIcon: React.FC<{ category: GoalCategory, className?: string}> = ({ category, className }) => {
    const icons: Record<GoalCategory, React.ElementType> = {
        'Viagem': TravelIcon,
        'Automóvel': CarIcon,
        'Casa': HouseIcon,
        'Emergência': SavingsIcon,
        'Educação': EducationIcon,
        'Outro': OtherGoalIcon,
    };
    const Icon = icons[category] || OtherGoalIcon;
    return <Icon className={className} />;
}

const GoalsPage: React.FC = () => {
    const [goals, setGoals] = useState<Goal[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [isCreateModalOpen, setCreateModalOpen] = useState(false);
    const [isContribModalOpen, setContribModalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
    const [savingsTrend, setSavingsTrend] = useState<SavingsTrend | null>(null);
    const [aiAnalysis, setAiAnalysis] = useState<GoalAnalysis | null>(null);
    const [isAnalysisLoading, setAnalysisLoading] = useState(true);
    const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});
    const [isGeneralAnalysisOpen, setGeneralAnalysisOpen] = useState(true);


    const fetchData = async () => {
        setLoading(true);
        setAnalysisLoading(true);
        try {
            const fetchedGoals = await api.getGoals();
            setGoals(fetchedGoals);
            
            const initialOpenState = fetchedGoals.reduce((acc, goal) => {
                acc[goal.category] = true;
                return acc;
            }, {} as Record<string, boolean>);
            setOpenCategories(initialOpenState);

            const trend = await api.getMonthlySavingsTrend();
            setSavingsTrend(trend);

            if (fetchedGoals.length > 0) {
                 const analysis = await generateGoalPredictions(fetchedGoals, trend);
                 setAiAnalysis(analysis);
            } else {
                setAiAnalysis({
                    trendSummary: 'Adicione sua primeira meta para que a MagIA possa fazer uma análise preditiva!',
                    predictions: [],
                    conclusion: 'Vamos começar a planejar seu futuro financeiro juntos.'
                });
            }

        } catch (err) {
            console.error("Failed to load goals or analysis", err);
            setAiAnalysis({
                trendSummary: 'Ocorreu um erro ao carregar a análise de IA.',
                predictions: [],
                conclusion: 'Por favor, tente novamente mais tarde.'
            });
        } finally {
            setLoading(false);
            setAnalysisLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const goalsByCategory = useMemo(() => {
        return goals.reduce((acc, goal) => {
            const category = goal.category;
            if (!acc[category]) {
                acc[category] = { goals: [], totalAmount: 0 };
            }
            acc[category].goals.push(goal);
            acc[category].totalAmount += goal.targetAmount;
            return acc;
        }, {} as Record<GoalCategory, { goals: Goal[], totalAmount: number }>);
    }, [goals]);

    const handleOpenContribModal = (goal: Goal) => {
        setSelectedGoal(goal);
        setContribModalOpen(true);
    };
    
    const handleSuccess = () => {
        setCreateModalOpen(false);
        setContribModalOpen(false);
        fetchData();
    };

    const toggleCategory = (category: GoalCategory) => {
        setOpenCategories(prev => ({ ...prev, [category]: !prev[category] }));
    }
    
    const calculatePlannedProjection = (goal: Goal): string => {
        if (goal.monthlyContribution <= 0) return 'N/A';
        const remainingAmount = goal.targetAmount - goal.currentAmount;
        if (remainingAmount <= 0) return 'Concluído!';
        const monthsNeeded = Math.ceil(remainingAmount / goal.monthlyContribution);
        const projectedDate = addMonths(new Date(), monthsNeeded);
        return formatDate(projectedDate);
    };

    const calculateAIProjection = (goal: Goal): string => {
        if (!savingsTrend || savingsTrend.averageSavings <= 0) return 'N/A';
        const remainingAmount = goal.targetAmount - goal.currentAmount;
        if (remainingAmount <= 0) return 'Concluído!';
        const monthsNeeded = Math.ceil(remainingAmount / savingsTrend.averageSavings);
        const projectedDate = addMonths(new Date(), monthsNeeded);
        return formatDate(projectedDate);
    };

    if (loading) {
        return <GoalsSkeleton />;
    }

    return (
        <>
            <div className="space-y-6">
                 <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h1 className="text-3xl font-bold text-slate-100">Metas Financeiras</h1>
                     <button 
                        onClick={() => setCreateModalOpen(true)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 rounded-lg shadow-md hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
                    >
                        <PlusCircleIcon className="w-5 h-5"/>
                        Criar Nova Meta
                    </button>
                </div>

                {/* General AI Analysis Accordion */}
                <div className="bg-slate-800/70 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 overflow-hidden">
                    <button
                        onClick={() => setGeneralAnalysisOpen(p => !p)}
                        className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-700/50 transition-colors duration-200"
                        aria-expanded={isGeneralAnalysisOpen}
                    >
                        <div className="flex items-center gap-4">
                            <MonarchIcon className="w-8 h-8" />
                            <div>
                                <h2 className="text-xl font-bold text-slate-100">Análise Preditiva Geral</h2>
                                <p className="text-sm text-slate-400">Visão geral da sua saúde financeira para metas.</p>
                            </div>
                        </div>
                        <ChevronDownIcon className={classNames("w-6 h-6 text-slate-400 transition-transform duration-300", isGeneralAnalysisOpen && "rotate-180")} />
                    </button>
                    <div
                        className={classNames(
                            "transition-all duration-500 ease-in-out overflow-hidden",
                            isGeneralAnalysisOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
                        )}
                    >
                        <div className="p-4 md:p-6 border-t border-slate-700/60">
                            {isAnalysisLoading ? (
                                <div className="space-y-3 animate-pulse">
                                    <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                                    <div className="h-4 bg-slate-700 rounded w-full"></div>
                                </div>
                            ) : (
                                <div className="text-sm text-slate-300 font-sans leading-relaxed space-y-3">
                                    <p>{aiAnalysis?.trendSummary}</p>
                                    <p className="font-semibold text-slate-100">{aiAnalysis?.conclusion}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                
                {goals.length > 0 ? (
                    <div className="space-y-4">
                        {Object.entries(goalsByCategory).map(([category, { goals: categoryGoals, totalAmount }]) => (
                             <div key={category} className="bg-slate-800/70 backdrop-blur-xl rounded-2xl shadow-lg shadow-black/10 overflow-hidden">
                                <button
                                    onClick={() => toggleCategory(category as GoalCategory)}
                                    className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-700/50 transition-colors duration-200"
                                    aria-expanded={!!openCategories[category]}
                                >
                                    <div className="flex items-center gap-4">
                                        <GoalCategoryIcon category={category as GoalCategory} className="w-8 h-8 text-secondary-400" />
                                        <div>
                                            <h2 className="text-xl font-bold text-slate-100">{category}</h2>
                                            <p className="text-sm text-slate-400">{categoryGoals.length} meta(s) - Total: {formatBRL(totalAmount)}</p>
                                        </div>
                                    </div>
                                    <ChevronDownIcon className={classNames("w-6 h-6 text-slate-400 transition-transform duration-300", openCategories[category] && "rotate-180")} />
                                </button>
                                <div
                                    className={classNames(
                                        "transition-all duration-500 ease-in-out overflow-hidden",
                                        openCategories[category] ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
                                    )}
                                >
                                    <div className="p-4 md:p-6 border-t border-slate-700/60">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {categoryGoals.map(g => {
                                                const percentage = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                                                return (
                                                    <div key={g.id} className="bg-gradient-to-br from-slate-800/80 to-slate-900/70 p-5 rounded-2xl flex flex-col border border-slate-700/80 shadow-lg">
                                                        <div className="flex justify-between items-start">
                                                            <h3 className="text-lg font-bold text-slate-100">{g.name}</h3>
                                                            <span className="text-lg font-semibold text-secondary-400">{percentage}%</span>
                                                        </div>
                                                        <div className="mt-3">
                                                            <ProgressBar percentage={percentage} color="secondary" />
                                                        </div>
                                                        <div className="mt-3 flex justify-between items-end text-sm">
                                                            <div className="text-slate-400">
                                                                Alcançado <span className="font-semibold text-md text-slate-100 block">{formatBRL(g.currentAmount)}</span>
                                                            </div>
                                                            <div className="text-right text-slate-400">
                                                                Meta <span className="font-semibold text-md text-slate-100 block">{formatBRL(g.targetAmount)}</span>
                                                            </div>
                                                        </div>

                                                        <div className="mt-4 pt-4 border-t border-slate-700/60 space-y-2 text-xs">
                                                            <div className="flex justify-between">
                                                                <span className="text-slate-400">Aporte Planejado:</span>
                                                                <span className="font-semibold text-slate-200">{formatBRL(g.monthlyContribution)}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-slate-400">Projeção Planejada:</span>
                                                                <span className="font-semibold text-slate-200">{calculatePlannedProjection(g)}</span>
                                                            </div>
                                                            <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-700/50">
                                                                <span className="text-slate-300 font-medium flex items-center gap-1.5 text-sm">
                                                                    <MonarchIcon className="w-4 h-4" />
                                                                    Projeção Realista (IA)
                                                                </span>
                                                                <span className="font-bold text-secondary-300 text-sm">{calculateAIProjection(g)}</span>
                                                            </div>
                                                        </div>

                                                        <div className="mt-auto pt-4">
                                                            <button 
                                                                onClick={() => handleOpenContribModal(g)}
                                                                className="w-full px-4 py-2 text-sm font-semibold text-white bg-secondary-600 rounded-lg shadow-md hover:bg-secondary-700 transition-all duration-200 hover:shadow-secondary-500/30"
                                                            >
                                                                Adicionar Contribuição
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {['Viagem', 'Casa', 'Emergência'].includes(category) && aiAnalysis && !isAnalysisLoading && (
                                            <div className="mt-6 pt-6 border-t border-slate-700/60">
                                                <h4 className="text-md font-semibold text-slate-100 mb-3 flex items-center gap-2">
                                                    <MonarchIcon className="w-5 h-5" />
                                                    Análise da MagIA para <span className="text-primary-300">{category}</span>
                                                </h4>
                                                <div className="space-y-4 text-sm text-slate-300">
                                                    {categoryGoals.map(goal => {
                                                        const prediction = aiAnalysis.predictions.find(p => p.goalName === goal.name);
                                                        return prediction ? (
                                                            <div key={goal.id} className="p-3 bg-slate-900/50 rounded-lg border-l-2 border-primary-500">
                                                                <p><strong className="font-semibold text-slate-100">{goal.name}:</strong> {prediction.insight}</p>
                                                            </div>
                                                        ) : null;
                                                    }).filter(Boolean)}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 text-slate-400 bg-slate-800/50 rounded-2xl">
                        <p className="text-lg">Nenhuma meta financeira definida.</p>
                        <p>Clique em "Criar Nova Meta" para começar a planejar seu futuro.</p>
                    </div>
                )}
            </div>
            <GoalModal
                isOpen={isCreateModalOpen}
                onClose={() => setCreateModalOpen(false)}
                onSuccess={handleSuccess}
            />
            {selectedGoal && (
                 <AddContributionModal
                    isOpen={isContribModalOpen}
                    onClose={() => setContribModalOpen(false)}
                    onSuccess={handleSuccess}
                    goal={selectedGoal}
                />
            )}
        </>
    );
};

export default GoalsPage;