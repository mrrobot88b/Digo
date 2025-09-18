import { addDays, subDays, addMonths, addWeeks, addYears, subMonths } from 'date-fns';
import type { User, Account, Transaction, Category, Budget, Goal, RecurringTransaction } from '../types';
import { eventBus } from './eventBus';
import { getYearMonth } from '../utils/helpers';

// --- MOCK DATABASE ---
const now = new Date();

let mockUser: User = { id: 'user1', email: 'demo@user.dev', name: 'Demo User' };

let mockCategories: Category[] = [
  { id: 'cat1', name: 'Alimentação', isSystem: true, color: '#f472b6' }, // Pink
  { id: 'cat2', name: 'Transporte', isSystem: true, color: '#38bdf8' }, // Light Blue
  { id: 'cat3', name: 'Assinaturas', isSystem: true, color: '#818cf8' }, // Indigo
  { id: 'cat4', name: 'Moradia', isSystem: true, color: '#c084fc' }, // Purple
  { id: 'cat5', name: 'Salário', isSystem: true, color: '#4ade80' }, // Green
  { id: 'cat6', name: 'Saúde', isSystem: true, color: '#f87171' }, // Red
  { id: 'cat7', name: 'Lazer', isSystem: true, color: '#facc15' }, // Yellow
  { id: 'cat8', name: 'Educação', isSystem: true, color: '#fb923c' }, // Orange
  { id: 'cat9', name: 'Outros', isSystem: true, color: '#9ca3af' }, // Gray
  { id: 'cat10', name: 'Investimentos/Metas', isSystem: true, color: '#2dd4bf' }, // Teal
];


let mockAccounts: Account[] = [
  { id: 'acc1', userId: 'user1', name: 'Conta Corrente', institution: 'Banco Demo', type: 'checking', currency: 'BRL', balance: 3400.25 },
  { id: 'acc2', userId: 'user1', name: 'Cartão de Crédito', institution: 'Cartão Demo', type: 'credit', currency: 'BRL', balance: -1250.73 },
];

let mockTransactions: Transaction[] = [
  { id: 'tx1', accountId: 'acc1', postedAt: subDays(now, 2), amount: -89.90, currency: 'BRL', description: 'iFood pedido 123', merchant: 'iFood', categoryId: 'cat1' },
  { id: 'tx2', accountId: 'acc1', postedAt: subDays(now, 1), amount: -22.50, currency: 'BRL', description: 'Uber viagem', merchant: 'Uber', categoryId: 'cat2' },
  { id: 'tx4', accountId: 'acc1', postedAt: subDays(now, 32), amount: 5200.00, currency: 'BRL', description: 'Salário', merchant: 'Empresa XYZ', categoryId: 'cat5', isRecurring: true },
  { id: 'tx5', accountId: 'acc2', postedAt: subDays(now, 3), amount: -199.00, currency: 'BRL', description: 'Amazon compra', merchant: 'Amazon', categoryId: 'cat7' },
  { id: 'tx6', accountId: 'acc2', postedAt: subDays(now, 5), amount: -55.00, currency: 'BRL', description: 'Cinema Ingresso', merchant: 'Cinemark', categoryId: 'cat7' },
  { id: 'tx7', accountId: 'acc1', postedAt: subDays(now, 10), amount: -120.00, currency: 'BRL', description: 'Consulta Médica', merchant: 'Dr. Silva', categoryId: 'cat6' },
  { id: 'tx3', accountId: 'acc1', postedAt: subDays(now, 29), amount: -29.90, currency: 'BRL', description: 'Spotify', merchant: 'Spotify', categoryId: 'cat3', isSubscription: true, isRecurring: true },
];

let mockBudgets: Budget[] = [
  { id: 'bud1', userId: 'user1', month: '2024-07', categoryId: 'cat1', limit: 1200 }, // Assuming current month is July 2024 for demo
  { id: 'bud2', userId: 'user1', month: '2024-07', categoryId: 'cat2', limit: 400 },
  { id: 'bud3', userId: 'user1', month: '2024-07', categoryId: 'cat3', limit: 150 },
  { id: 'bud4', userId: 'user1', month: '2024-07', categoryId: 'cat7', limit: 500 },
];

