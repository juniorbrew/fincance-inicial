'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import Icon from '@/components/ui/AppIcon';

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: 'Muito fraca', color: 'bg-error' };
  if (score === 2) return { score, label: 'Fraca', color: 'bg-warning' };
  if (score === 3) return { score, label: 'Média', color: 'bg-yellow-400' };
  if (score === 4) return { score, label: 'Forte', color: 'bg-success' };
  return { score, label: 'Muito forte', color: 'bg-success' };
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);

  const strength = getPasswordStrength(password);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;

  useEffect(() => {
    // Check if we have a valid session from the magic link
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setTokenValid(true);
      } else {
        // Check URL hash for access_token (Supabase magic link)
        const hash = window.location.hash;
        if (hash && hash.includes('access_token')) {
          setTokenValid(true);
        } else {
          setTokenValid(false);
        }
      }
    });

    // Listen for PASSWORD_RECOVERY event
    const supabase2 = createClient();
    const { data: { subscription } } = supabase2.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setTokenValid(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      setTimeout(() => router.push('/home-dashboard'), 3000);
    } catch (err: any) {
      if (err.message?.includes('expired') || err.message?.includes('invalid')) {
        setError('O link de recuperação expirou ou é inválido. Solicite um novo link.');
      } else {
        setError(err.message || 'Erro ao atualizar senha. Tente novamente.');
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
          {success ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                <Icon name="CheckCircleIcon" size={32} variant="outline" className="text-success" />
              </div>
              <h2 className="font-heading font-semibold text-xl text-foreground mb-2">Senha atualizada!</h2>
              <p className="text-sm font-caption text-muted-foreground mb-4">
                Sua senha foi redefinida com sucesso. Você será redirecionado ao dashboard em instantes.
              </p>
              <div className="flex items-center justify-center gap-2 text-xs font-caption text-muted-foreground">
                <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Redirecionando...
              </div>
            </div>
          ) : tokenValid === false ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
                <Icon name="ExclamationTriangleIcon" size={32} variant="outline" className="text-error" />
              </div>
              <h2 className="font-heading font-semibold text-xl text-foreground mb-2">Link inválido</h2>
              <p className="text-sm font-caption text-muted-foreground mb-6">
                O link de recuperação expirou ou é inválido. Links de redefinição de senha são válidos por apenas 1 hora.
              </p>
              <Link
                href="/forgot-password"
                className="btn-primary inline-flex items-center gap-2 px-6 py-3"
              >
                <Icon name="ArrowPathIcon" size={16} variant="outline" />
                Solicitar novo link
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon name="KeyIcon" size={20} variant="outline" className="text-primary" />
                </div>
                <div>
                  <h2 className="font-heading font-semibold text-xl text-foreground">Nova senha</h2>
                  <p className="text-xs font-caption text-muted-foreground">Crie uma senha forte e segura</p>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-caption text-muted-foreground mb-1.5">Nova senha</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      required
                      autoComplete="new-password"
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      <Icon name={showPassword ? 'EyeSlashIcon' : 'EyeIcon'} size={18} variant="outline" />
                    </button>
                  </div>

                  {/* Password strength */}
                  {password.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                              i <= strength.score ? strength.color : 'bg-border'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs font-caption text-muted-foreground">
                        Força: <span className="font-medium text-foreground">{strength.label}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-caption text-muted-foreground mb-1.5">Confirmar nova senha</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a senha"
                      required
                      autoComplete="new-password"
                      className={`${confirmPassword.length > 0 ? (passwordsMatch ? 'input-field border-success focus:border-success focus:shadow-[0_0_0_3px_rgba(34,197,94,0.10)]' : 'input-field-error') : 'input-field'} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showConfirm ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      <Icon name={showConfirm ? 'EyeSlashIcon' : 'EyeIcon'} size={18} variant="outline" />
                    </button>
                  </div>
                  {confirmPassword.length > 0 && !passwordsMatch && (
                    <p className="text-xs font-caption text-error mt-1">As senhas não coincidem</p>
                  )}
                  {confirmPassword.length > 0 && passwordsMatch && (
                    <p className="text-xs font-caption text-success mt-1 flex items-center gap-1">
                      <Icon name="CheckCircleIcon" size={12} variant="outline" />
                      Senhas coincidem
                    </p>
                  )}
                </div>

                {/* Requirements */}
                <div className="p-3 bg-muted/50 border border-border rounded-lg space-y-1">
                  <p className="text-xs font-caption font-medium text-muted-foreground mb-2">Requisitos da senha:</p>
                  {[
                    { label: 'Mínimo 8 caracteres', met: password.length >= 8 },
                    { label: 'Letra maiúscula', met: /[A-Z]/.test(password) },
                    { label: 'Número', met: /[0-9]/.test(password) },
                  ].map(({ label, met }) => (
                    <div key={label} className="flex items-center gap-2">
                      <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 ${
                        met ? 'bg-success/20' : 'bg-border'
                      }`}>
                        {met && <Icon name="CheckIcon" size={8} variant="outline" className="text-success" />}
                      </div>
                      <span className={`text-xs font-caption ${
                        met ? 'text-success' : 'text-muted-foreground'
                      }`}>{label}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading || !passwordsMatch || password.length < 8}
                  className="btn-primary w-full min-h-[48px]"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Atualizando...
                    </>
                  ) : (
                    <>
                      <Icon name="ShieldCheckIcon" size={16} variant="outline" />
                      Atualizar senha
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {!success && (
            <div className="flex items-center justify-center mt-6 pt-6 border-t border-border">
              <Link
                href="/login"
                className="text-sm font-caption text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                <Icon name="ArrowLeftIcon" size={14} variant="outline" />
                Voltar ao login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
