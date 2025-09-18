export interface User {
  id: string;
  email: string;
  name?: string | null;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  institution: string;
  type: string;
  currency: string;
  balance: number;
}

export interface Transaction {
  id:string;
  accountId: string;
  postedAt: Date;
  amount: number;
  currency: string;
  description: string;
  merchant?: string | null;
  categoryId?: string | null;
  isTransfer?: boolean;
  isSubscription?: boolean;
  isRecurring?: boolean;
  notes?: string | null;
  account?: Account;
  category?: Category;
}

export interface Category {
  id: string;
  userId?: string | null;
  name: string;
  icon?: string | null;
  isSystem?: boolean;
  color?: string;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId?: string | null;
  month: string; // YYYY-MM
  limit: number;
  category?: Category;
}

export type GoalCategory = 'Viagem' | 'Automóvel' | 'Casa' | 'Educação' | 'Emergência' | 'Outro';

export interface Goal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  targetDate?: Date | null;
  currentAmount: number;
  category: GoalCategory;
  monthlyContribution: number;
  startDate: Date;
}

export interface RecurringTransaction {
  id: string;
  accountId: string;
  description: string;
  amount: number;
  categoryId: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: Date;
  nextDueDate: Date;
  category?: Category;
}