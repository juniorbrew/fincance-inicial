'use client';

import { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';

interface CardFormData {
  name: string;
  bank: string;
  lastFour: string;
  network: string;
  limit: number;
  availableLimit: number;
  closingDay: number;
  dueDay: number;
}

interface EditCardData {
  id: string;
  name: string;
  bank: string;
  lastFour: string;
  network: string;
  limit: number;
  availableLimit: number;
  closingDay: number;
  dueDay: number;
}

interface AddCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (card: {
    name: string;
    bank: string;
    lastFour: string;
    network: string;
    limit: number;
    closingDay: number;
    dueDay: number;
  }) => void;
  onEdit?: (id: string, data: {
    name: string;
    bank: string;
    lastFour: string;
    network: string;
    creditLimit: number;
    availableLimit: number;
    closingDay: number;
    dueDay: number;
  }) => void;
  editCard?: EditCardData | null;
}

const EMPTY_FORM = {
  name: '',
  bank: '',
  lastFour: '',
  network: 'visa',
  limit: '',
  availableLimit: '',
  closingDay: '',
  dueDay: '',
};

export default function AddCardModal({ isOpen, onClose, onAdd, onEdit, editCard }: AddCardModalProps) {
  const isEditMode = !!editCard;

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (editCard) {
        setForm({
          name: editCard.name,
          bank: editCard.bank,
          lastFour: editCard.lastFour,
          network: editCard.network,
          limit: String(editCard.limit),
          availableLimit: String(editCard.availableLimit),
          closingDay: String(editCard.closingDay),
          dueDay: String(editCard.dueDay),
        });
      } else {
        setForm(EMPTY_FORM);
      }
      setErrors({});
    }
  }, [isOpen, editCard]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!form.bank.trim()) newErrors.bank = 'Banco é obrigatório';
    if (!form.lastFour || form.lastFour.length !== 4) newErrors.lastFour = '4 dígitos obrigatórios';
    if (!form.limit || isNaN(Number(form.limit)) || Number(form.limit) < 0) newErrors.limit = 'Limite inválido (não negativo)';
    if (isEditMode && (form.availableLimit === '' || isNaN(Number(form.availableLimit)) || Number(form.availableLimit) < 0)) {
      newErrors.availableLimit = 'Limite disponível inválido (não negativo)';
    }
    if (!form.closingDay || Number(form.closingDay) < 1 || Number(form.closingDay) > 31) newErrors.closingDay = 'Dia inválido (1-31)';
    if (!form.dueDay || Number(form.dueDay) < 1 || Number(form.dueDay) > 31) newErrors.dueDay = 'Dia inválido (1-31)';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditMode && editCard && onEdit) {
      onEdit(editCard.id, {
        name: form.name,
        bank: form.bank,
        lastFour: form.lastFour,
        network: form.network,
        creditLimit: Number(form.limit),
        availableLimit: Number(form.availableLimit),
        closingDay: Number(form.closingDay),
        dueDay: Number(form.dueDay),
      });
    } else {
      onAdd({
        name: form.name,
        bank: form.bank,
        lastFour: form.lastFour,
        network: form.network,
        limit: Number(form.limit),
        closingDay: Number(form.closingDay),
        dueDay: Number(form.dueDay),
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={isEditMode ? 'Editar cartão' : 'Adicionar cartão'}>
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-card rounded-xl shadow-brand-xl border border-border w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-heading font-semibold text-lg text-foreground">
            {isEditMode ? 'Editar Cartão' : 'Adicionar Cartão'}
          </h2>
          <button onClick={onClose} className="btn-icon" aria-label="Fechar">
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Nome do Cartão</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Ex: Nubank Roxinho"
                className="input-field"
              />
              {errors.name && <p className="text-xs text-error mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Banco</label>
              <input
                type="text"
                value={form.bank}
                onChange={e => setForm(p => ({ ...p, bank: e.target.value }))}
                placeholder="Ex: Nubank"
                className="input-field"
              />
              {errors.bank && <p className="text-xs text-error mt-1">{errors.bank}</p>}
            </div>
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Últimos 4 dígitos</label>
              <input
                type="text"
                value={form.lastFour}
                onChange={e => setForm(p => ({ ...p, lastFour: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                placeholder="0000"
                maxLength={4}
                className="input-field"
              />
              {errors.lastFour && <p className="text-xs text-error mt-1">{errors.lastFour}</p>}
            </div>
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Bandeira</label>
              <select
                value={form.network}
                onChange={e => setForm(p => ({ ...p, network: e.target.value }))}
                className="input-field"
              >
                <option value="visa">Visa</option>
                <option value="mastercard">Mastercard</option>
                <option value="elo">Elo</option>
                <option value="amex">Amex</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Limite Total (R$)</label>
              <input
                type="number"
                value={form.limit}
                onChange={e => setForm(p => ({ ...p, limit: e.target.value }))}
                placeholder="5000"
                min={0}
                className="input-field"
              />
              {errors.limit && <p className="text-xs text-error mt-1">{errors.limit}</p>}
            </div>
            {isEditMode && (
              <div>
                <label className="block text-xs font-caption font-medium text-foreground mb-1">Limite Disponível (R$)</label>
                <input
                  type="number"
                  value={form.availableLimit}
                  onChange={e => setForm(p => ({ ...p, availableLimit: e.target.value }))}
                  placeholder="5000"
                  min={0}
                  className="input-field"
                />
                {errors.availableLimit && <p className="text-xs text-error mt-1">{errors.availableLimit}</p>}
              </div>
            )}
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Dia de Fechamento</label>
              <input
                type="number"
                value={form.closingDay}
                onChange={e => setForm(p => ({ ...p, closingDay: e.target.value }))}
                placeholder="15"
                min={1}
                max={31}
                className="input-field"
              />
              {errors.closingDay && <p className="text-xs text-error mt-1">{errors.closingDay}</p>}
            </div>
            <div>
              <label className="block text-xs font-caption font-medium text-foreground mb-1">Dia de Vencimento</label>
              <input
                type="number"
                value={form.dueDay}
                onChange={e => setForm(p => ({ ...p, dueDay: e.target.value }))}
                placeholder="22"
                min={1}
                max={31}
                className="input-field"
              />
              {errors.dueDay && <p className="text-xs text-error mt-1">{errors.dueDay}</p>}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
            >
              {isEditMode ? 'Salvar Alterações' : 'Adicionar Cartão'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}