import React from 'react';
import {Building, Globe, PlusCircle, ShieldAlert} from 'lucide-react';
import {Select, Tag} from '../prime';
import {Locale, useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';
import {DEMO_ROLE_META} from '../../mock/adminData';
import {DemoRole} from '../../types/admin';

export type OperatorRoute = 'list' | 'new' | 'detail';

interface OperatorShellProps {
  activeRoute: OperatorRoute;
  onNavigate: (route: OperatorRoute, tenantId?: string) => void;
  children: React.ReactNode;
}

export const OperatorShell: React.FC<OperatorShellProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const {t, locale, setLocale} = useI18n();
  const {activeRole, setActiveRole} = useAdminState();
  const profile = DEMO_ROLE_META[activeRole];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-ground)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-[60px] bg-slate-900 text-white border-b border-slate-800 px-4 md:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-8 w-8 rounded-[var(--radius-md)] bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Globe className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm md:text-base truncate">
                {t('central.shell.consoleTitle')}
              </span>
              <span className="hidden sm:inline-block font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                admin.ethioschool.et
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="w-[130px] text-slate-900">
            <Select<string>
              id="operator-lang-switcher"
              ariaLabel={t('language.label')}
              size="sm"
              value={locale}
              onChange={(val) => {
                if (val === 'en' || val === 'am') setLocale(val as Locale);
              }}
              options={[
                {label: t('language.en'), value: 'en'},
                {label: t('language.am'), value: 'am'},
              ]}
            />
          </div>

          <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-md)] bg-slate-800 border border-slate-700">
            <span className="h-6 w-6 rounded-full bg-teal-700 text-white text-xs font-semibold flex items-center justify-center">
              {profile.actorNameEn.slice(0, 2).toUpperCase()}
            </span>
            <span className="text-xs font-medium text-slate-100">
              {locale === 'am' ? profile.actorNameAm : profile.actorNameEn}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        {/* Dark Operator Sidebar */}
        <aside
          aria-label={t('central.shell.navigation')}
          className="hidden md:flex flex-col w-[264px] shrink-0 bg-slate-900 text-slate-200 border-r border-slate-800"
        >
          <div className="p-4 border-b border-slate-800 space-y-2">
            <Tag value={t('central.shell.saasBadge')} severity="contrast" />
            <p className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
              <span>{t('central.shell.isolationNotice')}</span>
            </p>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            <button
              type="button"
              onClick={() => onNavigate('list')}
              className={`w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center gap-2.5 cursor-pointer transition-colors ${
                activeRoute === 'list' || activeRoute === 'detail'
                  ? 'bg-teal-600/20 text-teal-300 font-semibold border border-teal-500/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
              }`}
            >
              <Building className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('central.nav.tenants')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('new')}
              className={`w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center gap-2.5 cursor-pointer transition-colors ${
                activeRoute === 'new'
                  ? 'bg-teal-600/20 text-teal-300 font-semibold border border-teal-500/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
              }`}
            >
              <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('central.nav.newTenant')}</span>
            </button>
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 flex flex-col pb-10">
          {/* Role Switcher Bar */}
          <div className="bg-[var(--surface-card)] border-b border-[var(--surface-border)] px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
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
                      className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-[var(--radius-md)] transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-slate-900 text-white'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {locale === 'am' ? meta.nameAm : meta.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 md:p-6 max-w-[1280px] w-full mx-auto min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
