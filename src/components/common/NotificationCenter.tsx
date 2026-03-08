'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

interface Notification {
  id: string;
  type: 'warning' | 'error' | 'success' | 'info';
  title: string;
  description: string;
  time: string;
  link?: string;
  read: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'warning',
    title: 'Fatura próxima do vencimento',
    description: 'Cartão Nubank vence em 3 dias — R$ 1.240,00',
    time: '2h atrás',
    link: '/credit-cards-management',
    read: false,
  },
  {
    id: '2',
    type: 'error',
    title: 'Orçamento excedido',
    description: 'Categoria Alimentação ultrapassou o limite mensal',
    time: '5h atrás',
    link: '/budgets',
    read: false,
  },
  {
    id: '3',
    type: 'success',
    title: 'Pagamento confirmado',
    description: 'Fatura Itaú paga com sucesso — R$ 890,50',
    time: '1d atrás',
    link: '/transactions-management',
    read: true,
  },
  {
    id: '4',
    type: 'info',
    title: 'Nova transação detectada',
    description: 'Compra de R$ 45,90 em Supermercado Extra',
    time: '1d atrás',
    link: '/transactions-management',
    read: true,
  },
];

const typeConfig = {
  warning: { icon: 'ExclamationTriangleIcon', color: 'text-warning', bg: 'bg-warning/10' },
  error: { icon: 'XCircleIcon', color: 'text-error', bg: 'bg-error/10' },
  success: { icon: 'CheckCircleIcon', color: 'text-success', bg: 'bg-success/10' },
  info: { icon: 'InformationCircleIcon', color: 'text-primary', bg: 'bg-primary/10' },
};

const NotificationCenter = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        ref={buttonRef}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
        aria-label={`Notificações${unreadCount > 0 ? `, ${unreadCount} não lidas` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Icon name="BellIcon" size={20} variant="outline" />
        {unreadCount > 0 && (
          <span
            className="absolute top-1 right-1 w-4 h-4 bg-error text-error-foreground text-[9px] font-caption font-medium rounded-full flex items-center justify-center leading-none"
            aria-hidden="true"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-80 bg-popover rounded-md shadow-brand-xl border border-border z-[150] overflow-hidden"
          role="dialog"
          aria-label="Centro de notificações"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="font-heading font-semibold text-base text-foreground">
              Notificações
            </h2>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1"
              >
                Marcar todas como lidas
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Icon name="BellSlashIcon" size={32} variant="outline" className="text-muted-foreground mb-2" />
                <p className="text-sm font-caption text-muted-foreground">Nenhuma notificação</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const config = typeConfig[notification.type];
                const content = (
                  <div
                    className={`flex gap-3 px-4 py-3 border-b border-border last:border-b-0 transition-colors duration-[250ms] hover:bg-muted cursor-pointer ${
                      !notification.read ? 'bg-primary/5' : ''
                    }`}
                    onClick={() => markRead(notification.id)}
                  >
                    <div className={`w-8 h-8 rounded-md ${config.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <Icon name={config.icon as any} size={16} variant="outline" className={config.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-caption font-medium leading-snug ${!notification.read ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-xs font-caption text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                        {notification.description}
                      </p>
                      <p className="text-[10px] font-caption text-muted-foreground mt-1">{notification.time}</p>
                    </div>
                  </div>
                );

                return notification.link ? (
                  <Link key={notification.id} href={notification.link} onClick={() => { markRead(notification.id); setIsOpen(false); }}>
                    {content}
                  </Link>
                ) : (
                  <div key={notification.id}>{content}</div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-border">
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="block text-center text-sm font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm py-1"
            >
              Ver todas as notificações
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;