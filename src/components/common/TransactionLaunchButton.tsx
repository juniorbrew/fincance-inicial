'use client';

import { useState, useEffect, useRef } from 'react';
import Icon from '@/components/ui/AppIcon';

export type LaunchMode = 'ask' | 'manual' | 'ai';

const STORAGE_KEY = 'transaction_launch_mode';

export function getLaunchMode(): LaunchMode {
  if (typeof window === 'undefined') return 'ask';
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'manual' || stored === 'ai' || stored === 'ask') return stored;
  return 'ask';
}

export function setLaunchMode(mode: LaunchMode) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, mode);
}

interface TransactionLaunchButtonProps {
  onManual: () => void;
  onAI: () => void;
  className?: string;
  compact?: boolean;
  /** Optional: pass the Supabase-loaded preference to override localStorage */
  initialMode?: LaunchMode;
}

export default function TransactionLaunchButton({
  onManual,
  onAI,
  className = '',
  compact = false,
  initialMode,
}: TransactionLaunchButtonProps) {
  const [mode, setMode] = useState<LaunchMode>('ask');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // If caller provides initialMode (from Supabase), use it and sync to localStorage
    if (initialMode) {
      setMode(initialMode);
      setLaunchMode(initialMode);
    } else {
      // Fallback to localStorage
      setMode(getLaunchMode());
    }
  }, [initialMode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMainClick = () => {
    if (mode === 'manual') {
      onManual();
    } else if (mode === 'ai') {
      onAI();
    } else {
      // ask — open dropdown
      setDropdownOpen((v) => !v);
    }
  };

  const handleManual = () => {
    setDropdownOpen(false);
    onManual();
  };

  const handleAI = () => {
    setDropdownOpen(false);
    onAI();
  };

  const mainLabel = mode === 'manual' ? 'Nova Transação' : mode === 'ai' ? 'Lançar com IA' : 'Nova Transação';
  const mainIcon = mode === 'ai' ? 'SparklesIcon' : 'PlusIcon';

  return (
    <div ref={dropdownRef} className={`relative flex items-center ${className}`}>
      {/* Main button */}
      <button
        onClick={handleMainClick}
        className={`flex items-center gap-2 bg-primary text-primary-foreground rounded-l-lg text-sm font-caption font-medium transition-all duration-[250ms] hover:-translate-y-px active:scale-[0.97] min-h-[44px] ${
          compact ? 'px-3 py-2.5' : 'px-4 py-2.5'
        }`}
        aria-label={mainLabel}
      >
        <Icon name={mainIcon as any} size={16} variant="outline" />
        {!compact && <span>{mainLabel}</span>}
        {compact && <span className="hidden sm:inline">{mainLabel}</span>}
      </button>

      {/* Chevron dropdown trigger */}
      <button
        onClick={() => setDropdownOpen((v) => !v)}
        className="flex items-center justify-center w-9 min-h-[44px] bg-primary/90 hover:bg-primary text-primary-foreground rounded-r-lg border-l border-primary-foreground/20 transition-all duration-[250ms] active:scale-[0.97]"
        aria-label="Escolher modo de lançamento"
        aria-expanded={dropdownOpen}
      >
        <Icon name="ChevronDownIcon" size={14} variant="outline" />
      </button>

      {/* Dropdown */}
      {dropdownOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-52 bg-card border border-border rounded-xl shadow-brand-xl z-[100] overflow-hidden">
          <div className="px-3 py-2 border-b border-border">
            <p className="text-[10px] font-caption text-muted-foreground uppercase tracking-wide">Modo de lançamento</p>
          </div>
          <button
            onClick={handleManual}
            className="w-full flex items-center gap-3 px-3 py-3 text-sm font-caption text-foreground hover:bg-muted transition-all duration-[200ms] text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Icon name="PencilSquareIcon" size={16} variant="outline" className="text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Lançamento Manual</p>
              <p className="text-[11px] text-muted-foreground">Formulário completo</p>
            </div>
          </button>
          <button
            onClick={handleAI}
            className="w-full flex items-center gap-3 px-3 py-3 text-sm font-caption text-foreground hover:bg-muted transition-all duration-[200ms] text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Icon name="SparklesIcon" size={16} variant="outline" className="text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Lançar com IA</p>
              <p className="text-[11px] text-muted-foreground">Assistente interpreta e preenche</p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