let mockGoals: Goal[] = [
  { id: 'goal1', userId: 'user1', name: 'Reserva de Emergência', category: 'Emergência', startDate: subDays(now, 90), targetAmount: 20000, currentAmount: 4500, monthlyContribution: 1500 },
  { id: 'goal2', userId: 'user1', name: 'Viagem para o Japão', category: 'Viagem', startDate: subDays(now, 60), targetAmount: 15000, currentAmount: 2200, monthlyContribution: 1100, targetDate: addDays(now, 365) },
  { id: 'goal3', userId: 'user1', name: 'Entrada do Apartamento', category: 'Casa', startDate: subDays(now, 120), targetAmount: 80000, currentAmount: 12500, monthlyContribution: 3000 },
];

let mockRecurringTransactions: RecurringTransaction[] = [
    { id: 'rec1', accountId: 'acc1', description: 'Salário', amount: 5200.00, categoryId: 'cat5', frequency: 'monthly', startDate: subDays(now, 32), nextDueDate: addMonths(subDays(now, 32), 1) },
    { id: 'rec2', accountId: 'acc1', description: 'Spotify', amount: -29.90, categoryId: 'cat3', frequency: 'monthly', startDate: subDays(now, 29), nextDueDate: addMonths(subDays(now, 29), 1) },
    { id: 'rec3', accountId: 'acc1', description: 'Aluguel', amount: -1500.00, categoryId: 'cat4', frequency: 'monthly', startDate: new Date('2024-01-05'), nextDueDate: new Date('2024-08-05') },
];

// --- NOTIFICATION HELPER ---
const notifiedThisSession = new Set<string>(); // Prevent spamming for the same category/threshold in one session

const checkAndNotifyForBudgetThresholds = (categoryId: string): boolean => {
    const month = getYearMonth(new Date());

    const budget = mockBudgets.find(b => b.month === month && b.categoryId === categoryId);
    if (!budget || budget.limit <= 0) {
        return false; // No budget set
    }

    const spent = mockTransactions
        .filter(t => t.categoryId === categoryId && getYearMonth(t.postedAt) === month && t.amount < 0)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    const percentage = (spent / budget.limit) * 100;
    const category = mockCategories.find(c => c.id === categoryId);
    if (!category) return false;

    let notified = false;

    // Check 100% threshold
    const key100 = `${month}-${categoryId}-100`;
    if (percentage >= 100 && !notifiedThisSession.has(key100)) {
        eventBus.emit('budget-threshold-reached', { categoryName: category.name, percentage: 100 });
        notifiedThisSession.add(key100);
        // Also mark 80% as "notified" to prevent double notifications
        notifiedThisSession.add(`${month}-${categoryId}-80`);
        notified = true;
        return notified; // Exit after sending the highest-level notification
    }
    
    // Check 80% threshold (only if 100% was not met or already notified)
    const key80 = `${month}-${categoryId}-80`;
    if (percentage >= 80 && !notifiedThisSession.has(key80)) {
        eventBus.emit('budget-threshold-reached', { categoryName: category.name, percentage: 80 });
        notifiedThisSession.add(key80);
        notified = true;
    }

    return notified;
};


