'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Icon from '@/components/ui/AppIcon';
import NotificationCenter from './NotificationCenter';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface NavItem {
  labelKey: string;
  path: string;
  icon: string;
  iconSolid: string;
}

const navItems: NavItem[] = [
  { labelKey: 'nav.dashboard', path: '/home-dashboard', icon: 'HomeIcon', iconSolid: 'HomeIcon' },
  { labelKey: 'nav.transactions', path: '/transactions-management', icon: 'ArrowsRightLeftIcon', iconSolid: 'ArrowsRightLeftIcon' },
  { labelKey: 'nav.accounts', path: '/accounts', icon: 'BuildingLibraryIcon', iconSolid: 'BuildingLibraryIcon' },
  { labelKey: 'nav.cards', path: '/credit-cards-management', icon: 'CreditCardIcon', iconSolid: 'CreditCardIcon' },
  { labelKey: 'nav.budgets', path: '/budgets', icon: 'ChartPieIcon', iconSolid: 'ChartPieIcon' },
  { labelKey: 'nav.categories', path: '/categories', icon: 'TagIcon', iconSolid: 'TagIcon' },
  { labelKey: 'nav.profile', path: '/profile', icon: 'UserCircleIcon', iconSolid: 'UserCircleIcon' },
  { labelKey: 'nav.admin', path: '/admin-settings', icon: 'Cog6ToothIcon', iconSolid: 'Cog6ToothIcon' },
];

const NavigationContainer = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut, user, userRole } = useAuth();
  const { theme, setTheme } = useTheme();
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setLoggingOut(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');

  const visibleNavItems = navItems.filter((item) => {
    if (item.path === '/admin-settings') {
      return userRole === 'admin' || userRole === 'superadmin';
    }
    return true;
  });

  const themeOptions: { value: 'light' | 'dark' | 'system'; labelKey: string; icon: string }[] = [
    { value: 'light', labelKey: 'common.themeLight', icon: 'SunIcon' },
    { value: 'dark', labelKey: 'common.themeDark', icon: 'MoonIcon' },
    { value: 'system', labelKey: 'common.themeSystem', icon: 'ComputerDesktopIcon' },
  ];

  const currentThemeIcon = theme === 'dark' ? 'MoonIcon' : theme === 'light' ? 'SunIcon' : 'ComputerDesktopIcon';

  return (
    <>
      {/* Desktop Top Navigation */}
      <header
        className={`fixed top-0 left-0 right-0 z-[100] backdrop-blur-[16px] bg-[rgba(248,248,251,0.85)] dark:bg-[rgba(15,20,40,0.82)] border-b border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${
          scrolled ? 'shadow-brand-md' : ''
        }`}
        style={{ height: '64px', WebkitBackdropFilter: 'blur(16px)' }}
      >
        <div className="max-w-[1200px] mx-auto h-full flex items-center justify-between px-4">
          {/* Logo */}
          <Link
            href="/home-dashboard"
            className="flex items-center gap-2 flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
            aria-label={t('nav.dashboard')}
          >
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M9 2L3 6V16H7V11H11V16H15V6L9 2Z" fill="white" />
                <path d="M9 2L15 6" stroke="white" strokeWidth="0.5" strokeOpacity="0.4" />
                <circle cx="9" cy="8.5" r="1.5" fill="white" fillOpacity="0.7" />
              </svg>
            </div>
            <span className="font-heading font-semibold text-lg text-foreground hidden sm:block leading-none">
              FinanceOS
            </span>
          </Link>

          {/* Desktop Tab Navigation */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label={t('nav.dashboard')}
            role="navigation"
          >
            {visibleNavItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  prefetch={true}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-caption font-medium transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] ${
                    active
                      ? 'text-primary bg-[rgba(99,102,241,0.12)] dark:bg-[rgba(129,140,248,0.15)] border border-[rgba(99,102,241,0.20)] dark:border-[rgba(129,140,248,0.18)] backdrop-blur-[8px]'
                      : 'text-foreground opacity-[45%] hover:bg-[rgba(0,0,0,0.04)] hover:opacity-100 hover:backdrop-blur-none transition-all duration-150 ease-out'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon
                    name={item.icon as any}
                    size={18}
                    variant={active ? 'solid' : 'outline'}
                    className={active ? 'text-primary' : 'text-foreground'}
                  />
                  <span>{t(item.labelKey)}</span>
                  {active && (
                    <span
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#6366F1] dark:bg-[#818CF8] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <div className="relative">
              <button
                onClick={() => setThemeMenuOpen((v) => !v)}
                className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
                aria-label={t('common.theme')}
                title={t('common.theme')}
              >
                <Icon name={currentThemeIcon as any} size={18} variant="outline" />
              </button>
              {themeMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-[49]"
                    onClick={() => setThemeMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 top-11 z-[50] bg-card border border-border rounded-md shadow-brand-md py-1 min-w-[140px]">
                    {themeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => { setTheme(opt.value); setThemeMenuOpen(false); }}
                        className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-caption transition-all duration-[250ms] hover:bg-muted ${
                          theme === opt.value ? 'text-primary font-medium' : 'text-foreground'
                        }`}
                      >
                        <Icon name={opt.icon as any} size={16} variant={theme === opt.value ? 'solid' : 'outline'} />
                        {t(opt.labelKey)}
                        {theme === opt.value && (
                          <Icon name="CheckIcon" size={14} variant="solid" className="ml-auto text-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <NotificationCenter />
            <Link
              href="/profile"
              className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
              aria-label={t('nav.profile')}
            >
              <Icon name="UserIcon" size={18} variant="outline" />
            </Link>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-error/10 hover:text-error transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] disabled:opacity-50"
              aria-label={t('common.logout')}
              title={t('common.logout')}
            >
              {loggingOut ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <Icon name="ArrowRightOnRectangleIcon" size={18} variant="outline" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-[100] bg-[rgba(248,248,251,0.85)] dark:bg-[rgba(15,20,40,0.82)] backdrop-blur-[16px] border-t border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] md:hidden"
        style={{ height: '72px', WebkitBackdropFilter: 'blur(16px)' }}
        aria-label={t('nav.dashboard')}
        role="navigation"
      >
        <div className="h-full flex items-stretch justify-around">
          {visibleNavItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex flex-col items-center justify-center gap-1 flex-1 min-w-0 px-1 transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:scale-[0.95] ${
                  active
                    ? 'text-primary bg-[rgba(99,102,241,0.10)] rounded-[12px]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon
                  name={item.icon as any}
                  size={22}
                  variant={active ? 'solid' : 'outline'}
                  className={active ? 'text-primary' : 'text-muted-foreground opacity-[45%]'}
                />
                <span className={`text-[10px] font-caption font-medium truncate max-w-full ${
                  active ? '' : 'opacity-[45%]'
                }`}>
                  {t(item.labelKey)}
                </span>
                {active && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default NavigationContainer;