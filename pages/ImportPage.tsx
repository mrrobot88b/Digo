import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { categorizeTransactions } from '../services/geminiService';
import Card from '../components/Card';
import { LoadingSpinner, ImportIcon } from '../components/Icons';
import type { Category } from '../types';
import { formatBRL } from '../utils/helpers';

type ImportStatus = { type: 'info' | 'success' | 'error'; message: string };
type ParsedRow = { date: string; amount: number; description: string; };
type ReviewRow = ParsedRow & { categoryId: string; };

const ImportPage: React.FC = () => {
    const [csv, setCsv] = useState('date,amount,description\n2024-07-25,-150.00,Curso Online de React\n2024-07-28,-45.50,Farmácia Droga Raia\n2024-07-30,-75.00,Jantar com amigos');
    const [status, setStatus] = useState<ImportStatus | null>(null);
    const [processing, setProcessing] = useState<boolean>(false);
    const [step, setStep] = useState<'upload' | 'review'>('upload');
    
    const [reviewRows, setReviewRows] = useState<ReviewRow[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        api.getCategories().then(setCategories);
    }, []);

    const parseCsv = (): ParsedRow[] => {
        const lines = csv.split(/\r?\n/);
        const header = lines[0].split(',').map(h => h.trim());
        if (header[0] !== 'date' || header[1] !== 'amount' || header[2] !== 'description') {
            throw new Error('Cabeçalho do CSV inválido. Use: date,amount,description');
        }

        const rows = lines.slice(1).filter(Boolean).map(line => {
            const [date, amount, description] = line.split(',');
            if (!date || !amount || !description) throw new Error(`Linha inválida: "${line}"`);
            const parsedAmount = Number(amount);
            if (isNaN(parsedAmount)) throw new Error(`Valor inválido: "${line}"`);
            return { date, amount: parsedAmount, description };
        });

        if (rows.length === 0) throw new Error("Nenhuma linha de dados para importar.");
        return rows;
    }

    async function handleAnalyze() {
        setProcessing(true);
        setStatus({ type: 'info', message: 'Analisando transações com IA...' });
        try {
            const parsedRows = parseCsv();
            const descriptions = parsedRows.map(r => ({ description: r.description }));
            
            const categorizedResult = await categorizeTransactions(descriptions, categories);

            const rowsForReview = parsedRows.map((row, index) => {
                const result = categorizedResult.find(r => r.originalIndex === index);
                return { ...row, categoryId: result?.categoryId || 'cat9' }; // Default 'Outros'
            });

            setReviewRows(rowsForReview);
            setStep('review');
            setStatus(null);
        } catch (e: any) {
            setStatus({ type: 'error', message: 'Erro: ' + e.message });
        } finally {
            setProcessing(false);
        }
    }

    async function handleConfirmImport() {
        setProcessing(true);
        setStatus({ type: 'info', message: 'Importando transações...' });
        try {
            await api.importTransactions(reviewRows);
            setStatus({ type: 'success', message: `${reviewRows.length} transações importadas com sucesso!` });
            setStep('upload');
            setReviewRows([]);
        } catch(e: any) {
            setStatus({ type: 'error', message: 'Erro: ' + e.message });
        } finally {
            setProcessing(false);
        }
    }
    
    const handleCategoryChange = (index: number, newCategoryId: string) => {
        const updatedRows = [...reviewRows];
        updatedRows[index].categoryId = newCategoryId;
        setReviewRows(updatedRows);
    };

    const statusClasses = { info: 'text-primary-400', success: 'text-secondary-400', error: 'text-red-500' };

    return (
        <Card>
            {step === 'upload' && (
                <div className="max-w-2xl mx-auto text-center">
                    <ImportIcon className="mx-auto h-12 w-12 text-primary-400" />
                    <h1 className="text-3xl font-bold text-slate-100 mt-2">Importar Transações</h1>
                    <p className="text-slate-400 mt-2 mb-6">Cole seus dados no formato CSV. As colunas devem ser: <code>date,amount,description</code></p>
                    <textarea
                        className="w-full h-60 p-4 font-mono text-sm text-slate-200 bg-slate-800/80 border border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-400 focus:border-primary-400 transition"
                        value={csv}
                        onChange={e => setCsv(e.target.value)}
                        placeholder="date,amount,description..."
                    />
                    <div className="mt-6">
                        <button onClick={handleAnalyze} disabled={processing} className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 text-base font-semibold text-white bg-primary-600 rounded-lg shadow-md hover:bg-primary-700 disabled:bg-primary-300 transition-colors">
                            {processing && <LoadingSpinner />} {processing ? 'Analisando...' : 'Analisar com IA'}
                        </button>
                    </div>
                </div>
            )}

            {step === 'review' && (
                <div>
                    <h1 className="text-3xl font-bold text-slate-100 mb-2">Revisar Transações</h1>
                    <p className="text-slate-400 mb-6">A MagIA sugeriu categorias para suas transações. Revise e confirme a importação.</p>
                    <div className="overflow-x-auto rounded-lg border border-slate-700">
                         <table className="w-full text-sm">
                            <thead className="bg-slate-700/80 text-left text-slate-300">
                                <tr>
                                    <th className="p-3">Data</th><th className="p-3">Descrição</th><th className="p-3">Valor</th><th className="p-3">Categoria (Sugestão da IA)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reviewRows.map((row, index) => (
                                    <tr key={index} className="border-t border-slate-700">
                                        <td className="p-3">{row.date}</td>
                                        <td className="p-3 font-medium text-slate-300">{row.description}</td>
                                        <td className="p-3 font-mono">{formatBRL(row.amount)}</td>
                                        <td className="p-3">
                                            <select value={row.categoryId} onChange={(e) => handleCategoryChange(index, e.target.value)} className="w-full p-2 border border-slate-600 rounded-md bg-slate-700 text-slate-200 focus:ring-2 focus:ring-primary-400">
                                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-6 flex flex-col sm:flex-row gap-4">
                        <button onClick={handleConfirmImport} disabled={processing} className="inline-flex items-center justify-center px-8 py-3 font-semibold text-white bg-secondary-600 rounded-lg shadow-md hover:bg-secondary-700 disabled:bg-secondary-300 transition-colors">
                            {processing && <LoadingSpinner />} {processing ? 'Importando...' : 'Confirmar e Importar'}
                        </button>
                         <button onClick={() => setStep('upload')} disabled={processing} className="px-8 py-3 font-semibold text-slate-300 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
                           Cancelar
                        </button>
                    </div>
                </div>
            )}
            
            {status && (
                <p className={`mt-4 text-center text-sm font-medium ${statusClasses[status.type]}`}>
                    {status.message}
                </p>
            )}
        </Card>
    );
};

export default ImportPage;