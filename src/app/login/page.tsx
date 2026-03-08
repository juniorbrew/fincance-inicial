'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Icon from '@/components/ui/AppIcon';

interface FieldErrors {
  email: string;
  password: string;
}

function validateEmail(value: string): string {
  if (!value.trim()) return 'E-mail é obrigatório';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Informe um e-mail válido';
  return '';
}

function validatePassword(value: string): string {
  if (!value) return 'Senha é obrigatória';
  if (value.length < 6) return 'A senha deve ter pelo menos 6 caracteres';
  return '';
}

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({ email: '', password: '' });
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleBlur = (field: keyof FieldErrors, value: string) => {
    setTouched(t => ({ ...t, [field]: true }));
    const err = field === 'email' ? validateEmail(value) : validatePassword(value);
    setFieldErrors(e => ({ ...e, [field]: err }));
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (touched.email) setFieldErrors(e => ({ ...e, email: validateEmail(value) }));
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (touched.password) setFieldErrors(e => ({ ...e, password: validatePassword(value) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Touch all fields
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    setTouched({ email: true, password: true });
    setFieldErrors({ email: emailErr, password: passwordErr });
    if (emailErr || passwordErr) return;

    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      router.push('/home-dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('demo@financeflo.com');
    setPassword('demo1234');
    setFieldErrors({ email: '', password: '' });
    setTouched({});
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
          <h2 className="font-heading font-semibold text-xl text-foreground mb-6">Entrar na sua conta</h2>

          {error && (
            <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
              <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">
                E-mail <span className="text-error" aria-hidden="true">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                onBlur={(e) => handleBlur('email', e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                aria-required="true"
                aria-invalid={touched.email && !!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                className={touched.email && fieldErrors.email ? 'input-field-error' : 'input-field'}
              />
              {touched.email && fieldErrors.email && (
                <p id="email-error" className="flex items-center gap-1 text-xs font-caption text-error mt-1">
                  <Icon name="ExclamationCircleIcon" size={12} variant="outline" />
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-caption text-muted-foreground">
                  Senha <span className="text-error" aria-hidden="true">*</span>
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-caption text-primary hover:text-primary/80 transition-colors"
                >
                  Esqueceu a senha?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  onBlur={(e) => handleBlur('password', e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-required="true"
                  aria-invalid={touched.password && !!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  className={`${touched.password && fieldErrors.password ? 'input-field-error' : 'input-field'} pr-11`}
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
              {touched.password && fieldErrors.password && (
                <p id="password-error" className="flex items-center gap-1 text-xs font-caption text-error mt-1">
                  <Icon name="ExclamationCircleIcon" size={12} variant="outline" />
                  {fieldErrors.password}
                </p>
              )}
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
                  Entrando...
                </>
              ) : 'Entrar'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-4 p-3 bg-primary/5 border border-primary/10 rounded-lg">
            <p className="text-xs font-caption text-muted-foreground mb-2 font-medium">🎯 Conta de demonstração:</p>
            <p className="text-xs font-caption text-foreground">demo@financeflo.com / demo1234</p>
            <button
              type="button"
              onClick={fillDemo}
              className="mt-2 text-xs font-caption text-primary hover:text-primary/80 transition-colors underline"
            >
              Preencher automaticamente
            </button>
          </div>

          <p className="text-center text-sm font-caption text-muted-foreground mt-6">
            Não tem conta?{' '}
            <Link href="/sign-up" className="text-primary hover:text-primary/80 font-medium transition-colors">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
