import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { MonarchIcon, LoadingSpinner } from './Icons';
import { api } from '../services/api';
import { startChat } from '../services/geminiService';
import type { Chat } from '@google/genai';
import { classNames } from '../utils/helpers';

interface AIChatProps {
  isOpen: boolean;
  onClose: () => void;
}

type Message = {
  sender: 'user' | 'ai';
  text: string;
};

const AIChat: React.FC<AIChatProps> = ({ isOpen, onClose }) => {
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initChat = async () => {
      if (isOpen) {
        setIsLoading(true);
        setMessages([]);
        try {
          const [accounts, transactions] = await Promise.all([api.getAccounts(), api.getTransactions()]);
          const chatSession = startChat(accounts, transactions);
          setChat(chatSession);

          if (chatSession) {
            const response = await chatSession.sendMessage({ message: "Inicie a conversa" });
            setMessages([{ sender: 'ai', text: response.text }]);
          } else {
             setMessages([{ sender: 'ai', text: "Olá! O modo de Chat IA está offline. Verifique sua chave de API." }]);
          }
        } catch (error) {
          console.error("Failed to initialize chat:", error);
          setMessages([{ sender: 'ai', text: "Desculpe, ocorreu um erro ao iniciar o chat." }]);
        } finally {
          setIsLoading(false);
        }
      }
    };
    initChat();
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chat) return;

    const userMessage: Message = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
        const response = await chat.sendMessage({ message: input });
        const aiMessage: Message = { sender: 'ai', text: response.text };
        setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: Message = { sender: 'ai', text: "Desculpe, não consegui processar sua mensagem. Tente novamente." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4">
      <div 
        className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden"
        aria-modal="true"
        role="dialog"
      >
        <header className="p-4 border-b border-slate-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <MonarchIcon className="h-7 w-7" />
            <h2 className="text-xl font-bold text-slate-100">Converse com MagIA</h2>
          </div>
          <button onClick={onClose} className="text-2xl font-bold text-slate-400 hover:text-slate-100">&times;</button>
        </header>
        
        <div className="flex-grow p-4 overflow-y-auto space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={classNames('flex gap-3', msg.sender === 'user' ? 'justify-end' : '')}>
              {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-primary-600 flex-shrink-0"></div>}
              <div className={classNames(
                'p-3 rounded-lg max-w-sm whitespace-pre-wrap', 
                msg.sender === 'user' ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-200'
              )}>
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && messages.length > 0 && (
             <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-600 flex-shrink-0"></div>
                <div className="p-3 rounded-lg bg-slate-700 text-slate-200">
                    <div className="flex items-center">
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s] mx-1"></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    </div>
                </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <footer className="p-4 border-t border-slate-700 flex-shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ex: Quanto gastei com alimentação este mês?"
              className="flex-grow p-3 border border-slate-600 rounded-lg bg-slate-800 text-slate-200 focus:ring-2 focus:ring-primary-400 focus:outline-none"
              disabled={isLoading || !chat}
            />
            <button type="submit" disabled={isLoading || !input.trim() || !chat} className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 disabled:bg-primary-300 transition-colors">
              Enviar
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
};

export default AIChat;