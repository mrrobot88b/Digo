import { GoogleGenAI, type Chat, type GenerateContentResponse, Type } from "@google/genai";
import type { Account, Category, Transaction, Goal } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY for Gemini is not set. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export async function summarizeSpending(month: string, totals: Record<string, number>): Promise<string> {
    if (!API_KEY) {
        const bullets = Object.entries(totals)
            .filter(([, amt]) => amt < 0)
            .sort((a, b) => a[1] - b[1])
            .slice(0, 3)
            .map(([cat, amt]) => `- ${cat}: ${Math.abs(amt).toFixed(2)} BRL`)
            .join('\n');
        return `**Resumo de ${month} (Modo Offline)** ✨\n\nOlá! Parece que você está indo bem. Seus maiores gastos este mês foram em:\n${bullets}\n\n**Dicas rápidas:**\n1. Tente planejar suas refeições para economizar em Alimentação.\n2. Veja se consegue combinar viagens para reduzir custos de Transporte.\n\nContinue assim!`;
    }

    const spendingData = Object.entries(totals)
        .filter(([, amount]) => amount < 0)
        .map(([category, amount]) => ({ categoria: category, valor: Math.abs(amount) }));

    const prompt = `
    Você é um planejador financeiro IA, amigável e motivacional. Seu nome é MagIA.
    Analise os seguintes dados de gastos de um usuário para o mês de ${month} (valores em BRL).

    Dados de Gastos:
    ${JSON.stringify(spendingData, null, 2)}

    Sua tarefa é criar um resumo conciso, visualmente agradável e útil em português do Brasil. Siga EXATAMENTE este formato:
    1. Crie um título curto e positivo com um emoji. Ex: "Seu Resumo de ${month}! 🚀"
    2. Escreva uma frase de abertura curta e encorajadora.
    3. Liste os 3 principais gastos com emojis relevantes, no formato: "- 🍔 Alimentação: [valor]".
    4. Ofereça duas dicas personalizadas, inteligentes e práticas para economizar com base nos maiores gastos. Comece cada dica com "💡 **Dica 1:**" e "💡 **Dica 2:**".
    5. Termine com uma frase curta e motivacional.
    6. Use quebras de linha (\\n) para separar as seções. NÃO use markdown para títulos (hashes #). Use **negrito** para destacar.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return "🤖 Desculpe, não consegui gerar o resumo de IA agora. Por favor, verifique sua conexão ou tente mais tarde.";
    }
}

export interface GoalPrediction {
  goalName: string;
  insight: string;
}
export interface GoalAnalysis {
  trendSummary: string;
  predictions: GoalPrediction[];
  conclusion: string;
}

export async function generateGoalPredictions(
    goals: Goal[],
    trend: { averageSavings: number; monthlyTrends: { month: string; saved: number }[] }
): Promise<GoalAnalysis> {
    if (!API_KEY) {
        return {
            trendSummary: `Sua média de economia mensal é de ${trend.averageSavings.toFixed(2)} BRL.`,
            predictions: goals.map(g => ({
                goalName: g.name,
                insight: 'Ative o modo online para uma análise detalhada da sua meta.'
            })),
            conclusion: 'Continue economizando para alcançar seus objetivos.'
        };
    }

    const goalPredictionSchema = {
      type: Type.OBJECT,
      properties: {
        goalName: { 
          type: Type.STRING,
          description: "O nome exato da meta, conforme fornecido nos dados."
        },
        insight: { 
          type: Type.STRING, 
          description: "Um insight curto (1-2 frases), prático e motivacional sobre o progresso desta meta específica, comparando a economia real com a planejada. Ex: 'Sua economia real está superando seu planejamento. Continue assim e você viajará muito antes do esperado!'"
        },
      },
      required: ["goalName", "insight"],
    };

    const prompt = `
    Você é MagIA, um planejador financeiro IA especialista em análise preditiva.
    Sua tarefa é analisar os dados de metas e a tendência de economia mensal de um usuário para fornecer insights.
    Seja motivacional, claro e acionável. Use português do Brasil. Responda APENAS com o objeto JSON.

    ## Dados do Usuário
    - **Média de Economia Mensal Real:** ${trend.averageSavings.toFixed(2)} BRL
    - **Metas Atuais:**
      ${goals.map(g => `  - Nome: ${g.name}, Meta: ${g.targetAmount.toFixed(2)} BRL, Atual: ${g.currentAmount.toFixed(2)} BRL, Contribuição Mensal Planejada: ${g.monthlyContribution.toFixed(2)} BRL`).join('\n')}

    ## Sua Tarefa
    Crie um objeto JSON com a seguinte estrutura:
    1.  **trendSummary**: Analise a média de economia. Diga se o usuário está consistente. Se a média for 0, seja encorajador e sugira começar a poupar. (1-2 frases).
    2.  **predictions**: Um array. Para CADA meta listada, crie um objeto com 'goalName' e 'insight'. O 'insight' deve comparar a economia real com a planejada para aquela meta específica e dar um conselho.
    3.  **conclusion**: Uma frase final curta e motivacional.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                 responseMimeType: "application/json",
                 responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        trendSummary: { type: Type.STRING },
                        predictions: { type: Type.ARRAY, items: goalPredictionSchema },
                        conclusion: { type: Type.STRING },
                    },
                    required: ["trendSummary", "predictions", "conclusion"],
                },
            }
        });
        
        const jsonStr = response.text.trim();
        return JSON.parse(jsonStr) as GoalAnalysis;
    } catch (error) {
        console.error("Error calling Gemini API for goal prediction:", error);
        return {
            trendSummary: "🤖 Desculpe, não consegui gerar a análise preditiva agora.",
            predictions: [],
            conclusion: "Por favor, verifique sua conexão ou tente mais tarde."
        };
    }
}

