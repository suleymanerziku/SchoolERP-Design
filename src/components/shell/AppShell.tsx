import React, {useMemo, useState} from 'react';
import {
  Activity,
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  Clock,
  Component,
  FileSearch,
  Hash,
  KeyRound,
  Languages,
  ListChecks,
  LogOut,
  Menu,
  Palette,
  Puzzle,
  RefreshCw,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Button,
  Drawer,
  EthDateDisplay,
  Message,
  Select,
  Tag,
  useToast,
} from '../prime';
import {Locale, useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';
import {DEMO_ROLE_META} from '../../mock/adminData';
import {CampusScope, DemoRole, PermissionCode} from '../../types/admin';

export type TenantRouteId =
  | 'adminCampuses'
  | 'adminUsers'
  | 'adminRoles'
  | 'adminSettings'
  | 'adminModules'
  | 'adminNumbering'
  | 'adminLanguages'
  | 'adminCalendar'
  | 'adminReferenceData'
  | 'adminJobs'
  | 'adminIntegration'
  | 'adminAudit'
  | 'adminAuthFlows'
  | 'adminProfile'
  | 'designTokens'
  | 'componentInventory';

interface TenantNavItem {
  id: TenantRouteId;
  labelKey: string;
  groupKey: string;
  requiredPerm?: PermissionCode;
  icon: React.ReactNode;
}

const TENANT_NAV_ITEMS: TenantNavItem[] = [
  {
    id: 'adminCampuses',
    labelKey: 'cep.nav.campuses',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.campuses.read',
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    id: 'adminUsers',
    labelKey: 'cep.nav.users',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.users.read',
    icon: <Users className="h-4 w-4" />,
  },
  {
    id: 'adminRoles',
    labelKey: 'cep.nav.roles',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.roles.read',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    id: 'adminSettings',
    labelKey: 'cep.nav.settings',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.settings.read',
    icon: <Settings className="h-4 w-4" />,
  },
  {
    id: 'adminModules',
    labelKey: 'cep.nav.modules',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.modules.read',
    icon: <Puzzle className="h-4 w-4" />,
  },
  {
    id: 'adminNumbering',
    labelKey: 'cep.nav.numbering',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.numbering.read',
    icon: <Hash className="h-4 w-4" />,
  },
  {
    id: 'adminLanguages',
    labelKey: 'cep.nav.languages',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.localization.read',
    icon: <Languages className="h-4 w-4" />,
  },
  {
    id: 'adminCalendar',
    labelKey: 'cep.nav.calendar',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.calendar.read',
    icon: <CalendarDays className="h-4 w-4" />,
  },
  {
    id: 'adminReferenceData',
    labelKey: 'cep.nav.referenceData',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.lookups.read',
    icon: <ListChecks className="h-4 w-4" />,
  },
  {
    id: 'adminJobs',
    labelKey: 'cep.nav.jobs',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.jobs.read',
    icon: <Clock className="h-4 w-4" />,
  },
  {
    id: 'adminIntegration',
    labelKey: 'cep.nav.integrationMonitor',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.events.read',
    icon: <Activity className="h-4 w-4" />,
  },
  {
    id: 'adminAudit',
    labelKey: 'cep.nav.audit',
    groupKey: 'cep.nav.administration',
    requiredPerm: 'cep.audit.read',
    icon: <FileSearch className="h-4 w-4" />,
  },
  {
    id: 'adminAuthFlows',
    labelKey: 'cep.nav.authFlows',
    groupKey: 'cep.nav.administration',
    icon: <KeyRound className="h-4 w-4" />,
  },
  {
    id: 'adminProfile',
    labelKey: 'cep.nav.myProfile',
    groupKey: 'cep.nav.administration',
    icon: <UserCheck className="h-4 w-4" />,
  },
  {
    id: 'designTokens',
    labelKey: 'nav.items.designTokens',
    groupKey: 'nav.groups.designSystem',
    icon: <Palette className="h-4 w-4" />,
  },
  {
    id: 'componentInventory',
    labelKey: 'nav.items.componentInventory',
    groupKey: 'nav.groups.designSystem',
    icon: <Component className="h-4 w-4" />,
  },
];

interface AppShellProps {
  activeRoute: TenantRouteId;
  onNavigate: (route: TenantRouteId) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const {t, locale, setLocale} = useI18n();
  const toast = useToast();
  const {
    activeRole,
    setActiveRole,
    activeCampus,
    setActiveCampus,
    allowedCampuses,
    hasPermission,
    isOffline,
    setIsOffline,
    approvals,
  } = useAdminState();

  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const profile = DEMO_ROLE_META[activeRole];
  const hasMultipleCampuses = allowedCampuses.length > 1;

  const visibleNavItems = useMemo(
    () =>
      TENANT_NAV_ITEMS.filter(
        (item) => !item.requiredPerm || hasPermission(item.requiredPerm),
      ),
    [activeRole],
  );

  const groupedNav = useMemo(() => {
    const groups = new Map<string, TenantNavItem[]>();
    for (const item of visibleNavItems) {
      const existing = groups.get(item.groupKey) ?? [];
      existing.push(item);
      groups.set(item.groupKey, existing);
    }
    return Array.from(groups.entries());
  }, [visibleNavItems]);

  const mobilePrimaryItems = useMemo(() => visibleNavItems.slice(0, 4), [visibleNavItems]);
  const pendingApprovalCount = approvals.filter((a) => a.status === 'Pending approval').length;

  const campusOptions = useMemo(() => {
    const opts: Array<{label: string; value: CampusScope}> = [];
    if (hasMultipleCampuses) {
      opts.push({label: t('cep.campuses.allMyCampuses'), value: 'all'});
    }
    for (const code of allowedCampuses) {
      opts.push({
        label: code === 'MAIN' ? t('campuses.main') : code === 'BOLE' ? t('campuses.bole') : code,
        value: code,
      });
    }
    return opts;
  }, [allowedCampuses, hasMultipleCampuses, t]);

  const handleSyncNow = () => {
    setIsSyncing(true);
    window.setTimeout(() => {
      setIsSyncing(false);
      setIsOffline(false);
      toast.add({
        severity: 'success',
        summary: t('offline.syncedToast'),
      });
    }, 650);
  };

  const handleNavClick = (id: TenantRouteId) => {
    onNavigate(id);
    setMoreDrawerOpen(false);
  };

  const activeCampusDisplay =
    activeCampus === 'all'
      ? t('cep.campuses.allMyCampuses')
      : activeCampus === 'MAIN'
      ? t('campuses.main')
      : activeCampus === 'BOLE'
      ? t('campuses.bole')
      : activeCampus;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-ground)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] md:h-[60px] bg-[var(--surface-card)] border-b border-[var(--surface-border)] px-3 md:px-5 flex items-center justify-between gap-2 md:gap-4">
        {/* Zone 1: Tenant School Emblem + Brand Name + Domain */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            aria-hidden="true"
            className="h-8 w-8 rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)] flex items-center justify-center shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="font-bold text-sm md:text-base text-[var(--text-primary)] truncate block">
              <span className="sm:hidden">{t('app.shortName')}</span>
              <span className="hidden sm:inline">{t('app.brandName')}</span>
            </span>
            <span className="hidden xl:block text-[11px] font-mono text-[var(--text-muted)] leading-none">
              selam.ethioschool.et
            </span>
          </div>
        </div>

        {/* Zone 2 & 3: Active Campus (always shown on every admin screen), Language, Notifications, User Menu */}
        <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
          {hasMultipleCampuses ? (
            <div className="hidden sm:block w-48">
              <Select<CampusScope>
                id="topbar-campus-switcher"
                ariaLabel={t('campuses.label')}
                size="sm"
                value={activeCampus}
                options={campusOptions}
                onChange={setActiveCampus}
              />
            </div>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] text-xs font-medium text-[var(--text-primary)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--brand-primary-text)]" aria-hidden="true" />
              <span>{activeCampusDisplay}</span>
            </div>
          )}

          {/* Language Switcher */}
          <div className="w-[100px] sm:w-[132px]">
            <Select<string>
              id="topbar-language-switcher"
              ariaLabel={t('language.label')}
              size="sm"
              value={locale}
              onChange={(val) => {
                if (val === 'en' || val === 'am') {
                  setLocale(val as Locale);
                }
              }}
              options={[
                {label: t('language.en'), value: 'en'},
                {label: t('language.am'), value: 'am'},
                {label: t('language.om'), value: 'om', disabled: true},
              ]}
            />
          </div>

          {/* Notifications Bell */}
          <button
            type="button"
            onClick={() => setNotifDrawerOpen(true)}
            aria-label={t('shell.notifications')}
            className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {pendingApprovalCount > 0 && (
              <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[var(--status-danger-text)] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums-money">
                {pendingApprovalCount}
              </span>
            )}
          </button>

          {/* User Menu Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className="min-h-[44px] px-2 md:px-2.5 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <span className="h-7 w-7 rounded-full bg-[var(--brand-primary-soft)] border border-[var(--brand-primary-border)] text-[var(--brand-primary-text)] text-xs font-semibold flex items-center justify-center shrink-0">
                {profile.actorNameEn.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden md:flex flex-col text-left leading-tight max-w-[130px]">
                <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {locale === 'am' ? profile.actorNameAm : profile.actorNameEn}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] truncate">
                  {locale === 'am' ? profile.nameAm : profile.nameEn}
                </span>
              </span>
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)] hidden sm:block" aria-hidden="true" />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-60 z-50 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-overlay)] py-1.5"
                >
                  <div className="px-3.5 py-2 border-b border-[var(--surface-border)]">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {locale === 'am' ? profile.actorNameAm : profile.actorNameEn}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{profile.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onNavigate('adminProfile');
                    }}
                    className="w-full min-h-[44px] px-3.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>{t('shell.profile')}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onNavigate('adminAuthFlows');
                    }}
                    className="w-full min-h-[44px] px-3.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-2.5 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>{t('cep.nav.authFlows')}</span>
                  </button>
                  <div className="my-1 border-t border-[var(--surface-border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      toast.add({
                        severity: 'info',
                        summary: t('shell.signedOutToast'),
                      });
                    }}
                    className="w-full min-h-[44px] px-3.5 text-left text-sm text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] inline-flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t('shell.signOut')}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Offline Banner */}
      {isOffline && (
        <div className="px-3 md:px-5 pt-3 bg-[var(--surface-ground)]">
          <Message
            severity="warn"
            icon={<WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />}
            action={
              <Button
                label={isSyncing ? t('offline.syncing') : t('offline.syncNow')}
                size="sm"
                variant="outlined"
                severity="warn"
                loading={isSyncing}
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={handleSyncNow}
              />
            }
          >
            {t('offline.bannerMessage')}
          </Message>
        </div>
      )}

      {/* Body Layout: Desktop Left Sidebar + Fluid Workspace */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Left Sidebar */}
        <aside
          aria-label={t('shell.navigation')}
          className="hidden md:flex flex-col w-[264px] shrink-0 bg-[var(--surface-card)] border-r border-[var(--surface-border)]"
        >
          <div className="p-3.5 border-b border-[var(--surface-border)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>{activeCampusDisplay}</span>
            </span>
            <span className="text-[var(--text-muted)]">{t('app.academicYear')}</span>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-5">
            {groupedNav.map(([groupKey, items]) => (
              <div key={groupKey}>
                <h2 className="px-2.5 mb-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  {t(groupKey)}
                </h2>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = activeRoute === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full min-h-[44px] px-2.5 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] font-semibold border border-[var(--brand-primary-border)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="shrink-0" aria-hidden="true">
                              {item.icon}
                            </span>
                            <span className="leading-snug">{t(item.labelKey)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 flex flex-col pb-20 md:pb-8">
          {/* Prototype Controls Toolbar (6 Demo Roles with Permission Code Tooltips + Offline Toggle + Mobile Campus) */}
          <div className="bg-[var(--surface-card)] border-b border-[var(--surface-border)] px-3 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                {t('app.prototypeBanner')} · {t('app.roleLabel')}:
              </span>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t('app.roleLabel')}>
                {(Object.keys(DEMO_ROLE_META) as DemoRole[]).map((role) => {
                  const meta = DEMO_ROLE_META[role];
                  const selected = activeRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      title={meta.permissions.join(', ')}
                      onClick={() => setActiveRole(role)}
                      aria-pressed={selected}
                      className={`min-h-[38px] md:min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-[var(--radius-md)] transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {locale === 'am' ? meta.nameAm : meta.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasMultipleCampuses ? (
                <div className="sm:hidden w-40">
                  <Select<CampusScope>
                    id="proto-campus-switcher"
                    ariaLabel={t('campuses.label')}
                    size="sm"
                    value={activeCampus}
                    options={campusOptions}
                    onChange={setActiveCampus}
                  />
                </div>
              ) : (
                <span className="sm:hidden text-xs font-medium px-2 py-1 rounded bg-[var(--surface-subtle)]">
                  {activeCampusDisplay}
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsOffline(!isOffline)}
                aria-pressed={isOffline}
                className={`min-h-[38px] md:min-h-[34px] px-3 py-1 rounded-[var(--radius-md)] text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer whitespace-nowrap ${
                  isOffline
                    ? 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-text)]'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border-strong)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                {isOffline ? (
                  <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{isOffline ? t('offline.statusOffline') : t('offline.statusOnline')}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 p-4 md:p-6 max-w-[1280px] w-full mx-auto min-w-0">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label={t('shell.navigation')}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[56px] bg-[var(--surface-card)] border-t border-[var(--surface-border)] grid grid-cols-5"
      >
        {mobilePrimaryItems.map((item) => {
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] cursor-pointer ${
                isActive
                  ? 'text-[var(--brand-primary-text)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="truncate max-w-[66px] leading-tight">{t(item.labelKey)}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreDrawerOpen(true)}
          aria-expanded={moreDrawerOpen}
          className="min-h-[44px] px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] text-[var(--text-secondary)] cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span className="truncate max-w-[66px] leading-tight">{t('shell.moreMenu')}</span>
        </button>
      </nav>

      {/* Mobile "More" Navigation Drawer */}
      <Drawer
        visible={moreDrawerOpen}
        onHide={() => setMoreDrawerOpen(false)}
        header={t('shell.navigation')}
        position="left"
        closeLabel={t('shell.closeMenu')}
      >
        <div className="space-y-5">
          {groupedNav.map(([groupKey, items]) => (
            <div key={groupKey}>
              <h3 className="px-2 mb-1.5 text-xs font-semibold text-[var(--text-muted)]">
                {t(groupKey)}
              </h3>
              <ul className="space-y-1">
                {items.map((item) => {
                  const isActive = activeRoute === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center gap-2.5 cursor-pointer ${
                          isActive
                            ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] font-semibold'
                            : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <span aria-hidden="true">{item.icon}</span>
                        <span>{t(item.labelKey)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Drawer>

      {/* Notifications Drawer */}
      <Drawer
        visible={notifDrawerOpen}
        onHide={() => setNotifDrawerOpen(false)}
        header={t('shell.notifications')}
        position="right"
        closeLabel={t('common.close')}
      >
        {approvals.filter((a) => a.status === 'Pending approval').length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-6 text-center">
            {t('shell.noNotifications')}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--surface-border)]">
            {approvals
              .filter((a) => a.status === 'Pending approval')
              .map((apr) => (
                <li key={apr.id} className="py-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {locale === 'am' ? apr.titleAm : apr.titleEn}
                    </p>
                    <Tag value={t('cep.status.pendingApproval')} severity="warn" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {apr.requesterName} · {apr.campus}
                  </p>
                  <div className="text-xs text-[var(--text-muted)]">
                    <EthDateDisplay date={{year: 2019, month: 2, day: 4}} inlineSecondary />
                  </div>
                </li>
              ))}
          </ul>
        )}
      </Drawer>
    </div>
  );
};
