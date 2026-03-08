'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Icon from '@/components/ui/AppIcon';

interface FieldErrors {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: string;
}

function validateFullName(value: string): string {
  if (!value.trim()) return 'Nome completo é obrigatório';
  if (value.trim().length < 2) return 'Nome muito curto (mínimo 2 caracteres)';
  return '';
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

function validateConfirmPassword(value: string, password: string): string {
  if (!value) return 'Confirmação de senha é obrigatória';
  if (value !== password) return 'As senhas não coincidem';
  return '';
}

export default function SignUpPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({
    fullName: '', email: '', password: '', confirmPassword: '', acceptTerms: ''
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const getPasswordStrength = (pwd: string): { label: string; color: string; width: string } => {
    if (pwd.length === 0) return { label: '', color: '', width: '0%' };
    if (pwd.length < 6) return { label: 'Fraca', color: 'bg-error', width: '25%' };
    if (pwd.length < 8) return { label: 'Razoável', color: 'bg-warning', width: '50%' };
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) {
      return { label: 'Forte', color: 'bg-success', width: '100%' };
    }
    return { label: 'Boa', color: 'bg-primary', width: '75%' };
  };

  const strength = getPasswordStrength(password);

  const handleBlur = (field: keyof FieldErrors, value: string | boolean) => {
    setTouched(t => ({ ...t, [field]: true }));
    let err = '';
    if (field === 'fullName') err = validateFullName(value as string);
    else if (field === 'email') err = validateEmail(value as string);
    else if (field === 'password') err = validatePassword(value as string);
    else if (field === 'confirmPassword') err = validateConfirmPassword(value as string, password);
    else if (field === 'acceptTerms') err = !value ? 'Você precisa aceitar os termos para continuar' : '';
    setFieldErrors(e => ({ ...e, [field]: err }));
  };

  const handleFieldChange = (field: keyof FieldErrors, value: string) => {
    if (field === 'fullName') setFullName(value);
    else if (field === 'email') setEmail(value);
    else if (field === 'password') {
      setPassword(value);
      // Re-validate confirmPassword if already touched
      if (touched.confirmPassword) {
        setFieldErrors(e => ({ ...e, confirmPassword: validateConfirmPassword(confirmPassword, value) }));
      }
    } else if (field === 'confirmPassword') setConfirmPassword(value);

    if (touched[field]) {
      let err = '';
      if (field === 'fullName') err = validateFullName(value);
      else if (field === 'email') err = validateEmail(value);
      else if (field === 'password') err = validatePassword(value);
      else if (field === 'confirmPassword') err = validateConfirmPassword(value, password);
      setFieldErrors(e => ({ ...e, [field]: err }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateFullName(fullName);
    const emailErr = validateEmail(email);
    const pwdErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(confirmPassword, password);
    const termsErr = !acceptTerms ? 'Você precisa aceitar os termos para continuar' : '';

    setTouched({ fullName: true, email: true, password: true, confirmPassword: true, acceptTerms: true });
    setFieldErrors({ fullName: nameErr, email: emailErr, password: pwdErr, confirmPassword: confirmErr, acceptTerms: termsErr });

    if (nameErr || emailErr || pwdErr || confirmErr || termsErr) return;

    setError('');
    setLoading(true);
    try {
      await signUp(email, password, { fullName });
      router.push('/home-dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar conta. Tente novamente.');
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
          <p className="text-sm font-caption text-muted-foreground mt-1">Crie sua conta gratuita</p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-brand-md p-8">
          <h2 className="font-heading font-semibold text-xl text-foreground mb-6">Criar conta</h2>

          {error && (
            <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
              <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Full Name */}
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">
                Nome completo <span className="text-error" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                onBlur={(e) => handleBlur('fullName', e.target.value)}
                placeholder="Seu nome completo"
                autoComplete="name"
                aria-required="true"
                aria-invalid={touched.fullName && !!fieldErrors.fullName}
                aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                className={touched.fullName && fieldErrors.fullName ? 'input-field-error' : 'input-field'}
              />
              {touched.fullName && fieldErrors.fullName && (
                <p id="fullName-error" className="flex items-center gap-1 text-xs font-caption text-error mt-1">
                  <Icon name="ExclamationCircleIcon" size={12} variant="outline" />
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">
                E-mail <span className="text-error" aria-hidden="true">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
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

            {/* Password */}
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">
                Senha <span className="text-error" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => handleFieldChange('password', e.target.value)}
                  onBlur={(e) => handleBlur('password', e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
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
              {password.length > 0 && (
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-caption text-muted-foreground">Força da senha</span>
                    <span className={`text-xs font-caption font-medium ${
                      strength.label === 'Fraca' ? 'text-error' :
                      strength.label === 'Razoável' ? 'text-warning' :
                      strength.label === 'Boa' ? 'text-primary' : 'text-success'
                    }`}>{strength.label}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                      style={{ width: strength.width }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">
                Confirmar senha <span className="text-error" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => handleFieldChange('confirmPassword', e.target.value)}
                  onBlur={(e) => handleBlur('confirmPassword', e.target.value)}
                  placeholder="Repita a senha"
                  autoComplete="new-password"
                  aria-required="true"
                  aria-invalid={touched.confirmPassword && !!fieldErrors.confirmPassword}
                  aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined}
                  className={`${touched.confirmPassword && fieldErrors.confirmPassword ? 'input-field-error' : 'input-field'} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <Icon name={showConfirmPassword ? 'EyeSlashIcon' : 'EyeIcon'} size={18} variant="outline" />
                </button>
              </div>
              {touched.confirmPassword && fieldErrors.confirmPassword && (
                <p id="confirmPassword-error" className="flex items-center gap-1 text-xs font-caption text-error mt-1">
                  <Icon name="ExclamationCircleIcon" size={12} variant="outline" />
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Accept Terms */}
            <div>
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const next = !acceptTerms;
                    setAcceptTerms(next);
                    if (touched.acceptTerms) {
                      setFieldErrors(e => ({ ...e, acceptTerms: !next ? 'Você precisa aceitar os termos para continuar' : '' }));
                    }
                  }}
                  onBlur={() => handleBlur('acceptTerms', acceptTerms)}
                  className={`mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    touched.acceptTerms && fieldErrors.acceptTerms
                      ? 'border-error'
                      : acceptTerms
                        ? 'bg-primary border-primary' :'bg-muted border-border hover:border-primary/50'
                  } ${acceptTerms ? 'bg-primary border-primary' : ''}`}
                  aria-label="Aceitar termos e condições"
                  role="checkbox"
                  aria-checked={acceptTerms}
                  aria-describedby={fieldErrors.acceptTerms ? 'terms-error' : undefined}
                >
                  {acceptTerms && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
                <p className="text-sm font-caption text-muted-foreground leading-relaxed">
                  Eu aceito os{' '}
                  <span className="text-primary cursor-pointer hover:text-primary/80 transition-colors">Termos de Uso</span>
                  {' '}e a{' '}
                  <span className="text-primary cursor-pointer hover:text-primary/80 transition-colors">Política de Privacidade</span>
                  {' '}<span className="text-error" aria-hidden="true">*</span>
                </p>
              </div>
              {touched.acceptTerms && fieldErrors.acceptTerms && (
                <p id="terms-error" className="flex items-center gap-1 text-xs font-caption text-error mt-1 ml-8">
                  <Icon name="ExclamationCircleIcon" size={12} variant="outline" />
                  {fieldErrors.acceptTerms}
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
                  Criando conta...
                </>
              ) : 'Criar conta'}
            </button>
          </form>

          <p className="text-center text-sm font-caption text-muted-foreground mt-6">
            Já tem conta?{' '}
            <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition-colors">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
