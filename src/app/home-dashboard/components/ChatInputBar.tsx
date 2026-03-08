'use client';

import React, { useState, useRef } from 'react';
import Icon from '@/components/ui/AppIcon';

interface ChatInputBarProps {
  onOpenChat: (message?: string) => void;
}

const suggestedPrompts = [
  'Gastei R$50 no mercado',
  'Paguei R$120 de gasolina',
  'Recebi salário R$5.000',
  'Comprei R$89 na farmácia',
];

const ChatInputBar: React.FC<ChatInputBarProps> = ({ onOpenChat }) => {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenChat(inputValue || undefined);
    setInputValue('');
  };

  const handleSuggestion = (prompt: string) => {
    onOpenChat(prompt);
  };

  return (
    <div className="bg-card rounded-xl border-2 border-primary/30 shadow-brand-md hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon name="SparklesIcon" size={16} variant="outline" className="text-primary" />
        </div>
        <div>
          <p className="text-sm font-caption font-semibold text-foreground">Assistente Financeiro IA</p>
          <p className="text-xs font-caption text-muted-foreground">Digite uma transação em linguagem natural</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <span className="w-2 h-2 bg-success rounded-full animate-pulse" aria-hidden="true" />
          <span className="text-xs font-caption text-success">Online</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ex: Gastei R$45 no almoço hoje..."
          className="flex-1 bg-muted text-foreground placeholder:text-muted-foreground text-sm font-body rounded-lg px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-all duration-[250ms]"
          aria-label="Digite uma transação para o assistente"
        />
        <button
          type="submit"
          className="w-12 h-12 rounded-lg bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 transition-all duration-[250ms] hover:-translate-y-px active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Enviar para o assistente"
        >
          <Icon name="PaperAirplaneIcon" size={18} variant="solid" />
        </button>
      </form>

      <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
        {suggestedPrompts.map((prompt) => (
          <button
            key={prompt}
            onClick={() => handleSuggestion(prompt)}
            className="flex-shrink-0 text-xs font-caption text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full transition-all duration-[250ms] active:scale-[0.97] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ChatInputBar;