interface CategorizedTransaction {
    originalIndex: number;
    categoryId: string;
}

export async function categorizeTransactions(transactions: { description: string }[], categories: Category[]): Promise<CategorizedTransaction[]> {
    if (!API_KEY) {
        // Fallback for offline mode: try to guess based on keywords
        return transactions.map((t, index) => {
            const desc = t.description.toLowerCase();
            const foundCat = categories.find(c => desc.includes(c.name.toLowerCase().substring(0, 5)));
            return { originalIndex: index, categoryId: foundCat?.id || 'cat9' }; // Default to 'Outros'
        });
    }

    const prompt = `
        Você é um assistente de categorização financeira. Dada uma lista de descrições de transações e uma lista de categorias disponíveis,
        atribua a categoryId mais apropriada para cada transação. Responda apenas com o JSON.

        Categorias disponíveis:
        ${JSON.stringify(categories.map(c => ({ id: c.id, name: c.name })), null, 2)}

        Transações para categorizar:
        ${JSON.stringify(transactions.map((t, i) => ({ index: i, description: t.description })), null, 2)}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            originalIndex: { type: Type.INTEGER },
                            categoryId: { type: Type.STRING },
                        },
                        required: ["originalIndex", "categoryId"]
                    },
                },
            },
        });
        
        const jsonStr = response.text.trim();
        return JSON.parse(jsonStr) as CategorizedTransaction[];

    } catch (error) {
        console.error("Error calling Gemini API for categorization:", error);
        throw new Error("Falha ao categorizar transações com IA.");
    }
}


export function startChat(accounts: Account[], transactions: Transaction[]): Chat | null {
    if (!API_KEY) {
        return null;
    }

    const financialContext = `
      ## Contexto Financeiro do Usuário (em BRL)
      Data de hoje: ${new Date().toLocaleDateString('pt-BR')}

      ### Contas
      ${accounts.map(a => `- ${a.name}: ${a.balance.toFixed(2)}`).join('\n')}
      Patrimônio líquido: ${accounts.reduce((sum, a) => sum + a.balance, 0).toFixed(2)}

      ### Últimas 10 Transações
      ${transactions.slice(0, 10).map(t => `- ${t.postedAt.toLocaleDateString('pt-BR')}: ${t.description} (${t.amount.toFixed(2)})`).join('\n')}
    `;

    const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: `
            Você é MagIA, um assistente financeiro amigável, inteligente e motivacional para um usuário no Brasil.
            Sua comunicação deve ser em português do Brasil. Seja conciso e direto.
            Use os dados de contexto fornecidos para responder às perguntas do usuário de forma precisa.
            NÃO invente informações. Se você não sabe a resposta, diga "Não tenho informações sobre isso no momento."
            Comece sua primeira mensagem com "Olá! Sou MagIA, sua assistente financeira pessoal. Como posso ajudar hoje?".

            ${financialContext}
            `,
        },
    });

    return chat;
}