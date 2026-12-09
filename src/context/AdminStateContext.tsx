import React, {createContext, useContext, useMemo, useState} from 'react';
import {
  AcademicYearRecord,
  AuditDiffEntry,
  AuditEvent,
  BackgroundJobRecord,
  CalendarEventEntry,
  CalendarHoliday,
  CampusCode,
  CampusRecord,
  CampusScope,
  DemoRole,
  IntegrationEventRecord,
  LanguagePackMeta,
  LookupListType,
  ModuleRecord,
  NumberingSequence,
  PendingApproval,
  PermissionCode,
  RoleRecord,
  SettingItem,
  SodRule,
  TenantRecord,
  TranslationRow,
  UserRecord,
  UserSession,
} from '../types/admin';
import {
  DEMO_ROLE_META,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_EVENTS,
  INITIAL_CAMPUSES,
  INITIAL_ROLES,
  INITIAL_SESSIONS,
  INITIAL_SOD_RULES,
  INITIAL_TENANTS,
  INITIAL_USERS,
} from '../mock/adminData';
import {
  INITIAL_ACADEMIC_YEARS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_HOLIDAYS,
  INITIAL_INTEGRATION_EVENTS,
  INITIAL_JOBS,
  INITIAL_LANGUAGES,
  INITIAL_LOOKUPS,
  INITIAL_MODULES,
  INITIAL_NUMBERING,
  INITIAL_SETTINGS,
  INITIAL_TRANSLATIONS,
} from '../mock/milestone2Data';

interface AdminStateContextValue {
  activeRole: DemoRole;
  setActiveRole: (role: DemoRole) => void;
  activeCampus: CampusScope;
  setActiveCampus: (campus: CampusScope) => void;
  allowedCampuses: CampusCode[];
  hasPermission: (perm: PermissionCode) => boolean;
  isReadOnly: boolean;
  isOperator: boolean;
  isOffline: boolean;
  setIsOffline: (offline: boolean) => void;

  tenants: TenantRecord[];
  setTenants: React.Dispatch<React.SetStateAction<TenantRecord[]>>;
  campuses: CampusRecord[];
  setCampuses: React.Dispatch<React.SetStateAction<CampusRecord[]>>;
  users: UserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<UserRecord[]>>;
  roles: RoleRecord[];
  setRoles: React.Dispatch<React.SetStateAction<RoleRecord[]>>;
  sodRules: SodRule[];
  setSodRules: React.Dispatch<React.SetStateAction<SodRule[]>>;
  approvals: PendingApproval[];
  setApprovals: React.Dispatch<React.SetStateAction<PendingApproval[]>>;
  auditEvents: AuditEvent[];
  logAuditEvent: (entry: {
    module: AuditEvent['module'];
    action: AuditEvent['action'];
    entityType: string;
    entityId: string;
    campus?: CampusCode | 'TENANT' | 'OPERATOR';
    summaryEn: string;
    summaryAm: string;
    diffs?: AuditDiffEntry[];
  }) => void;
  sessions: UserSession[];
  setSessions: React.Dispatch<React.SetStateAction<UserSession[]>>;
  auditChainBroken: boolean;
  setAuditChainBroken: React.Dispatch<React.SetStateAction<boolean>>;

  // Milestone 2 states
  settings: SettingItem[];
  setSettings: React.Dispatch<React.SetStateAction<SettingItem[]>>;
  modules: ModuleRecord[];
  setModules: React.Dispatch<React.SetStateAction<ModuleRecord[]>>;
  numbering: NumberingSequence[];
  setNumbering: React.Dispatch<React.SetStateAction<NumberingSequence[]>>;
  languages: LanguagePackMeta[];
  setLanguages: React.Dispatch<React.SetStateAction<LanguagePackMeta[]>>;
  translations: TranslationRow[];
  setTranslations: React.Dispatch<React.SetStateAction<TranslationRow[]>>;
  academicYears: AcademicYearRecord[];
  setAcademicYears: React.Dispatch<React.SetStateAction<AcademicYearRecord[]>>;
  holidays: CalendarHoliday[];
  setHolidays: React.Dispatch<React.SetStateAction<CalendarHoliday[]>>;
  calendarEvents: CalendarEventEntry[];
  setCalendarEvents: React.Dispatch<React.SetStateAction<CalendarEventEntry[]>>;
  lookups: LookupListType[];
  setLookups: React.Dispatch<React.SetStateAction<LookupListType[]>>;
  jobs: BackgroundJobRecord[];
  setJobs: React.Dispatch<React.SetStateAction<BackgroundJobRecord[]>>;
  integrationEvents: IntegrationEventRecord[];
  setIntegrationEvents: React.Dispatch<React.SetStateAction<IntegrationEventRecord[]>>;
}

const AdminStateContext = createContext<AdminStateContextValue | null>(null);

