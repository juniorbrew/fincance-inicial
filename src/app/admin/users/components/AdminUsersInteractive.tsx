'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { createClient } from '@/lib/supabase/client';

// ─── Types ───────────────────────────────────────────────────────────────────

type UserRole = 'user' | 'admin' | 'superadmin';

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

type SortOrder = 'newest' | 'oldest';
type FilterRole = 'all' | UserRole;

// ─── Role Badge ──────────────────────────────────────────────────────────────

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

interface RoleBadgeProps {
  role: UserRole;
  label: string;
}

const RoleBadge: React.FC<RoleBadgeProps> = ({ role, label }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${ROLE_STYLES[role]}`}
  >
    <Icon name={ROLE_ICONS[role] as any} size={11} variant="solid" className="flex-shrink-0" />
    {label}
  </span>
);

// ─── Confirmation Modal ───────────────────────────────────────────────────────

interface ConfirmModalProps {
  user: AdminUser;
  newRole: UserRole;
  onConfirm: () => void;
  onCancel: () => void;
  saving: boolean;
  t: (key: string, fallback?: string) => string;
  callerRole: UserRole;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  user,
  newRole,
  onConfirm,
  onCancel,
  saving,
  t,
  callerRole,
}) => {
  const roleLabel = (r: UserRole) => t(`adminUsers.role_${r}`, r);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={!saving ? onCancel : undefined}
      />
      <div className="relative z-10 w-full max-w-md bg-card border border-border rounded-2xl shadow-xl p-6">
        <div className="flex items-start gap-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
            <Icon name="ExclamationTriangleIcon" size={22} variant="outline" className="text-amber-500" />
          </div>
          <div>
            <h3 className="font-heading font-semibold text-base text-foreground">
              {t('adminUsers.confirmRoleChange', 'Confirm Role Change')}
            </h3>
            <p className="text-sm text-muted-foreground font-caption mt-1 leading-relaxed">
              {t('adminUsers.confirmRoleChangeDesc', 'You are about to change the role of')}{' '}
              <span className="font-semibold text-foreground">{user.full_name || user.email}</span>{' '}
              {t('adminUsers.from', 'from')}{' '}
              <span className="font-mono font-semibold">{roleLabel(user.role)}</span>{' '}
              {t('adminUsers.to', 'to')}{' '}
              <span className="font-mono font-semibold">{roleLabel(newRole)}</span>.
            </p>
          </div>
        </div>

        {callerRole === 'admin' && newRole === 'admin' && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/5 border border-blue-500/15 mb-4">
            <Icon name="InformationCircleIcon" size={16} variant="outline" className="text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-500 font-caption leading-relaxed">
              {t('adminUsers.adminPromoteNote', 'This user will gain access to the admin panel.')}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-caption font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-200 disabled:opacity-50"
          >
            {t('common.cancel', 'Cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-caption font-semibold bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.97] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Icon name="CheckIcon" size={15} variant="solid" />
            )}
            {saving ? t('common.saving', 'Saving...') : t('common.confirm', 'Confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const AdminUsersInteractive: React.FC = () => {
  const router = useRouter();
  const { user, userRole } = useAuth();
  const { t } = useLanguage();
  const supabase = createClient();

  // Access control
  const [accessChecked, setAccessChecked] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);

  // Data
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<FilterRole>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  // Role update
  const [pendingUpdate, setPendingUpdate] = useState<{ user: AdminUser; newRole: UserRole } | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // ─── Access check ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (userRole === null) return; // still loading
    if (userRole === 'admin' || userRole === 'superadmin') {
      setHasAccess(true);
    } else {
      setHasAccess(false);
    }
    setAccessChecked(true);
  }, [userRole]);

  // ─── Load users ───────────────────────────────────────────────────────────

  const loadUsers = useCallback(async () => {
    if (!hasAccess) return;
    setLoading(true);
    setError('');
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_list_users');
      if (rpcError) throw rpcError;
      setUsers((data as AdminUser[]) || []);
    } catch (err: any) {
      setError(err?.message || t('adminUsers.errorLoading', 'Error loading users.'));
    } finally {
      setLoading(false);
    }
  }, [hasAccess, t]);

  useEffect(() => {
    if (hasAccess) loadUsers();
    else if (accessChecked && !hasAccess) setLoading(false);
  }, [hasAccess, accessChecked, loadUsers]);

  // ─── Toast helper ─────────────────────────────────────────────────────────

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // ─── Role update ──────────────────────────────────────────────────────────

  const handleRoleSelect = (targetUser: AdminUser, newRole: UserRole) => {
    if (newRole === targetUser.role) return;
    setPendingUpdate({ user: targetUser, newRole });
  };

  const handleConfirmRoleChange = async () => {
    if (!pendingUpdate) return;
    setSaving(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_update_user_role', {
        target_user_id: pendingUpdate.user.id,
        new_role: pendingUpdate.newRole,
      });
      if (rpcError) throw rpcError;
      // Update local state
      setUsers((prev) =>
        prev.map((u) =>
          u.id === pendingUpdate.user.id ? { ...u, role: pendingUpdate.newRole } : u
        )
      );
      showToast('success', t('adminUsers.roleUpdateSuccess', 'Role updated successfully.'));
    } catch (err: any) {
      showToast('error', err?.message || t('adminUsers.roleUpdateError', 'Failed to update role.'));
    } finally {
      setSaving(false);
      setPendingUpdate(null);
    }
  };

  // ─── Filtered & sorted users ──────────────────────────────────────────────

  const filteredUsers = useMemo(() => {
    let result = [...users];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) =>
          u.full_name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q)
      );
    }

    // Role filter
    if (filterRole !== 'all') {
      result = result.filter((u) => u.role === filterRole);
    }

    // Sort
    result.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [users, search, filterRole, sortOrder]);

  // ─── Available roles for a given user (based on caller's role) ────────────

  const getAvailableRoles = (targetUser: AdminUser): UserRole[] => {
    if (userRole === 'superadmin') return ['user', 'admin', 'superadmin'];
    // admin: cannot touch superadmin users, cannot assign superadmin
    if (targetUser.role === 'superadmin') return []; // no options — locked
    return ['user', 'admin'];
  };

  const roleLabel = (r: UserRole) => t(`adminUsers.role_${r}`, r);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // ─── Loading state ────────────────────────────────────────────────────────

  if (!accessChecked || (accessChecked && hasAccess && loading && users.length === 0)) {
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

  // ─── Access denied ────────────────────────────────────────────────────────

  if (accessChecked && !hasAccess) {
    return (
      <div className="min-h-screen bg-background">
        <NavigationContainer />
        <main className="max-w-[600px] mx-auto px-4 py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-6">
            <Icon name="ShieldExclamationIcon" size={32} variant="outline" className="text-error" />
          </div>
          <h1 className="font-heading font-semibold text-2xl text-foreground mb-3">
            {t('admin.accessDenied', 'Access Denied')}
          </h1>
          <p className="text-muted-foreground font-caption text-sm leading-relaxed mb-8">
            {t('admin.accessDeniedDescription', 'You do not have permission to access this area.')}
          </p>
          <button
            onClick={() => router.push('/home-dashboard')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-caption font-medium text-sm hover:bg-primary/90 transition-all active:scale-[0.97]"
          >
            <Icon name="HomeIcon" size={16} variant="outline" />
            {t('admin.goBack', 'Back to Dashboard')}
          </button>
        </main>
      </div>
    );
  }

  // ─── Main panel ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-caption font-medium transition-all duration-300 ${
            toast.type === 'success' ?'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' :'bg-error/10 border-error/20 text-error'
          }`}
        >
          <Icon
            name={toast.type === 'success' ? 'CheckCircleIcon' : 'ExclamationCircleIcon'}
            size={16}
            variant="solid"
          />
          {toast.message}
        </div>
      )}

      {/* Confirmation modal */}
      {pendingUpdate && (
        <ConfirmModal
          user={pendingUpdate.user}
          newRole={pendingUpdate.newRole}
          onConfirm={handleConfirmRoleChange}
          onCancel={() => setPendingUpdate(null)}
          saving={saving}
          t={t}
          callerRole={userRole as UserRole}
        />
      )}

      <main className="max-w-[1080px] mx-auto px-4 py-8 pb-24 md:pb-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-caption mb-4">
            <Link
              href="/admin-settings"
              className="hover:text-foreground transition-colors"
            >
              {t('admin.title', 'Admin')}
            </Link>
            <Icon name="ChevronRightIcon" size={14} variant="solid" className="text-muted-foreground/50" />
            <span className="text-foreground">{t('adminUsers.title', 'User Management')}</span>
          </div>

          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Icon name="UsersIcon" size={22} variant="outline" className="text-primary" />
              </div>
              <div>
                <h1 className="font-heading font-semibold text-2xl text-foreground leading-tight">
                  {t('adminUsers.title', 'User Management')}
                </h1>
                <p className="text-sm text-muted-foreground font-caption">
                  {t('adminUsers.subtitle', 'View and manage platform user roles.')}
                </p>
              </div>
            </div>

            {/* Role badge for current admin */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-caption">
                {t('adminUsers.yourRole', 'Your role')}:
              </span>
              <RoleBadge role={userRole as UserRole} label={roleLabel(userRole as UserRole)} />
            </div>
          </div>
        </div>

        {/* Filters bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Icon
              name="MagnifyingGlassIcon"
              size={16}
              variant="outline"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('adminUsers.searchPlaceholder', 'Search by name or email...')}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm font-caption text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
            />
          </div>

          {/* Role filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value as FilterRole)}
            className="px-3 py-2.5 rounded-xl border border-border bg-card text-sm font-caption text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all cursor-pointer"
          >
            <option value="all">{t('adminUsers.allRoles', 'All roles')}</option>
            <option value="user">{roleLabel('user')}</option>
            <option value="admin">{roleLabel('admin')}</option>
            <option value="superadmin">{roleLabel('superadmin')}</option>
          </select>

          {/* Sort */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="px-3 py-2.5 rounded-xl border border-border bg-card text-sm font-caption text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all cursor-pointer"
          >
            <option value="newest">{t('adminUsers.sortNewest', 'Newest first')}</option>
            <option value="oldest">{t('adminUsers.sortOldest', 'Oldest first')}</option>
          </select>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <span className="text-xs text-muted-foreground font-caption">
            {filteredUsers.length}{' '}
            {t('adminUsers.usersFound', 'users found')}
            {users.length !== filteredUsers.length && ` (${users.length} ${t('adminUsers.total', 'total')})`}
          </span>
          {(search || filterRole !== 'all') && (
            <button
              onClick={() => { setSearch(''); setFilterRole('all'); }}
              className="text-xs text-primary font-caption hover:underline"
            >
              {t('common.reset', 'Reset')} {t('common.filter', 'filter').toLowerCase()}
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-error/10 border border-error/20 mb-4">
            <Icon name="ExclamationCircleIcon" size={18} variant="outline" className="text-error flex-shrink-0" />
            <p className="text-sm text-error font-caption">{error}</p>
            <button
              onClick={loadUsers}
              className="ml-auto text-xs text-error font-caption underline hover:no-underline"
            >
              {t('adminUsers.retry', 'Retry')}
            </button>
          </div>
        )}

        {/* Table */}
        {!error && (
          <div className="rounded-xl border border-border overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-5 py-3.5 font-caption font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                      {t('adminUsers.colUser', 'User')}
                    </th>
                    <th className="text-left px-5 py-3.5 font-caption font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                      {t('adminUsers.colEmail', 'Email')}
                    </th>
                    <th className="text-left px-5 py-3.5 font-caption font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                      {t('adminUsers.colRole', 'Role')}
                    </th>
                    <th className="text-left px-5 py-3.5 font-caption font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                      {t('adminUsers.colCreated', 'Created')}
                    </th>
                    <th className="text-right px-5 py-3.5 font-caption font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                      {t('common.actions', 'Actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 && !loading && (
                    <tr>
                      <td colSpan={5} className="text-center py-16 text-muted-foreground font-caption text-sm">
                        {t('adminUsers.noUsers', 'No users found.')}
                      </td>
                    </tr>
                  )}
                  {filteredUsers.map((u, idx) => {
                    const availableRoles = getAvailableRoles(u);
                    const isSelf = u.id === user?.id;
                    const isLocked = isSelf || availableRoles.length === 0;

                    return (
                      <tr
                        key={u.id}
                        className={`border-b border-border/50 transition-colors hover:bg-muted/20 ${
                          idx % 2 === 0 ? 'bg-card' : 'bg-muted/10'
                        }`}
                      >
                        {/* User */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-semibold text-primary">
                                {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="font-caption font-medium text-foreground text-sm leading-tight">
                                {u.full_name || <span className="text-muted-foreground italic">{t('adminUsers.noName', 'No name')}</span>}
                              </p>
                              {isSelf && (
                                <span className="text-[10px] font-mono text-primary">
                                  {t('adminUsers.you', 'you')}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="px-5 py-4">
                          <span className="font-caption text-sm text-muted-foreground">{u.email}</span>
                        </td>

                        {/* Role */}
                        <td className="px-5 py-4">
                          <RoleBadge role={u.role} label={roleLabel(u.role)} />
                        </td>

                        {/* Created */}
                        <td className="px-5 py-4">
                          <span className="font-caption text-sm text-muted-foreground">
                            {formatDate(u.created_at)}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4 text-right">
                          {isLocked ? (
                            <span className="text-xs text-muted-foreground/50 font-caption italic">
                              {isSelf
                                ? t('adminUsers.cannotEditSelf', 'Cannot edit self')
                                : t('adminUsers.locked', 'Locked')}
                            </span>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              {availableRoles
                                .filter((r) => r !== u.role)
                                .map((r) => (
                                  <button
                                    key={r}
                                    onClick={() => handleRoleSelect(u, r)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-caption font-medium border transition-all duration-200 hover:scale-[1.02] active:scale-[0.97] ${
                                      r === 'superadmin' ?'bg-primary/5 border-primary/20 text-primary hover:bg-primary/10'
                                        : r === 'admin' ?'bg-blue-500/5 border-blue-500/20 text-blue-500 hover:bg-blue-500/10' :'bg-muted border-border text-muted-foreground hover:text-foreground hover:bg-muted/80'
                                    }`}
                                  >
                                    <Icon name={ROLE_ICONS[r] as any} size={11} variant="solid" />
                                    {t('adminUsers.setRole', 'Set')} {roleLabel(r)}
                                  </button>
                                ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-border">
              {filteredUsers.length === 0 && !loading && (
                <div className="text-center py-16 text-muted-foreground font-caption text-sm">
                  {t('adminUsers.noUsers', 'No users found.')}
                </div>
              )}
              {filteredUsers.map((u) => {
                const availableRoles = getAvailableRoles(u);
                const isSelf = u.id === user?.id;
                const isLocked = isSelf || availableRoles.length === 0;

                return (
                  <div key={u.id} className="p-4 bg-card">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-semibold text-primary">
                            {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-caption font-medium text-foreground text-sm">
                            {u.full_name || <span className="text-muted-foreground italic">{t('adminUsers.noName', 'No name')}</span>}
                          </p>
                          <p className="text-xs text-muted-foreground font-caption">{u.email}</p>
                        </div>
                      </div>
                      <RoleBadge role={u.role} label={roleLabel(u.role)} />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-caption">
                        {formatDate(u.created_at)}
                      </span>
                      {!isLocked && (
                        <div className="flex items-center gap-1">
                          {availableRoles
                            .filter((r) => r !== u.role)
                            .map((r) => (
                              <button
                                key={r}
                                onClick={() => handleRoleSelect(u, r)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-caption font-medium border transition-all duration-200 ${
                                  r === 'superadmin' ?'bg-primary/5 border-primary/20 text-primary'
                                    : r === 'admin' ?'bg-blue-500/5 border-blue-500/20 text-blue-500' :'bg-muted border-border text-muted-foreground'
                                }`}
                              >
                                <Icon name={ROLE_ICONS[r] as any} size={10} variant="solid" />
                                {roleLabel(r)}
                              </button>
                            ))}
                        </div>
                      )}
                      {isSelf && (
                        <span className="text-xs text-muted-foreground/50 font-caption italic">
                          {t('adminUsers.cannotEditSelf', 'Cannot edit self')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Loading overlay for refresh */}
        {loading && users.length > 0 && (
          <div className="flex items-center justify-center py-8">
            <svg className="animate-spin h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminUsersInteractive;