// --- API FUNCTIONS ---
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const processRecurringTransactions = () => {
    const today = new Date();
    mockRecurringTransactions.forEach(rt => {
        while (rt.nextDueDate <= today) {
            const newTx: Transaction = {
                id: `tx-rec-${rt.id}-${rt.nextDueDate.getTime()}`,
                accountId: rt.accountId,
                postedAt: rt.nextDueDate,
                amount: rt.amount,
                currency: 'BRL',
                description: rt.description,
                merchant: rt.description.split(' ')[0],
                categoryId: rt.categoryId,
                isRecurring: true,
            };
            mockTransactions.push(newTx);
            
            if (newTx.amount < 0) {
                 checkAndNotifyForBudgetThresholds(newTx.categoryId);
            }

            // Update account balance
            const account = mockAccounts.find(a => a.id === rt.accountId);
            if (account) {
                account.balance += newTx.amount;
            }

            // Calculate next due date
            switch (rt.frequency) {
                case 'daily': rt.nextDueDate = addDays(rt.nextDueDate, 1); break;
                case 'weekly': rt.nextDueDate = addWeeks(rt.nextDueDate, 1); break;
                case 'monthly': rt.nextDueDate = addMonths(rt.nextDueDate, 1); break;
                case 'yearly': rt.nextDueDate = addYears(rt.nextDueDate, 1); break;
            }
        }
    });
};

// Simulate processing on API startup
processRecurringTransactions();


