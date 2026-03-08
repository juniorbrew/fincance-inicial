'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { profileService } from '@/lib/services/financeService';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/supabase/types';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage, SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/contexts/LanguageContext';

const CURRENCIES = [
  { code: 'BRL', label: 'Real Brasileiro (R$)' },
  { code: 'USD', label: 'Dólar Americano ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'Libra Esterlina (£)' },
  { code: 'ARS', label: 'Peso Argentino ($)' },
  { code: 'CLP', label: 'Peso Chileno ($)' },
  { code: 'COP', label: 'Peso Colombiano ($)' },
  { code: 'MXN', label: 'Peso Mexicano ($)' },
];

const ProfileInteractive: React.FC = () => {
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Personal info
  const [fullName, setFullName] = useState('');
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoSuccess, setInfoSuccess] = useState('');
  const [infoError, setInfoError] = useState('');

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');

  // Currency
  const [currency, setCurrency] = useState('BRL');
  const [currencySaving, setCurrencySaving] = useState(false);
  const [currencySuccess, setCurrencySuccess] = useState('');
  const [currencyError, setCurrencyError] = useState('');

  // Language
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageSuccess, setLanguageSuccess] = useState('');

  // Launch mode preference
  const [launchMode, setLaunchMode] = useState<'ask' | 'manual' | 'ai'>('ask');
  const [launchModeSaving, setLaunchModeSaving] = useState(false);
  const [launchModeSuccess, setLaunchModeSuccess] = useState('');

  // App preferences
  const { theme, setTheme } = useTheme();
  const [notifPrefs, setNotifPrefs] = useState({ inApp: true, financialAlerts: true, email: false });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState('');
  const [notifError, setNotifError] = useState('');

  // Account deletion
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Reset data
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const loadProfile = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await profileService.get(user.id);
      if (data) {
        setProfile(data);
        setFullName(data.fullName || '');
        setCurrency(data.currency || 'BRL');
        const mode = data.transactionLaunchMode || 'ask';
        setLaunchMode(mode);
        localStorage.setItem('transaction_launch_mode', mode);
        if (data.notificationPreferences) {
          setNotifPrefs(data.notificationPreferences);
        }
      } else {
        const stored = localStorage.getItem('transaction_launch_mode');
        if (stored === 'manual' || stored === 'ai' || stored === 'ask') {
          setLaunchMode(stored);
        }
      }
    } catch (err: any) {
      console.error('Profile load error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
      return;
    }
    if (user) loadProfile();
  }, [user, authLoading, loadProfile, router]);

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setInfoError('');
    setInfoSuccess('');
    if (!fullName.trim()) {
      setInfoError('O nome completo é obrigatório.');
      return;
    }
    setInfoSaving(true);
    try {
      await profileService.update(user.id, { fullName: fullName.trim() });
      setInfoSuccess('Informações atualizadas com sucesso!');
      setTimeout(() => setInfoSuccess(''), 3000);
    } catch (err: any) {
      console.error('Profile update error:', err);
      setInfoError(err?.message || 'Erro ao atualizar informações.');
    } finally {
      setInfoSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (!newPassword || newPassword.length < 6) {
      setPwError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('As senhas não coincidem.');
      return;
    }
    setPwSaving(true);
    try {
      const supabase = createClient();
      // Re-authenticate with current password first
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || '',
        password: currentPassword,
      });
      if (signInError) {
        setPwError('Senha atual incorreta.');
        setPwSaving(false);
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPwSuccess('Senha alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwSuccess(''), 3000);
    } catch (err: any) {
      console.error('Password change error:', err);
      setPwError(err?.message || 'Erro ao alterar senha.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleSaveCurrency = async () => {
    if (!user) return;
    setCurrencyError('');
    setCurrencySuccess('');
    setCurrencySaving(true);
    try {
      await profileService.update(user.id, { currency });
      setCurrencySuccess(t('common.saved'));
      setTimeout(() => setCurrencySuccess(''), 3000);
    } catch (err: any) {
      console.error('Currency update error:', err);
      setCurrencyError(err?.message || t('common.error'));
    } finally {
      setCurrencySaving(false);
    }
  };

  const handleSaveLanguage = async () => {
    if (!user) return;
    setLanguageSaving(true);
    try {
      await setLanguage(language);
      setLanguageSuccess(t('common.saved'));
      setTimeout(() => setLanguageSuccess(''), 3000);
    } catch (err: any) {
      console.error('Language save error:', err);
    } finally {
      setLanguageSaving(false);
    }
  };

  const handleSaveLaunchMode = async () => {
    if (!user) return;
    setLaunchModeSaving(true);
    try {
      // Persist to Supabase profile
      await profileService.update(user.id, { transactionLaunchMode: launchMode });
      // Also sync to localStorage for immediate use by TransactionLaunchButton
      localStorage.setItem('transaction_launch_mode', launchMode);
      setLaunchModeSuccess('Preferência salva com sucesso!');
      setTimeout(() => setLaunchModeSuccess(''), 3000);
    } catch (err: any) {
      console.error('Launch mode save error:', err);
      // Fallback: save to localStorage only
      localStorage.setItem('transaction_launch_mode', launchMode);
      setLaunchModeSuccess('Preferência salva localmente.');
      setTimeout(() => setLaunchModeSuccess(''), 3000);
    } finally {
      setLaunchModeSaving(false);
    }
  };

  const handleSaveNotifPrefs = async () => {
    if (!user) return;
    setNotifError('');
    setNotifSuccess('');
    setNotifSaving(true);
    try {
      await profileService.update(user.id, { notificationPreferences: notifPrefs });
      setNotifSuccess('Preferências de notificação salvas!');
      setTimeout(() => setNotifSuccess(''), 3000);
    } catch (err: any) {
      console.error('Notif prefs save error:', err);
      setNotifError(err?.message || 'Erro ao salvar preferências.');
      setTimeout(() => setNotifError(''), 4000);
    } finally {
      setNotifSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setDeleteError('');
    setDeleting(true);
    try {
      await profileService.deleteAccount(user.id);
      await signOut();
      router.replace('/login');
    } catch (err: any) {
      console.error('Account deletion error:', err);
      setDeleteError(err?.message || 'Erro ao excluir conta. Tente novamente.');
      setDeleting(false);
    }
  };

  const handleResetData = async () => {
    if (!user) return;
    setResetError('');
    setResetting(true);
    try {
      await profileService.resetUserData(user.id);
      setResetSuccess('Todos os dados foram zerados com sucesso!');
      setResetModalOpen(false);
      setResetConfirmText('');
      setTimeout(() => setResetSuccess(''), 4000);
    } catch (err: any) {
      console.error('Reset data error:', err);
      setResetError(err?.message || 'Erro ao zerar dados. Tente novamente.');
    } finally {
      setResetting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <NavigationContainer />
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-muted-foreground text-sm font-caption">Carregando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />
      <main className="max-w-[720px] mx-auto px-4 py-8 pb-24 md:pb-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Icon name="UserCircleIcon" size={22} variant="outline" className="text-primary" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-2xl text-foreground leading-tight">Configurações do Perfil</h1>
              <p className="text-sm text-muted-foreground font-caption">{profile?.email || user?.email}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {/* ── Personal Information ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="UserIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">Informações Pessoais</h2>
            </div>
            <form onSubmit={handleSaveInfo} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="fullName">
                  Nome completo
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="input-field"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground">E-mail</label>
                <input
                  type="email"
                  value={profile?.email || user?.email || ''}
                  disabled
                  className="w-full h-11 px-3 rounded-lg border border-border bg-muted text-muted-foreground text-sm font-caption cursor-not-allowed"
                />
                <p className="text-xs text-muted-foreground font-caption">O e-mail não pode ser alterado por aqui.</p>
              </div>
              {infoError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                  <p className="text-sm text-error font-caption">{infoError}</p>
                </div>
              )}
              {infoSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{infoSuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={infoSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {infoSaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="CheckIcon" size={16} variant="outline" />
                  )}
                  Salvar informações
                </button>
              </div>
            </form>
          </section>

          {/* ── Password Change ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="LockClosedIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">Alterar Senha</h2>
            </div>
            <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
              {/* Current Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="currentPw">
                  Senha atual
                </label>
                <div className="relative">
                  <input
                    id="currentPw"
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showCurrentPw ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    <Icon name={showCurrentPw ? 'EyeSlashIcon' : 'EyeIcon'} size={16} variant="outline" />
                  </button>
                </div>
              </div>
              {/* New Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="newPw">
                  Nova senha
                </label>
                <div className="relative">
                  <input
                    id="newPw"
                    type={showNewPw ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showNewPw ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    <Icon name={showNewPw ? 'EyeSlashIcon' : 'EyeIcon'} size={16} variant="outline" />
                  </button>
                </div>
              </div>
              {/* Confirm Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="confirmPw">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <input
                    id="confirmPw"
                    type={showConfirmPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showConfirmPw ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    <Icon name={showConfirmPw ? 'EyeSlashIcon' : 'EyeIcon'} size={16} variant="outline" />
                  </button>
                </div>
              </div>
              {pwError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                  <p className="text-sm text-error font-caption">{pwError}</p>
                </div>
              )}
              {pwSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{pwSuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pwSaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="LockClosedIcon" size={16} variant="outline" />
                  )}
                  Alterar senha
                </button>
              </div>
            </form>
          </section>

          {/* ── Currency Preference ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="CurrencyDollarIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">Moeda Preferida</h2>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="currency">
                  Selecione a moeda padrão
                </label>
                <select
                  id="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="input-field cursor-pointer"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground font-caption">Usada para exibir valores em todo o aplicativo.</p>
              </div>
              {currencyError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                  <p className="text-sm text-error font-caption">{currencyError}</p>
                </div>
              )}
              {currencySuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{currencySuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  onClick={handleSaveCurrency}
                  disabled={currencySaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {currencySaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="CheckIcon" size={16} variant="outline" />
                  )}
                  Salvar moeda
                </button>
              </div>
            </div>
          </section>

          {/* ── Language Preference ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="LanguageIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">{t('profile.languageLabel')}</h2>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-caption font-medium text-foreground" htmlFor="language">
                  {t('profile.languageLabel')}
                </label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="input-field cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.flag} {lang.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground font-caption">{t('profile.languageDescription')}</p>
              </div>
              {languageSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{languageSuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  onClick={handleSaveLanguage}
                  disabled={languageSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {languageSaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="CheckIcon" size={16} variant="outline" />
                  )}
                  {t('common.save')}
                </button>
              </div>
            </div>
          </section>

          {/* ── Launch Mode Preference ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="SparklesIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">Modo de Lançamento</h2>
            </div>
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground font-caption">
                Define o comportamento padrão do botão &quot;Nova Transação&quot; em todo o aplicativo.
              </p>
              <div className="flex flex-col gap-2">
                {([
                  { value: 'ask', label: 'Perguntar sempre', description: 'Mostra as opções Manual e IA ao clicar' },
                  { value: 'manual', label: 'Abrir manual por padrão', description: 'Abre diretamente o formulário completo' },
                  { value: 'ai', label: 'Abrir IA por padrão', description: 'Abre diretamente o assistente de IA' },
                ] as const).map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                      launchMode === opt.value
                        ? 'border-primary/40 bg-primary/5' :'border-border hover:bg-muted'
                    }`}
                  >
                    <input
                      type="radio"
                      name="launchMode"
                      value={opt.value}
                      checked={launchMode === opt.value}
                      onChange={() => setLaunchMode(opt.value)}
                      className="radio-field mt-0.5"
                    />
                    <div>
                      <p className={`text-sm font-caption font-medium ${
                        launchMode === opt.value ? 'text-primary' : 'text-foreground'
                      }`}>{opt.label}</p>
                      <p className="text-xs text-muted-foreground font-caption mt-0.5">{opt.description}</p>
                    </div>
                  </label>
                ))}
              </div>
              {launchModeSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{launchModeSuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  onClick={handleSaveLaunchMode}
                  disabled={launchModeSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {launchModeSaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="CheckIcon" size={16} variant="outline" />
                  )}
                  Salvar preferência
                </button>
              </div>
            </div>
          </section>

          {/* ── App Preferences ── */}
          <section className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="AdjustmentsHorizontalIcon" size={18} variant="outline" className="text-primary" />
              <h2 className="font-heading font-semibold text-base text-foreground">Preferências do Aplicativo</h2>
            </div>
            <div className="flex flex-col gap-5">
              {/* Theme */}
              <div className="flex flex-col gap-2">
                <p className="text-sm font-caption font-medium text-foreground">Tema</p>
                <p className="text-xs text-muted-foreground font-caption -mt-1">Escolha a aparência do aplicativo.</p>
                <div className="flex gap-2 mt-1">
                  {([
                    { value: 'light', label: 'Claro', icon: 'SunIcon' },
                    { value: 'dark',  label: 'Escuro', icon: 'MoonIcon' },
                    { value: 'system', label: 'Sistema', icon: 'ComputerDesktopIcon' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTheme(opt.value)}
                      className={`flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-sm font-caption font-medium transition-all active:scale-[0.97] ${
                        theme === opt.value
                          ? 'border-primary/40 bg-primary/5 text-primary' :'border-border bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <Icon name={opt.icon} size={18} variant="outline" className={theme === opt.value ? 'text-primary' : 'text-muted-foreground'} />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-border" />

              {/* Notifications */}
              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-sm font-caption font-medium text-foreground">Notificações</p>
                  <p className="text-xs text-muted-foreground font-caption mt-0.5">Gerencie como você recebe alertas e avisos.</p>
                </div>

                {/* In-app notifications */}
                <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-muted/40">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon name="BellIcon" size={16} variant="outline" className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-caption font-medium text-foreground">Notificações no aplicativo</p>
                      <p className="text-xs text-muted-foreground font-caption mt-0.5">Alertas e avisos dentro do app.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs.inApp}
                    onClick={() => setNotifPrefs((p) => ({ ...p, inApp: !p.inApp }))}
                    className={`toggle-field ${
                      notifPrefs.inApp ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      notifPrefs.inApp ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Financial alerts */}
                <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-muted/40">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon name="ExclamationTriangleIcon" size={16} variant="outline" className="text-warning" />
                    </div>
                    <div>
                      <p className="text-sm font-caption font-medium text-foreground">Alertas financeiros</p>
                      <p className="text-xs text-muted-foreground font-caption mt-0.5">Avisos de orçamento e faturas próximas.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs.financialAlerts}
                    onClick={() => setNotifPrefs((p) => ({ ...p, financialAlerts: !p.financialAlerts }))}
                    className={`toggle-field ${
                      notifPrefs.financialAlerts ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      notifPrefs.financialAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Email notifications */}
                <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-muted/40">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon name="EnvelopeIcon" size={16} variant="outline" className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-caption font-medium text-foreground">Notificações por e-mail</p>
                      <p className="text-xs text-muted-foreground font-caption mt-0.5">Resumos e alertas enviados ao seu e-mail.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs.email}
                    onClick={() => setNotifPrefs((p) => ({ ...p, email: !p.email }))}
                    className={`toggle-field ${
                      notifPrefs.email ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      notifPrefs.email ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>

              {notifError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                  <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                  <p className="text-sm text-error font-caption">{notifError}</p>
                </div>
              )}
              {notifSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                  <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                  <p className="text-sm text-success font-caption">{notifSuccess}</p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveNotifPrefs}
                  disabled={notifSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-caption font-medium hover:bg-primary/90 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {notifSaving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Icon name="CheckIcon" size={16} variant="outline" />
                  )}
                  Salvar notificações
                </button>
              </div>
            </div>
          </section>

          {/* ── Danger Zone ── */}
          <section className="bg-card rounded-2xl border border-error/30 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Icon name="ExclamationTriangleIcon" size={18} variant="outline" className="text-error" />
              <h2 className="font-heading font-semibold text-base text-error">Zona de Perigo</h2>
            </div>
            <p className="text-sm text-muted-foreground font-caption mb-5">
              Ao excluir sua conta, todos os seus dados serão permanentemente removidos. Esta ação não pode ser desfeita.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => { setResetModalOpen(true); setResetError(''); setResetConfirmText(''); }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-warning/10 text-warning border border-warning/30 text-sm font-caption font-medium hover:bg-warning/20 transition-all active:scale-[0.97]"
              >
                <Icon name="ArrowPathIcon" size={16} variant="outline" />
                Zerar dados
              </button>
              <button
                onClick={() => { setDeleteModalOpen(true); setDeleteError(''); setDeleteConfirmText(''); }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-error/10 text-error border border-error/30 text-sm font-caption font-medium hover:bg-error/20 transition-all active:scale-[0.97]"
              >
                <Icon name="TrashIcon" size={16} variant="outline" />
                Excluir minha conta
              </button>
            </div>
            {resetSuccess && (
              <div className="flex items-center gap-2 p-3 mt-3 rounded-lg bg-success/10 border border-success/20">
                <Icon name="CheckCircleIcon" size={16} variant="outline" className="text-success flex-shrink-0" />
                <p className="text-sm text-success font-caption">{resetSuccess}</p>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* ── Delete Account Modal ── */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !deleting && setDeleteModalOpen(false)}
          />
          <div className="relative bg-card rounded-2xl border border-border shadow-brand-lg w-full max-w-md p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center flex-shrink-0">
                  <Icon name="ExclamationTriangleIcon" size={20} variant="outline" className="text-error" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-base text-foreground">Excluir conta</h3>
                  <p className="text-xs text-muted-foreground font-caption">Esta ação é irreversível</p>
                </div>
              </div>
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
                className="btn-icon disabled:opacity-50"
                aria-label="Fechar"
              >
                <Icon name="XMarkIcon" size={16} variant="outline" />
              </button>
            </div>

            <p className="text-sm text-foreground font-caption">
              Todos os seus dados — transações, cartões, orçamentos e categorias — serão <strong>permanentemente excluídos</strong>.
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-caption font-medium text-foreground" htmlFor="deleteConfirm">
                Digite <span className="font-semibold text-error">EXCLUIR</span> para confirmar
              </label>
              <input
                id="deleteConfirm"
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="EXCLUIR"
                className="w-full h-11 px-3 rounded-lg border border-border bg-background text-foreground text-sm font-caption placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              />
            </div>

            {deleteError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                <p className="text-sm text-error font-caption">{deleteError}</p>
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
                className="btn-secondary disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting || deleteConfirmText !== 'EXCLUIR'}
                className="btn-danger disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Icon name="TrashIcon" size={16} variant="outline" />
                )}
                Excluir conta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reset Data Modal ── */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !resetting && setResetModalOpen(false)}
          />
          <div className="relative bg-card rounded-2xl border border-border shadow-brand-lg w-full max-w-md p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center flex-shrink-0">
                  <Icon name="ArrowPathIcon" size={20} variant="outline" className="text-warning" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-base text-foreground">Zerar todos os dados</h3>
                  <p className="text-xs text-muted-foreground font-caption">Esta ação é irreversível</p>
                </div>
              </div>
              <button
                onClick={() => setResetModalOpen(false)}
                disabled={resetting}
                className="btn-icon disabled:opacity-50"
                aria-label="Fechar"
              >
                <Icon name="XMarkIcon" size={16} variant="outline" />
              </button>
            </div>

            <p className="text-sm text-foreground font-caption">
              Todas as suas <strong>transações, cartões de crédito, orçamentos e contas</strong> serão permanentemente excluídos. Seu perfil e acesso serão mantidos.
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-caption font-medium text-foreground" htmlFor="resetConfirm">
                Digite <span className="font-semibold text-warning">ZERAR</span> para confirmar
              </label>
              <input
                id="resetConfirm"
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="ZERAR"
                className="w-full h-11 px-3 rounded-lg border border-border bg-background text-foreground text-sm font-caption placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              />
            </div>

            {resetError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/20">
                <Icon name="ExclamationCircleIcon" size={16} variant="outline" className="text-error flex-shrink-0" />
                <p className="text-sm text-error font-caption">{resetError}</p>
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setResetModalOpen(false)}
                disabled={resetting}
                className="btn-secondary disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleResetData}
                disabled={resetting || resetConfirmText !== 'ZERAR'}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-warning text-white text-sm font-caption font-medium hover:bg-warning/90 hover:shadow-[0_4px_10px_rgba(245,158,11,0.28)] hover:-translate-y-px transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resetting ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Icon name="ArrowPathIcon" size={16} variant="outline" />
                )}
                Zerar dados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileInteractive;
