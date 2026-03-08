'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import Icon from '@/components/ui/AppIcon';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      setSuccess(true);
    } catch (err: any) {
      if (err.message?.includes('rate limit') || err.status === 429) {
        setError('Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.');
      } else {
        setError(err.message || 'Erro ao enviar e-mail de recuperação. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-4 shadow-brand-md">
            <svg width="28" height="28" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 2L3 6V16H7V11H11V16H15V6L9 2Z" fill="white" />
              <circle cx="9" cy="8.5" r="1.5" fill="white" fillOpacity="0.7" />
            </svg>
          </div>
          <h1 className="font-heading font-bold text-2xl text-foreground">FinanceOS</h1>
          <p className="text-sm font-caption text-muted-foreground mt-1">Gerencie suas finanças com inteligência</p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-brand-md p-8">
          {!success ? (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon name="LockClosedIcon" size={20} variant="outline" className="text-primary" />
                </div>
                <div>
                  <h2 className="font-heading font-semibold text-xl text-foreground">Recuperar senha</h2>
                  <p className="text-xs font-caption text-muted-foreground">Enviaremos um link para seu e-mail</p>
                </div>
              </div>

              <p className="text-sm font-caption text-muted-foreground mb-6">
                Digite o e-mail associado à sua conta e enviaremos um link para redefinir sua senha. O link expira em 1 hora.
              </p>

              {error && (
                <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-caption text-muted-foreground mb-1.5">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    required
                    autoComplete="email"
                    className="input-field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full min-h-[48px]"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Icon name="EnvelopeIcon" size={16} variant="outline" />
                      Enviar link de recuperação
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 p-3 bg-muted/50 border border-border rounded-lg">
                <p className="text-xs font-caption text-muted-foreground">
                  <span className="font-medium text-foreground">💡 Dica:</span> Verifique também sua pasta de spam caso não receba o e-mail em alguns minutos.
                </p>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                <Icon name="CheckCircleIcon" size={32} variant="outline" className="text-success" />
              </div>
              <h2 className="font-heading font-semibold text-xl text-foreground mb-2">E-mail enviado!</h2>
              <p className="text-sm font-caption text-muted-foreground mb-2">
                Enviamos um link de recuperação para:
              </p>
              <p className="text-sm font-caption font-semibold text-foreground mb-4">{email}</p>
              <p className="text-xs font-caption text-muted-foreground mb-6">
                O link expira em <span className="font-medium text-foreground">1 hora</span>. Verifique sua caixa de entrada e pasta de spam.
              </p>
              <button
                onClick={() => { setSuccess(false); setEmail(''); }}
                className="text-sm font-caption text-primary hover:text-primary/80 transition-colors underline"
              >
                Tentar com outro e-mail
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-4 mt-6 pt-6 border-t border-border">
            <Link
              href="/login"
              className="text-sm font-caption text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            >
              <Icon name="ArrowLeftIcon" size={14} variant="outline" />
              Voltar ao login
            </Link>
            <span className="text-border">·</span>
            <Link
              href="/sign-up"
              className="text-sm font-caption text-primary hover:text-primary/80 transition-colors"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