export const api = {
  getUser: async (): Promise<User> => {
    await delay(100);
    return mockUser;
  },
  
  getAccounts: async (): Promise<Account[]> => {
    await delay(200);
    return mockAccounts;
  },
  
  getTransactions: async (): Promise<Transaction[]> => {
    await delay(500);
    // Process recurring transactions before returning, to simulate real-time updates
    processRecurringTransactions();
    return mockTransactions.map(t => ({
      ...t,
      account: mockAccounts.find(a => a.id === t.accountId),
      category: mockCategories.find(c => c.id === t.categoryId),
    })).sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  },

  getCategories: async (): Promise<Category[]> => {
      await delay(100);
      return mockCategories;
  },
  
  getBudgets: async (): Promise<Budget[]> => {
    await delay(300);
    return mockBudgets.map(b => ({
        ...b,
        category: mockCategories.find(c => c.id === b.categoryId),
    }));
  },
  
  getGoals: async (): Promise<Goal[]> => {
    await delay(300);
    return mockGoals;
  },

  getMonthlySavingsTrend: async (): Promise<{ averageSavings: number; monthlyTrends: { month: string; saved: number }[] }> => {
    await delay(600);
    const monthlyData: { [month: string]: { income: number, expense: number } } = {};

    // Get the category ID for investments/goals to exclude it from expenses
    const goalsCategoryId = mockCategories.find(c => c.name === 'Investimentos/Metas')?.id;

    // Initialize data for the last 6 full months
    for (let i = 1; i <= 6; i++) {
        const monthDate = subMonths(now, i);
        const monthKey = getYearMonth(monthDate);
        monthlyData[monthKey] = { income: 0, expense: 0 };
    }

    mockTransactions.forEach(t => {
        const monthKey = getYearMonth(t.postedAt);
        if (monthlyData[monthKey]) {
            if (t.amount > 0) {
                monthlyData[monthKey].income += t.amount;
            } else if (t.categoryId !== goalsCategoryId) { // Exclude goal contributions from expenses
                monthlyData[monthKey].expense += Math.abs(t.amount);
            }
        }
    });

    const monthlyTrends = Object.entries(monthlyData).map(([month, data]) => ({
        month,
        saved: data.income - data.expense,
    })).sort((a,b) => a.month.localeCompare(b.month));

    const totalSavings = monthlyTrends.reduce((sum, trend) => sum + trend.saved, 0);
    const averageSavings = monthlyTrends.length > 0 ? totalSavings / monthlyTrends.length : 0;
    
    return {
        averageSavings: Math.max(0, averageSavings), // Don't allow negative average savings for projections
        monthlyTrends
    };
  },

  addGoal: async (goal: Omit<Goal, 'id' | 'userId'>): Promise<Goal> => {
    await delay(500);
    const newGoal: Goal = {
      ...goal,
      id: `goal-${Date.now()}`,
      userId: 'user1'
    };
    mockGoals.push(newGoal);
    return newGoal;
  },

  addContributionToGoal: async (goalId: string, amount: number, accountId: string): Promise<{ok: boolean}> => {
    await delay(700);
    const goal = mockGoals.find(g => g.id === goalId);
    const account = mockAccounts.find(a => a.id === accountId);

    if (!goal || !account) {
      throw new Error("Meta ou conta não encontrada.");
    }
    
    if (account.balance < amount) {
      throw new Error("Saldo insuficiente na conta.");
    }

    goal.currentAmount += amount;
    account.balance -= amount;
    
    const newTx: Transaction = {
      id: `tx-goal-${Date.now()}`,
      accountId: accountId,
      postedAt: new Date(),
      amount: -amount,
      currency: 'BRL',
      description: `Contribuição para a meta: ${goal.name}`,
      merchant: 'Metas Financeiras',
      categoryId: 'cat10', // Investimentos/Metas
    };
    mockTransactions.push(newTx);

    // Check budget for the "Investimentos/Metas" category
    checkAndNotifyForBudgetThresholds(newTx.categoryId);

    return { ok: true };
  },

  getRecurringTransactions: async (): Promise<RecurringTransaction[]> => {
    await delay(400);
    return mockRecurringTransactions.map(rt => ({
      ...rt,
      category: mockCategories.find(c => c.id === rt.categoryId),
    })).sort((a,b) => a.nextDueDate.getTime() - b.nextDueDate.getTime());
  },
  
  addRecurringTransaction: async (item: Omit<RecurringTransaction, 'id' | 'nextDueDate' | 'category'>): Promise<RecurringTransaction> => {
    await delay(600);
    const newRec: RecurringTransaction = {
      ...item,
      id: `rec-${Date.now()}`,
      nextDueDate: item.startDate,
    };
    mockRecurringTransactions.push(newRec);
    // Process immediately in case start date is in the past
    processRecurringTransactions();
    return newRec;
  },

  importTransactions: async (rows: { date: string; amount: number; description: string, categoryId: string }[]): Promise<{ ok: boolean }> => {
    await delay(1000);
    const primaryAccount = mockAccounts.find(a => a.type === 'checking');
    if (!primaryAccount) {
      throw new Error('Nenhuma conta corrente encontrada para importar transações.');
    }
    
    const notifiedCategoriesInImport = new Set<string>();

    rows.forEach((row, index) => {
      const newTx: Transaction = {
        id: `imported-${Date.now()}-${index}`,
        accountId: primaryAccount.id,
        postedAt: new Date(row.date),
        amount: row.amount,
        currency: 'BRL',
        description: row.description,
        merchant: row.description.split(' ')[0],
        categoryId: row.categoryId,
        isSubscription: /spotify|netflix|prime|paramount|adobe/i.test(row.description)
      };
      mockTransactions.push(newTx);

      // Check budget for this transaction's category, but only notify once per category during this import
      if (newTx.amount < 0 && !notifiedCategoriesInImport.has(newTx.categoryId)) {
          const wasNotified = checkAndNotifyForBudgetThresholds(newTx.categoryId);
          if (wasNotified) {
              notifiedCategoriesInImport.add(newTx.categoryId);
          }
      }
    });

    return { ok: true };
  },
  
  saveBudgets: async (month: string, newLimits: Record<string, number>): Promise<{ ok: boolean }> => {
    await delay(800);
    Object.entries(newLimits).forEach(([categoryId, limit]) => {
      const existingBudget = mockBudgets.find(b => b.month === month && b.categoryId === categoryId);
      if (existingBudget) {
        if (limit > 0) {
          existingBudget.limit = limit;
        } else {
          // Remove budget if limit is 0 or less
          mockBudgets = mockBudgets.filter(b => b.id !== existingBudget.id);
        }
      } else if (limit > 0) {
        // Add new budget
        const newBudget: Budget = {
          id: `bud-${Date.now()}-${categoryId}`,
          userId: 'user1',
          month,
          categoryId,
          limit,
        };
        mockBudgets.push(newBudget);
      }
    });
    return { ok: true };
  },
};