'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { createClient } from '@/lib/supabase/client';
import { APP_ENV, type AppEnv } from '@/lib/env';
import type { FeatureFlag } from '@/lib/supabase/types';

// ─── Types ───────────────────────────────────────────────────────────────────────────────

type FlagKey = keyof Omit<FeatureFlag, 'id' | 'key' | 'description' | 'createdAt' | 'updatedAt'>;

const ENV_LABELS: Record<AppEnv, { label: string; badge: string; color: string; dbCol: string }> = {
  development: { label: 'Development', badge: 'DEV', color: 'text-amber-500 bg-amber-500/10 border-amber-500/20', dbCol: 'enabled_dev' },
  staging: { label: 'Staging', badge: 'STG', color: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dbCol: 'enabled_staging' },
  production: { label: 'Production', badge: 'PROD', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', dbCol: 'enabled_prod' },
};

const FLAG_ICONS: Record<string, string> = {
  aiAssistant: 'SparklesIcon',
  recurringTransactions: 'ArrowPathIcon',
  creditCardInvoices: 'CreditCardIcon',
  performanceOverlay: 'ChartBarIcon',
  verboseLogging: 'CommandLineIcon',
  analytics: 'ChartPieIcon',
};

const DEV_ONLY_FLAGS = new Set(['performanceOverlay', 'verboseLogging']);

// ─── Toggle ───────────────────────────────────────────────────────────────────────────────

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  id: string;
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled, id }) => (
  <button
    id={id}
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`toggle-field ${
      disabled ? 'opacity-40 cursor-not-allowed' : ''
    } ${
      checked ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

// ─── Main Component ──────────────────────────────────────────────────────────────────────────────

const AdminSettingsInteractive: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [pendingChanges, setPendingChanges] = useState<Record<string, Partial<FeatureFlag>>>({});
  const [activeEnv, setActiveEnv] = useState<AppEnv>(APP_ENV);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [error, setError] = useState('');

  const supabase = createClient();
  const envs: AppEnv[] = ['development', 'staging', 'production'];

  // Check admin role
  const checkAdmin = useCallback(async () => {
    if (!user) { setIsAdmin(false); setLoading(false); return; }
    try {
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      setIsAdmin(data?.role === 'admin' || data?.role === 'superadmin');
    } catch {
      setIsAdmin(false);
    }
  }, [user]);

  // Load feature flags from DB
  const loadFlags = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('feature_flags')
        .select('*')
        .order('key');
      if (err) throw err;
      const mapped: FeatureFlag[] = (data || []).map((row: any) => ({
        id: row.id,
        key: row.key,
        description: row.description,
        enabledDev: row.enabled_dev,
        enabledStaging: row.enabled_staging,
        enabledProd: row.enabled_prod,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
      setFlags(mapped);
    } catch (err: any) {
      setError(t('admin.errorLoading'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    checkAdmin();
  }, [checkAdmin]);

  useEffect(() => {
    if (isAdmin) loadFlags();
    else if (isAdmin === false) setLoading(false);
  }, [isAdmin, loadFlags]);

  // Get current value for a flag in an env
  const getFlagValue = (flag: FeatureFlag, env: AppEnv): boolean => {
    const pending = pendingChanges[flag.id];
    if (env === 'development') return pending?.enabledDev ?? flag.enabledDev;
    if (env === 'staging') return pending?.enabledStaging ?? flag.enabledStaging;
    return pending?.enabledProd ?? flag.enabledProd;
  };

  const handleToggle = (flagId: string, env: AppEnv, value: boolean) => {
    const fieldMap: Record<AppEnv, keyof FeatureFlag> = {
      development: 'enabledDev',
      staging: 'enabledStaging',
      production: 'enabledProd',
    };
    setPendingChanges((prev) => ({
      ...prev,
      [flagId]: { ...prev[flagId], [fieldMap[env]]: value },
    }));
    setSavedMsg(false);
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setError('');
    try {
      const updates = Object.entries(pendingChanges);
      for (const [flagId, changes] of updates) {
        const dbChanges: Record<string, boolean> = {};
        if ('enabledDev' in changes) dbChanges['enabled_dev'] = changes.enabledDev!;
        if ('enabledStaging' in changes) dbChanges['enabled_staging'] = changes.enabledStaging!;
        if ('enabledProd' in changes) dbChanges['enabled_prod'] = changes.enabledProd!;
        if (Object.keys(dbChanges).length > 0) {
          const { error: err } = await supabase
            .from('feature_flags')
            .update(dbChanges)
            .eq('id', flagId);
          if (err) throw err;
        }
      }
      // Reload flags from DB
      await loadFlags();
      setPendingChanges({});
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 3500);
    } catch (err: any) {
      setError(err?.message || t('admin.errorLoading'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setPendingChanges({});
    setSavedMsg(false);
  };

  // ─── Access Denied ──────────────────────────────────────────────────────────────────────────────

  if (isAdmin === null || (isAdmin === false && loading)) {
    return (
      <div className="min-h-screen bg-background">
        <NavigationContainer />
        <div className="flex items-center justify-center min-h-screen">
          <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-background">
        <NavigationContainer />
        <main className="max-w-[600px] mx-auto px-4 py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-6">
            <Icon name="ShieldExclamationIcon" size={32} variant="outline" className="text-error" />
          </div>
          <h1 className="font-heading font-semibold text-2xl text-foreground mb-3">
            {t('admin.accessDenied')}
          </h1>
          <p className="text-muted-foreground font-caption text-sm leading-relaxed mb-8">
            {t('admin.accessDeniedDescription')}
          </p>
          <button
            onClick={() => router.push('/home-dashboard')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-caption font-medium text-sm hover:bg-primary/90 transition-all active:scale-[0.97]"
          >
            <Icon name="HomeIcon" size={16} variant="outline" />
            {t('admin.goBack')}
          </button>
        </main>
      </div>
    );
  }

  // ─── Admin Panel ──────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[900px] mx-auto px-4 py-8 pb-24 md:pb-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Icon name="Cog6ToothIcon" size={22} variant="outline" className="text-primary" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-2xl text-foreground leading-tight">
                {t('admin.title')}
              </h1>
              <p className="text-sm text-muted-foreground font-caption">
                {t('admin.featureFlagsDescription')}
              </p>
            </div>
          </div>

          {/* Active env badge */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-caption">{t('admin.activeEnvironment')}:</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                ENV_LABELS[APP_ENV].color
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {ENV_LABELS[APP_ENV].badge} — {ENV_LABELS[APP_ENV].label}
            </span>
          </div>
        </div>

        {/* Admin section links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          <div className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Icon name="Cog6ToothIcon" size={18} variant="outline" className="text-primary" />
            </div>
            <div>
              <p className="font-caption font-semibold text-sm text-foreground">{t('admin.featureFlags')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('admin.activeEnvironment')}: {ENV_LABELS[APP_ENV].badge}</p>
            </div>
          </div>
          <a
            href="/admin/users"
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <Icon name="UsersIcon" size={18} variant="outline" className="text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-caption font-semibold text-sm text-foreground">{t('admin.userManagement')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('adminUsers.subtitle', 'View and manage platform user roles.')}</p>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="solid" className="text-muted-foreground/50 group-hover:text-primary/60 transition-colors flex-shrink-0" />
          </a>
          <a
            href="/admin/dashboard"
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <Icon name="ChartBarSquareIcon" size={18} variant="outline" className="text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-caption font-semibold text-sm text-foreground">{t('adminDashboard.title', 'Admin Dashboard')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('adminDashboard.subtitle', 'Platform overview and health status')}</p>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="solid" className="text-muted-foreground/50 group-hover:text-primary/60 transition-colors flex-shrink-0" />
          </a>
        </div>

        {/* Env tab switcher */}
        <div className="flex gap-1 p-1 bg-muted rounded-xl mb-6 w-fit">
          {envs.map((env) => (
            <button
              key={env}
              onClick={() => setActiveEnv(env)}
              className={`px-4 py-2 rounded-lg text-sm font-caption font-medium transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeEnv === env
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-xs font-mono font-semibold border mr-2 ${
                  ENV_LABELS[env].color
                }`}
              >
                {ENV_LABELS[env].badge}
              </span>
              {ENV_LABELS[env].label}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center gap-3 py-12 justify-center">
            <svg className="animate-spin h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-muted-foreground font-caption">{t('admin.loadingFlags')}</span>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-error/10 border border-error/20 mb-4">
            <Icon name="ExclamationCircleIcon" size={18} variant="outline" className="text-error flex-shrink-0" />
            <p className="text-sm text-error font-caption">{error}</p>
          </div>
        )}

        {/* Flag cards */}
        {!loading && flags.length === 0 && !error && (
          <p className="text-sm text-muted-foreground font-caption text-center py-12">{t('admin.noFlags')}</p>
        )}

        {!loading && flags.length > 0 && (
          <div className="space-y-3">
            {flags.map((flag) => {
              const isEnabled = getFlagValue(flag, activeEnv);
              const isDevOnly = DEV_ONLY_FLAGS.has(flag.key);
              const isDevOnlyAndProd = isDevOnly && activeEnv === 'production';
              const icon = FLAG_ICONS[flag.key] || 'Cog6ToothIcon';
              const labelKey = `flags.${flag.key}`;
              const descKey = `flags.${flag.key}Desc`;
              const label = t(labelKey, flag.key);
              const desc = t(descKey, flag.description);

              return (
                <div
                  key={flag.id}
                  className={`group flex items-center justify-between gap-4 p-5 rounded-xl border transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${
                    isEnabled ? 'bg-card border-border' : 'bg-muted/30 border-border/50'
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-200 ${
                        isEnabled ? 'bg-primary/10' : 'bg-muted'
                      }`}
                    >
                      <Icon
                        name={icon as any}
                        size={20}
                        variant="outline"
                        className={isEnabled ? 'text-primary' : 'text-muted-foreground'}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-caption font-semibold text-sm text-foreground">{label}</span>
                        {isDevOnly && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            {t('admin.devOnly')}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border ${
                            isEnabled
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :'bg-muted text-muted-foreground border-border'
                          }`}
                        >
                          {isEnabled ? t('common.enabled') : t('common.disabled')}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground font-caption mt-0.5 leading-relaxed">{desc}</p>
                      <code className="text-[10px] font-mono text-muted-foreground/60 mt-1 block">
                        featureFlags.{flag.key}
                      </code>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Toggle
                      id={`flag-${activeEnv}-${flag.key}`}
                      checked={isEnabled}
                      onChange={(v) => handleToggle(flag.id, activeEnv, v)}
                      disabled={isDevOnlyAndProd}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cross-env summary table */}
        {!loading && flags.length > 0 && (
          <div className="mt-10">
            <h2 className="font-heading font-semibold text-base text-foreground mb-4">
              {t('admin.allEnvironments')}
            </h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 font-caption font-semibold text-foreground text-xs uppercase tracking-wide">
                      {t('admin.flag')}
                    </th>
                    {envs.map((env) => (
                      <th key={env} className="text-center px-4 py-3 font-caption font-semibold text-xs uppercase tracking-wide">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono ${ENV_LABELS[env].color}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {ENV_LABELS[env].badge}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {flags.map((flag, idx) => (
                    <tr
                      key={flag.id}
                      className={`border-b border-border/50 transition-colors hover:bg-muted/20 ${
                        idx % 2 === 0 ? 'bg-card' : 'bg-muted/10'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Icon
                            name={(FLAG_ICONS[flag.key] || 'Cog6ToothIcon') as any}
                            size={15}
                            variant="outline"
                            className="text-muted-foreground flex-shrink-0"
                          />
                          <span className="font-caption font-medium text-foreground text-xs">
                            {t(`flags.${flag.key}`, flag.key)}
                          </span>
                        </div>
                        <code className="text-[10px] font-mono text-muted-foreground/50 ml-5 block">.{flag.key}</code>
                      </td>
                      {envs.map((env) => {
                        const on = getFlagValue(flag, env);
                        return (
                          <td key={env} className="text-center px-4 py-3">
                            {on ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/10">
                                <Icon name="CheckIcon" size={13} variant="solid" className="text-emerald-500" />
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-muted">
                                <Icon name="XMarkIcon" size={13} variant="solid" className="text-muted-foreground" />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Action bar */}
        {!loading && (
          <div className="mt-8 flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2">
              {savedMsg && (
                <span className="flex items-center gap-1.5 text-sm text-emerald-500 font-caption">
                  <Icon name="CheckCircleIcon" size={16} variant="solid" className="text-emerald-500" />
                  {t('admin.savedSuccess')}
                </span>
              )}
              {error && (
                <span className="text-sm text-error font-caption">{error}</span>
              )}
              {!savedMsg && !error && Object.keys(pendingChanges).length > 0 && (
                <span className="text-xs text-amber-500 font-caption">
                  {Object.keys(pendingChanges).length} {t('common.actions').toLowerCase()} {t('common.saving').toLowerCase().replace('...', '')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={handleReset}
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-caption font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {t('admin.resetDefaults')}
              </button>
              <button
                onClick={handleSave}
                disabled={saving || Object.keys(pendingChanges).length === 0}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-caption font-semibold bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.97] transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Icon name="CloudArrowUpIcon" size={16} variant="outline" />
                )}
                {saving ? t('admin.saving') : t('admin.saveChanges')}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminSettingsInteractive;
