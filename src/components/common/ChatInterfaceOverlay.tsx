'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/AppIcon';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatInterfaceOverlayProps {
  isOpen?: boolean;
  onClose?: () => void;
  initialMessage?: string;
}

const suggestedPrompts = [
  'Qual é meu saldo atual?',
  'Adicionar transação de R$ 50 no mercado',
  'Mostrar gastos desta semana',
  'Quando vence minha fatura do Nubank?',
];

const ChatInterfaceOverlay = ({
  isOpen = false,
  onClose,
  initialMessage = '',
}: ChatInterfaceOverlayProps) => {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Olá! Sou seu assistente financeiro. Como posso ajudar você hoje? Posso registrar transações, analisar seus gastos ou responder dúvidas sobre suas finanças.',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState(initialMessage);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const simulateResponse = (userMessage: string) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const lower = userMessage.toLowerCase();
      let response = 'Entendido! Estou processando sua solicitação.';
      let navigate: string | null = null;

      if (lower.includes('transação') || lower.includes('mercado') || lower.includes('compra')) {
        response = 'Transação registrada com sucesso! Redirecionando para o gerenciamento de transações.';
        navigate = '/transactions-management';
      } else if (lower.includes('cartão') || lower.includes('fatura') || lower.includes('nubank')) {
        response = 'Vou mostrar os detalhes dos seus cartões e faturas.';
        navigate = '/credit-cards-management';
      } else if (lower.includes('saldo') || lower.includes('gastos') || lower.includes('resumo')) {
        response = 'Aqui está um resumo das suas finanças: Saldo disponível R$ 3.240,00. Gastos este mês R$ 2.180,50. Você está dentro do orçamento planejado!';
      } else if (lower.includes('orçamento') || lower.includes('meta')) {
        response = 'Seus orçamentos estão configurados. Alimentação: 78% utilizado. Transporte: 45% utilizado. Lazer: 92% utilizado — atenção!';
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: response,
          timestamp: new Date(),
        },
      ]);

      if (navigate) {
        setTimeout(() => {
          onClose?.();
          router.push(navigate!);
        }, 1500);
      }
    }, 1200 + Math.random() * 800);
  };

  const handleSend = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      },
    ]);
    setInputValue('');
    simulateResponse(trimmed);
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setInputValue(prompt);
    inputRef.current?.focus();
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Assistente financeiro"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-foreground/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Chat Panel */}
      <div
        ref={overlayRef}
        className="relative w-full sm:max-w-lg bg-card rounded-t-xl sm:rounded-xl shadow-brand-xl border border-border flex flex-col overflow-hidden"
        style={{ height: 'min(600px, 90vh)', marginTop: '8vh' }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Icon name="SparklesIcon" size={18} variant="outline" className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-heading font-semibold text-base text-foreground leading-tight">
              Assistente Financeiro
            </h2>
            <p className="text-xs font-caption text-success flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-success rounded-full inline-block" aria-hidden="true" />
              Online
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
            aria-label="Fechar assistente"
          >
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-2 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {message.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                  <Icon name="SparklesIcon" size={14} variant="outline" className="text-primary" />
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-xl px-3 py-2 ${
                  message.role === 'user' ?'bg-primary text-primary-foreground rounded-tr-sm' :'bg-muted text-foreground rounded-tl-sm'
                }`}
              >
                <p className="text-sm font-body leading-relaxed">{message.content}</p>
                <p className={`text-[10px] font-caption mt-1 ${message.role === 'user' ? 'text-primary-foreground/70 text-right' : 'text-muted-foreground'}`}>
                  {formatTime(message.timestamp)}
                </p>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex gap-2 items-end">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Icon name="SparklesIcon" size={14} variant="outline" className="text-primary" />
              </div>
              <div className="bg-muted rounded-xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center" aria-label="Assistente digitando">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto flex-shrink-0 scrollbar-hide">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSuggestedPrompt(prompt)}
                className="flex-shrink-0 text-xs font-caption text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full transition-all duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="px-4 py-3 border-t border-border bg-card flex-shrink-0">
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Digite sua mensagem..."
                rows={1}
                className="w-full resize-none bg-muted text-foreground placeholder:text-muted-foreground text-sm font-body rounded-xl px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-all duration-[250ms] max-h-32 overflow-y-auto"
                style={{ minHeight: '48px' }}
                aria-label="Mensagem para o assistente"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || isTyping}
              className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] hover:-translate-y-px active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="Enviar mensagem"
            >
              <Icon name="PaperAirplaneIcon" size={18} variant="solid" />
            </button>
          </div>
          <p className="text-[10px] font-caption text-muted-foreground mt-2 text-center">
            Pressione Enter para enviar · Shift+Enter para nova linha
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatInterfaceOverlay;