'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { createClient } from '@/lib/supabase/client';

// ─── Types ───────────────────────────────────────────────────────────────────

type UserRole = 'user' | 'admin' | 'superadmin';

interface DashboardStats {
  totalUsers: number;
  adminCount: number;
  superadminCount: number;
  activeFlags: number;
  totalFlags: number;
}

interface RoleChange {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  updated_at: string;
}

interface PlatformHealth {
  database: 'healthy' | 'degraded' | 'down';
  auth: 'healthy' | 'degraded' | 'down';
  featureFlags: 'healthy' | 'degraded' | 'down';
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

interface StatCardProps {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  loading?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, sub, accent = 'text-primary bg-primary/10', loading }) => (
  <div className="flex items-center gap-4 p-5 rounded-xl border border-border bg-card">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${accent}`}>
      <Icon name={icon as any} size={22} variant="outline" className="" />
    </div>
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground font-caption uppercase tracking-wide mb-0.5">{label}</p>
      {loading ? (
        <div className="h-7 w-16 rounded-md bg-muted animate-pulse" />
      ) : (
        <p className="font-heading font-bold text-2xl text-foreground leading-tight">{value}</p>
      )}
      {sub && !loading && (
        <p className="text-xs text-muted-foreground font-caption mt-0.5">{sub}</p>
      )}
    </div>
  </div>
);

// ─── Health Badge ─────────────────────────────────────────────────────────────

const HEALTH_STYLES: Record<string, string> = {
  healthy: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  degraded: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  down: 'bg-error/10 text-error border-error/20',
};

const HEALTH_ICONS: Record<string, string> = {
  healthy: 'CheckCircleIcon',
  degraded: 'ExclamationTriangleIcon',
  down: 'XCircleIcon',
};

interface HealthBadgeProps {
  status: 'healthy' | 'degraded' | 'down';
  label: string;
  t: (key: string, fallback?: string) => string;
}

const HealthBadge: React.FC<HealthBadgeProps> = ({ status, label, t }) => (
  <div className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
    <span className="text-sm font-caption text-foreground">{label}</span>
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${HEALTH_STYLES[status]}`}>
      <Icon name={HEALTH_ICONS[status] as any} size={12} variant="solid" />
      {t(`adminDashboard.health_${status}`, status)}
    </span>
  </div>
);

// ─── Role Badge ───────────────────────────────────────────────────────────────

const ROLE_STYLES: Record<UserRole, string> = {
  user: 'bg-muted text-muted-foreground border-border',
  admin: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  superadmin: 'bg-primary/10 text-primary border-primary/20',
};

const ROLE_ICONS: Record<UserRole, string> = {
  user: 'UserIcon',
  admin: 'ShieldCheckIcon',
  superadmin: 'StarIcon',
};

const RoleBadge: React.FC<{ role: UserRole; label: string }> = ({ role, label }) => (
  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${ROLE_STYLES[role]}`}>
    <Icon name={ROLE_ICONS[role] as any} size={11} variant="solid" className="flex-shrink-0" />
    {label}
  </span>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const AdminDashboardInteractive: React.FC = () => {
  const router = useRouter();
  const { user, userRole } = useAuth();
  const { t } = useLanguage();
  const supabase = createClient();

  const [accessChecked, setAccessChecked] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRoleChanges, setRecentRoleChanges] = useState<RoleChange[]>([]);
  const [health, setHealth] = useState<PlatformHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ─── Access check ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (userRole === null) return;
    if (userRole === 'admin' || userRole === 'superadmin') {
      setHasAccess(true);
    } else {
      setHasAccess(false);
    }
    setAccessChecked(true);
  }, [userRole]);

  // ─── Load dashboard data ──────────────────────────────────────────────────

  const loadDashboardData = useCallback(async () => {
    if (!hasAccess) return;
    setLoading(true);
    setError('');
    try {
      // Fetch all users via existing RPC
      const { data: usersData, error: usersErr } = await supabase.rpc('admin_list_users');
      if (usersErr) throw usersErr;

      const users = (usersData as any[]) || [];
      const totalUsers = users.length;
      const adminCount = users.filter((u) => u.role === 'admin').length;
      const superadminCount = users.filter((u) => u.role === 'superadmin').length;

      // Recent role changes: users updated recently (not created = updated), sorted by updated_at
      const recentChanged = users
        .filter((u) => u.updated_at !== u.created_at)
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 5);
      setRecentRoleChanges(recentChanged);

      // Fetch feature flags
      const { data: flagsData, error: flagsErr } = await supabase
        .from('feature_flags')
        .select('id, enabled_dev, enabled_staging, enabled_prod');
      if (flagsErr) throw flagsErr;

      const flags = (flagsData as any[]) || [];
      const totalFlags = flags.length;
      // Count flags active in at least one environment
      const activeFlags = flags.filter((f) => f.enabled_dev || f.enabled_staging || f.enabled_prod).length;

      setStats({ totalUsers, adminCount, superadminCount, activeFlags, totalFlags });

      // Platform health: probe each service
      const healthResult: PlatformHealth = {
        database: 'healthy',
        auth: 'healthy',
        featureFlags: 'healthy',
      };

      // Check DB health: if we got here, DB is healthy
      if (usersErr || flagsErr) healthResult.database = 'degraded';

      // Check auth health: verify session exists
      const { data: sessionData } = await supabase.auth.getSession();
      healthResult.auth = sessionData?.session ? 'healthy' : 'degraded';

      // Feature flags health: if flags loaded
      healthResult.featureFlags = totalFlags > 0 ? 'healthy' : 'degraded';

      setHealth(healthResult);
    } catch (err: any) {
      setError(err?.message || t('adminDashboard.errorLoading', 'Error loading dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [hasAccess, t]);

  useEffect(() => {
    if (hasAccess) loadDashboardData();
    else if (accessChecked && !hasAccess) setLoading(false);
  }, [hasAccess, accessChecked, loadDashboardData]);

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return iso;
    }
  };

  const roleLabel = (r: UserRole) => t(`adminUsers.role_${r}`, r);

  // ─── Loading spinner ──────────────────────────────────────────────────────

  if (!accessChecked || (loading && !stats)) {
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

  // ─── Access Denied ────────────────────────────────────────────────────────

  if (!hasAccess) {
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

  // ─── Dashboard ────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[960px] mx-auto px-4 py-8 pb-24 md:pb-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Icon name="ChartBarSquareIcon" size={22} variant="outline" className="text-primary" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-2xl text-foreground leading-tight">
                {t('adminDashboard.title', 'Admin Dashboard')}
              </h1>
              <p className="text-sm text-muted-foreground font-caption">
                {t('adminDashboard.subtitle', 'Platform overview and health status')}
              </p>
            </div>
          </div>

          {/* Role badge + back link */}
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            {userRole && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-caption">{t('adminUsers.yourRole')}:</span>
                <RoleBadge role={userRole as UserRole} label={roleLabel(userRole as UserRole)} />
              </div>
            )}
            <Link
              href="/admin-settings"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-caption transition-colors"
            >
              <Icon name="Cog6ToothIcon" size={13} variant="outline" />
              {t('adminDashboard.goToSettings', 'Admin Settings')}
            </Link>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
            <Icon name="ExclamationCircleIcon" size={18} variant="outline" className="text-error flex-shrink-0" />
            <p className="text-sm text-error font-caption flex-1">{error}</p>
            <button
              onClick={loadDashboardData}
              className="text-xs font-caption font-medium text-error hover:underline"
            >
              {t('adminUsers.retry', 'Retry')}
            </button>
          </div>
        )}

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <StatCard
            icon="UsersIcon"
            label={t('adminDashboard.totalUsers', 'Total Users')}
            value={stats?.totalUsers ?? 0}
            sub={`${stats?.adminCount ?? 0} admin · ${stats?.superadminCount ?? 0} superadmin`}
            accent="text-primary bg-primary/10"
            loading={loading}
          />
          <StatCard
            icon="ShieldCheckIcon"
            label={t('adminDashboard.adminCount', 'Admins')}
            value={stats?.adminCount ?? 0}
            sub={t('adminDashboard.adminCountSub', 'admin role')}
            accent="text-blue-500 bg-blue-500/10"
            loading={loading}
          />
          <StatCard
            icon="StarIcon"
            label={t('adminDashboard.superadminCount', 'Superadmins')}
            value={stats?.superadminCount ?? 0}
            sub={t('adminDashboard.superadminCountSub', 'superadmin role')}
            accent="text-violet-500 bg-violet-500/10"
            loading={loading}
          />
          <StatCard
            icon="FlagIcon"
            label={t('adminDashboard.activeFlags', 'Active Flags')}
            value={stats ? `${stats.activeFlags}/${stats.totalFlags}` : '—'}
            sub={t('adminDashboard.activeFlagsSub', 'across all environments')}
            accent="text-emerald-500 bg-emerald-500/10"
            loading={loading}
          />
        </div>

        {/* ── Two-column section ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Platform Health */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <Icon name="HeartIcon" size={17} variant="outline" className="text-emerald-500" />
              </div>
              <h2 className="font-heading font-semibold text-base text-foreground">
                {t('adminDashboard.platformHealth', 'Platform Health')}
              </h2>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                    <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                    <div className="h-6 w-16 rounded-full bg-muted animate-pulse" />
                  </div>
                ))}
              </div>
            ) : health ? (
              <div>
                <HealthBadge status={health.database} label={t('adminDashboard.healthDatabase', 'Database')} t={t} />
                <HealthBadge status={health.auth} label={t('adminDashboard.healthAuth', 'Authentication')} t={t} />
                <HealthBadge status={health.featureFlags} label={t('adminDashboard.healthFeatureFlags', 'Feature Flags')} t={t} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground font-caption py-4 text-center">
                {t('adminDashboard.healthUnavailable', 'Health data unavailable.')}
              </p>
            )}

            {/* Overall status */}
            {health && !loading && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <div className="flex items-center gap-2">
                  {Object.values(health).every((s) => s === 'healthy') ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-caption text-emerald-500 font-medium">
                        {t('adminDashboard.allSystemsOperational', 'All systems operational')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span className="text-xs font-caption text-amber-500 font-medium">
                        {t('adminDashboard.someIssuesDetected', 'Some issues detected')}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Recent Role Changes */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Icon name="ArrowPathIcon" size={17} variant="outline" className="text-amber-500" />
                </div>
                <h2 className="font-heading font-semibold text-base text-foreground">
                  {t('adminDashboard.recentRoleChanges', 'Recent Role Changes')}
                </h2>
              </div>
              <Link
                href="/admin/users"
                className="text-xs font-caption text-primary hover:underline flex items-center gap-1"
              >
                {t('adminDashboard.viewAll', 'View all')}
                <Icon name="ChevronRightIcon" size={12} variant="solid" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <div className="w-8 h-8 rounded-full bg-muted animate-pulse flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-32 rounded bg-muted animate-pulse" />
                      <div className="h-3 w-20 rounded bg-muted animate-pulse" />
                    </div>
                    <div className="h-6 w-16 rounded-full bg-muted animate-pulse" />
                  </div>
                ))}
              </div>
            ) : recentRoleChanges.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Icon name="ClockIcon" size={28} variant="outline" className="text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground font-caption">
                  {t('adminDashboard.noRecentChanges', 'No recent role changes.')}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentRoleChanges.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 py-2.5 border-b border-border/40 last:border-0">
                    {/* Avatar */}
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-primary">
                        {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-caption font-medium text-foreground truncate">
                        {u.full_name || t('adminUsers.noName', 'No name')}
                      </p>
                      <p className="text-xs text-muted-foreground font-caption truncate">{u.email}</p>
                    </div>
                    {/* Role + date */}
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <RoleBadge role={u.role} label={roleLabel(u.role)} />
                      <span className="text-[10px] text-muted-foreground font-caption">{formatDate(u.updated_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Quick Links ── */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/admin/users"
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 group"
          >
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <Icon name="UsersIcon" size={18} variant="outline" className="text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-caption font-semibold text-sm text-foreground">{t('admin.userManagement')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('adminUsers.subtitle')}</p>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="solid" className="text-muted-foreground/50 group-hover:text-primary/60 transition-colors flex-shrink-0" />
          </Link>

          <Link
            href="/admin-settings"
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 group"
          >
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <Icon name="FlagIcon" size={18} variant="outline" className="text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-caption font-semibold text-sm text-foreground">{t('admin.featureFlags')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('admin.featureFlagsDescription')}</p>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="solid" className="text-muted-foreground/50 group-hover:text-primary/60 transition-colors flex-shrink-0" />
          </Link>

          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <Icon name="ArrowPathIcon" size={18} variant="outline" className={`text-muted-foreground group-hover:text-primary transition-colors ${loading ? 'animate-spin' : ''}`} />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="font-caption font-semibold text-sm text-foreground">{t('adminDashboard.refresh', 'Refresh Data')}</p>
              <p className="text-xs text-muted-foreground font-caption">{t('adminDashboard.refreshSub', 'Reload all platform stats')}</p>
            </div>
          </button>
        </div>

      </main>
    </div>
  );
};

export default AdminDashboardInteractive;