export const AdminStateProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [activeRole, setActiveRoleState] = useState<DemoRole>('principal');
  const [activeCampus, setActiveCampus] = useState<CampusScope>('all');
  const [isOffline, setIsOffline] = useState(false);

  const [tenants, setTenants] = useState<TenantRecord[]>(INITIAL_TENANTS);
  const [campuses, setCampuses] = useState<CampusRecord[]>(INITIAL_CAMPUSES);
  const [users, setUsers] = useState<UserRecord[]>(INITIAL_USERS);
  const [roles, setRoles] = useState<RoleRecord[]>(INITIAL_ROLES);
  const [sodRules, setSodRules] = useState<SodRule[]>(INITIAL_SOD_RULES);
  const [approvals, setApprovals] = useState<PendingApproval[]>(INITIAL_APPROVALS);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(INITIAL_AUDIT_EVENTS);
  const [sessions, setSessions] = useState<UserSession[]>(INITIAL_SESSIONS);
  const [auditChainBroken, setAuditChainBroken] = useState(false);

  // Milestone 2 states
  const [settings, setSettings] = useState<SettingItem[]>(INITIAL_SETTINGS);
  const [modules, setModules] = useState<ModuleRecord[]>(INITIAL_MODULES);
  const [numbering, setNumbering] = useState<NumberingSequence[]>(INITIAL_NUMBERING);
  const [languages, setLanguages] = useState<LanguagePackMeta[]>(INITIAL_LANGUAGES);
  const [translations, setTranslations] = useState<TranslationRow[]>(INITIAL_TRANSLATIONS);
  const [academicYears, setAcademicYears] = useState<AcademicYearRecord[]>(INITIAL_ACADEMIC_YEARS);
  const [holidays, setHolidays] = useState<CalendarHoliday[]>(INITIAL_HOLIDAYS);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventEntry[]>(INITIAL_CALENDAR_EVENTS);
  const [lookups, setLookups] = useState<LookupListType[]>(INITIAL_LOOKUPS);
  const [jobs, setJobs] = useState<BackgroundJobRecord[]>(INITIAL_JOBS);
  const [integrationEvents, setIntegrationEvents] = useState<IntegrationEventRecord[]>(
    INITIAL_INTEGRATION_EVENTS,
  );

  const roleMeta = DEMO_ROLE_META[activeRole];
  const allowedCampuses = roleMeta.campuses;

  const setActiveRole = (nextRole: DemoRole) => {
    setActiveRoleState(nextRole);
    const nextAllowed = DEMO_ROLE_META[nextRole].campuses;
    if (nextAllowed.length === 1) {
      setActiveCampus(nextAllowed[0]);
    } else if (activeCampus !== 'all' && !nextAllowed.includes(activeCampus)) {
      setActiveCampus('all');
    }
  };

  const hasPermission = (perm: PermissionCode): boolean => {
    return roleMeta.permissions.includes(perm);
  };

  const logAuditEvent: AdminStateContextValue['logAuditEvent'] = (entry) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const newEvent: AuditEvent = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      correlationId: `corr-${Math.random().toString(16).slice(2, 6)}-${Math.random().toString(16).slice(2, 6)}`,
      timestampIso: now.toISOString(),
      ethDate: {year: 2019, month: 2, day: 5},
      timeLabel: `${hh}:${mm} EAT`,
      userId: activeRole,
      userNameEn: roleMeta.actorNameEn,
      userNameAm: roleMeta.actorNameAm,
      campus: entry.campus ?? (activeCampus === 'all' ? 'TENANT' : activeCampus),
      module: entry.module,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      summaryEn: entry.summaryEn,
      summaryAm: entry.summaryAm,
      ipAddress: '196.188.24.19',
      device: 'Chrome 130 · Web Session',
      diffs: entry.diffs ?? [],
    };
    setAuditEvents((prev) => [newEvent, ...prev]);
  };

  const value = useMemo<AdminStateContextValue>(
    () => ({
      activeRole,
      setActiveRole,
      activeCampus,
      setActiveCampus,
      allowedCampuses,
      hasPermission,
      isReadOnly: Boolean(roleMeta.isReadOnly),
      isOperator: Boolean(roleMeta.isOperator),
      isOffline,
      setIsOffline,
      tenants,
      setTenants,
      campuses,
      setCampuses,
      users,
      setUsers,
      roles,
      setRoles,
      sodRules,
      setSodRules,
      approvals,
      setApprovals,
      auditEvents,
      logAuditEvent,
      sessions,
      setSessions,
      auditChainBroken,
      setAuditChainBroken,
      settings,
      setSettings,
      modules,
      setModules,
      numbering,
      setNumbering,
      languages,
      setLanguages,
      translations,
      setTranslations,
      academicYears,
      setAcademicYears,
      holidays,
      setHolidays,
      calendarEvents,
      setCalendarEvents,
      lookups,
      setLookups,
      jobs,
      setJobs,
      integrationEvents,
      setIntegrationEvents,
    }),
    [
      activeRole,
      activeCampus,
      allowedCampuses,
      roleMeta,
      isOffline,
      tenants,
      campuses,
      users,
      roles,
      sodRules,
      approvals,
      auditEvents,
      sessions,
      auditChainBroken,
      settings,
      modules,
      numbering,
      languages,
      translations,
      academicYears,
      holidays,
      calendarEvents,
      lookups,
      jobs,
      integrationEvents,
    ],
  );

  return <AdminStateContext.Provider value={value}>{children}</AdminStateContext.Provider>;
};

export function useAdminState() {
  const ctx = useContext(AdminStateContext);
  if (!ctx) {
    throw new Error('useAdminState must be used within AdminStateProvider');
  }
  return ctx;
}
