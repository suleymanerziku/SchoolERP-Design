export type DemoRole =
  | 'operator'
  | 'sysadmin'
  | 'principal'
  | 'auditor'
  | 'registrar'
  | 'hr';

export type CampusCode = 'MAIN' | 'BOLE' | 'KAZ';
export type CampusScope = 'all' | CampusCode;

export type PermissionCode =
  | 'central.tenants.read'
  | 'central.tenants.manage'
  | 'central.supportAccess.request'
  | 'cep.campuses.read'
  | 'cep.campuses.manage'
  | 'cep.users.read'
  | 'cep.users.manage'
  | 'cep.users.manageEmployees'
  | 'cep.users.inviteStudentGuardian'
  | 'cep.users.resetMfa'
  | 'cep.roles.read'
  | 'cep.roles.manage'
  | 'cep.roles.assign'
  | 'cep.roles.approvePrivileged'
  | 'cep.audit.read'
  | 'cep.audit.export'
  | 'cep.approvals.read'
  | 'cep.approvals.decide'
  | 'cep.supportAccess.approve'
  | 'cep.restricted.salaryClinic'
  | 'cep.settings.read'
  | 'cep.settings.manage'
  | 'cep.modules.read'
  | 'cep.modules.activate'
  | 'cep.numbering.read'
  | 'cep.numbering.manage'
  | 'cep.localization.read'
  | 'cep.localization.manage'
  | 'cep.calendar.read'
  | 'cep.calendar.manage'
  | 'cep.lookups.read'
  | 'cep.lookups.manage'
  | 'cep.jobs.read'
  | 'cep.jobs.manage'
  | 'cep.events.read'
  | 'cep.events.manage';

export type AdminStatus =
  | 'Active'
  | 'Inactive'
  | 'Pending'
  | 'Pending approval'
  | 'Suspended'
  | 'Locked'
  | 'Provisioning'
  | 'Offboarding'
  | 'Archived'
  | 'Failed'
  | 'Dead letter'
  | 'Quarantined'
  | 'Draft'
  | 'Approved'
  | 'Retired'
  | 'Healthy'
  | 'Degraded'
  | 'Down';

export interface RoleDefinitionMeta {
  role: DemoRole;
  nameEn: string;
  nameAm: string;
  actorNameEn: string;
  actorNameAm: string;
  email: string;
  phone: string;
  campuses: CampusCode[];
  permissions: PermissionCode[];
  isOperator?: boolean;
  isReadOnly?: boolean;
}

export interface AuditDiffEntry {
  field: string;
  oldValue: string;
  newValue: string;
}

export interface AuditEvent {
  id: string;
  correlationId: string;
  timestampIso: string;
  ethDate: {year: number; month: number; day: number};
  timeLabel: string;
  userId: string;
  userNameEn: string;
  userNameAm: string;
  campus: CampusCode | 'TENANT' | 'OPERATOR';
  module:
    | 'Administration'
    | 'Authentication'
    | 'Operator'
    | 'Finance'
    | 'Academics'
    | 'Settings'
    | 'Modules'
    | 'Numbering'
    | 'Localization'
    | 'Calendar'
    | 'ReferenceData'
    | 'Jobs'
    | 'Integration';
  action: 'create' | 'update' | 'deactivate' | 'sign-in' | 'denied' | 'export' | 'approve';
  entityType: string;
  entityId: string;
  summaryEn: string;
  summaryAm: string;
  ipAddress: string;
  device: string;
  diffs: AuditDiffEntry[];
}

export interface TenantDomain {
  id: string;
  hostname: string;
  type: 'Primary' | 'Custom';
  status: 'Active' | 'Pending';
  verifiedAt?: string;
}

export interface ProvisioningStep {
  id: string;
  key: 'create_db' | 'run_migrations' | 'seed_reference' | 'create_roles' | 'invite_admin' | 'activate';
  status: 'done' | 'failed' | 'pending' | 'running';
  error?: string;
  durationSec?: number;
}

export interface SupportAccessLog {
  id: string;
  requestedBy: string;
  reason: string;
  durationMinutes: number;
  untilTime: string;
  status: 'Pending approval' | 'Active' | 'Expired' | 'Approved';
  approvedBy?: string;
  requestedAtIso: string;
}

export interface TenantRecord {
  id: string;
  code: string;
  nameEn: string;
  nameAm: string;
  status: AdminStatus;
  plan: 'Starter' | 'Standard' | 'Enterprise Network';
  campusesCount: number;
  usersCount: number;
  studentsCount: number;
  smsSegmentsMonth: number;
  storageUsedGb: number;
  storageQuotaGb: number;
  schemaVersion: string;
  primaryDomain: string;
  dbLocation: 'Shared server' | 'Dedicated server';
  createdDateIso: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  modules: string[];
  domains: TenantDomain[];
  provisioningSteps: ProvisioningStep[];
  supportLogs: SupportAccessLog[];
  suspendReason?: string;
  offboardingStage?: 'Export' | 'Retention hold' | 'Deletion certificate';
}

export interface CampusRecord {
  id: string;
  code: CampusCode;
  divisionId: string;
  divisionNameEn: string;
  divisionNameAm: string;
  nameEn: string;
  nameAm: string;
  levelsOffered: string[];
  regionEn: string;
  regionAm: string;
  subCityWoredaEn: string;
  subCityWoredaAm: string;
  phone: string;
  email: string;
  timezone: string;
  status: 'Active' | 'Inactive';
  calendarPref: 'Ethiopian' | 'Gregorian' | 'Both';
  numberingPrefix: string;
  enabledLanguages: string[];
  brandColor: string;
  brandLogoLabel: string;
  activeModules: string[];
  deactivatedReason?: string;
}

export type PersonType = 'Employee' | 'Student' | 'Guardian' | 'External';

export interface UserSignInRecord {
  id: string;
  ethDate: {year: number; month: number; day: number};
  timeLabel: string;
  ip: string;
  device: string;
  location: string;
  outcome: 'Success' | 'Failed' | 'MFA Challenge' | 'Locked';
}

export interface UserSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastSeen: string;
  current?: boolean;
}

export interface UserRecord {
  id: string;
  username: string;
  nameEn: string;
  nameAm: string;
  personType: PersonType;
  linkedRecordCode?: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  roles: string[];
  hasPrivilegedRole: boolean;
  campuses: CampusCode[];
  defaultCampus: CampusCode;
  campusValidFrom?: string;
  campusValidTo?: string;
  status: 'Pending' | 'Active' | 'Locked' | 'Suspended' | 'Inactive';
  mfaEnabled: boolean;
  lastSignInIso: string | null;
  dormantDays: number;
  restrictedSalaryEtb?: number;
  restrictedBankAccount?: string;
  restrictedClinicNote?: string;
  signInHistory: UserSignInRecord[];
}

export type CrudAction = 'Read' | 'Create' | 'Update' | 'Approve' | 'Deactivate' | 'Export';

export interface PermissionMatrixRow {
  id: string;
  module: string;
  resourceEn: string;
  resourceAm: string;
  actions: Record<CrudAction, boolean>;
}

export interface RoleRecord {
  id: string;
  code: string;
  nameEn: string;
  nameAm: string;
  privileged: boolean;
  usersCount: number;
  basedOnTemplate?: string;
  templateUpdateAvailable: boolean;
  version: number;
  status: 'Active' | 'Inactive';
  effectiveFrom: string;
  matrix: PermissionMatrixRow[];
}

export interface SodRule {
  id: string;
  permA: string;
  permB: string;
  descriptionEn: string;
  descriptionAm: string;
  mode: 'Block' | 'Warn';
  status: 'Active' | 'Inactive';
}

export interface PendingApproval {
  id: string;
  type:
    | 'PrivilegedRoleAssignment'
    | 'MfaReset'
    | 'SodException'
    | 'SupportAccess'
    | 'ModuleEnablement'
    | 'AcademicYearClose';
  titleEn: string;
  titleAm: string;
  requesterName: string;
  requesterRole: DemoRole;
  requiredApproverRole: string;
  campus: CampusCode | 'TENANT';
  createdAtLabel: string;
  status: 'Pending approval' | 'Approved' | 'Rejected';
  targetEntityId: string;
  targetEntityIds?: string[];
  roleNameToAssign?: string;
  moduleMeta?: {
    moduleId: ModuleId;
    campus: CampusCode;
    targetStatus: 'Active' | 'Inactive' | 'Scheduled';
    effectiveFrom: {year: number; month: number; day: number};
  };
  yearCloseMeta?: {
    yearId: string;
    campus: CampusCode;
  };
  diffs: AuditDiffEntry[];
  decisionComment?: string;
  decidedBy?: string;
}

// ---------- C7: Settings ----------
export type SettingGroupId =
  | 'security'
  | 'localisation'
  | 'files'
  | 'notifications'
  | 'branding'
  | 'finance';

export type SettingControlType =
  | 'number'
  | 'toggle'
  | 'select'
  | 'multiselect'
  | 'chips'
  | 'text'
  | 'color'
  | 'logo'
  | 'quietHours'
  | 'channelsOrder'
  | 'readonlyLink';

export type SettingValue = string | number | boolean | string[];

export interface SettingVersionEntry {
  id: string;
  version: number;
  scope: 'TENANT' | CampusCode;
  oldValue: SettingValue;
  newValue: SettingValue;
  changedByEn: string;
  changedByAm: string;
  changedAtLabel: string;
  appliesFrom: {year: number; month: number; day: number};
  status: 'Active' | 'Scheduled' | 'Retired';
}

export interface SettingOverrideEntry {
  value: SettingValue;
  appliesFrom: {year: number; month: number; day: number};
  version: number;
}

export interface SettingItem {
  id: string;
  key: string;
  group: SettingGroupId;
  labelEn: string;
  labelAm: string;
  helpEn: string;
  helpAm: string;
  control: SettingControlType;
  sensitive?: boolean;
  campusOverrideAllowed: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  options?: Array<{value: string; labelEn: string; labelAm: string}>;
  impactNoteEn?: string;
  impactNoteAm?: string;
  tenantDefault: SettingValue;
  tenantAppliesFrom: {year: number; month: number; day: number};
  tenantVersion: number;
  campusOverrides: Partial<Record<CampusCode, SettingOverrideEntry>>;
  scheduledChange?: {
    scope: 'TENANT' | CampusCode;
    value: SettingValue;
    appliesFrom: {year: number; month: number; day: number};
    version: number;
  };
  history: SettingVersionEntry[];
}

// ---------- C8: Modules ----------
export type ModuleId =
  | 'platform'
  | 'students'
  | 'finance'
  | 'hr'
  | 'learning'
  | 'portal'
  | 'inventory'
  | 'transport';

export type ModuleCellStatus =
  | 'Active'
  | 'Scheduled'
  | 'Inactive'
  | 'Not in plan'
  | 'Pending approval';

export interface ModuleCampusState {
  status: ModuleCellStatus;
  dateEth?: {year: number; month: number; day: number};
  version: number;
}

export interface ModuleRecord {
  id: ModuleId;
  nameEn: string;
  nameAm: string;
  descEn: string;
  descAm: string;
  dependencies: ModuleId[];
  deactivationImpactEn: string;
  deactivationImpactAm: string;
  planNameEn: string;
  planNameAm: string;
  lockedAlwaysActive?: boolean;
  campusStates: Record<CampusCode, ModuleCampusState>;
}

// ---------- C9: Numbering ----------
export type NumberingScope = 'Per campus' | 'Whole school';
export type NumberingReset = 'Academic year' | 'Fiscal year' | 'Never';
export type NumberingMode = 'Gap-free' | 'Fast';

export interface NumberingCounter {
  id: string;
  campus: CampusCode | 'TENANT';
  periodLabel: string;
  nextNumber: number;
  lastIssuedFormatted: string;
  lastIssuedAt: string;
  issuedByModule: string;
}

export interface JumpForwardLog {
  id: string;
  campus: CampusCode | 'TENANT';
  fromNumber: number;
  toNumber: number;
  reason: string;
  byEn: string;
  byAm: string;
  atEthDate: {year: number; month: number; day: number};
}

export interface NumberingSequence {
  id: string;
  docTypeEn: string;
  docTypeAm: string;
  key: string;
  pattern: string;
  yearCalendar: 'Ethiopian' | 'Gregorian';
  scope: NumberingScope;
  resets: NumberingReset;
  mode: NumberingMode;
  status: 'Active' | 'Inactive';
  version: number;
  counters: NumberingCounter[];
  jumpLogs: JumpForwardLog[];
  history: Array<{
    id: string;
    version: number;
    oldPattern: string;
    newPattern: string;
    changedByEn: string;
    changedByAm: string;
    appliesFrom: {year: number; month: number; day: number};
  }>;
}

// ---------- C10a: Languages ----------
export interface LanguagePackMeta {
  code: 'en' | 'am' | 'om';
  nameEn: string;
  nameNative: string;
  isSource?: boolean;
  enabled: boolean;
  isDefault: boolean;
  overallCoverage: number;
  missingCount: number;
  moduleCoverage: Array<{module: string; percent: number; missing: number}>;
}

export interface TranslationRow {
  id: string;
  key: string;
  module: string;
  en: string;
  am: string;
  om: string;
  changedRecently: boolean;
}

// ---------- C10b: Academic Calendar ----------
export interface AcademicTerm {
  id: string;
  nameEn: string;
  nameAm: string;
  startEth: {year: number; month: number; day: number};
  endEth: {year: number; month: number; day: number};
}

export interface AcademicYearRecord {
  id: string;
  campus: CampusCode;
  nameEn: string;
  nameAm: string;
  ethYear: number;
  startEth: {year: number; month: number; day: number};
  endEth: {year: number; month: number; day: number};
  status: 'Planned' | 'Current' | 'Closed';
  terms: AcademicTerm[];
  closeChecklist: {
    resultsPublished: boolean;
    promotionDone: boolean;
    feesReconciled: boolean;
  };
}

export interface CalendarHoliday {
  id: string;
  dateEth: {year: number; month: number; day: number};
  nameEn: string;
  nameAm: string;
  type: 'National' | 'Religious' | 'School';
  campus: CampusCode | 'ALL';
}

export interface CalendarEventEntry {
  id: string;
  dateEth: {year: number; month: number; day: number};
  titleEn: string;
  titleAm: string;
  category: 'Holiday' | 'Exam' | 'Break' | 'School';
  campus: CampusCode | 'ALL';
}

// ---------- C10c: Reference Data ----------
export interface LookupValueItem {
  id: string;
  code: string;
  labelEn: string;
  labelAm: string;
  sortOrder: number;
  active: boolean;
  validFrom: {year: number; month: number; day: number};
  validTo?: {year: number; month: number; day: number};
  usedByCount: number;
  deactivatedReason?: string;
}

export interface LookupListType {
  id: string;
  module: 'Students' | 'Finance' | 'HR' | 'Common';
  nameEn: string;
  nameAm: string;
  isSystem: boolean;
  values: LookupValueItem[];
}

// ---------- C11a: Background Jobs ----------
export interface JobRunErrorItem {
  id: string;
  recordRef: string;
  message: string;
}

export interface JobRunRecord {
  id: string;
  startedLabel: string;
  durationLabel: string;
  status: 'Active' | 'Failed' | 'Pending';
  processedCount: number;
  failedCount: number;
  triggeredBy: 'Schedule' | 'Manual' | 'Event';
  campus: CampusCode | 'TENANT';
  errors: JobRunErrorItem[];
}

export interface BackgroundJobRecord {
  id: string;
  nameEn: string;
  nameAm: string;
  descEn: string;
  descAm: string;
  ownerModule: string;
  schedulePreset: 'Every 5 minutes' | 'Every hour' | 'Every day' | 'Every Monday' | 'Monthly 1st';
  scheduleTime: string;
  scheduleWordsEn: string;
  scheduleWordsAm: string;
  cronExpression: string;
  enabledCampuses: CampusCode[];
  lastRunStatus: 'Healthy' | 'Failed' | 'Active';
  lastRunDuration: string;
  lastRunAgoEn: string;
  lastRunAgoAm: string;
  nextRunEn: string;
  nextRunAm: string;
  consecutiveFailures: number;
  parameters: Record<string, string>;
  runs: JobRunRecord[];
}

// ---------- C11b: Integration Monitor ----------
export type ConsumerDeliveryStatus = 'Delivered' | 'Retrying' | 'Dead letter';

export interface EventConsumerState {
  consumerName: string;
  status: ConsumerDeliveryStatus;
  attempt: number;
  maxAttempts: number;
  nextRetryIn?: string;
  errorMessage?: string;
}

export interface IntegrationEventRecord {
  id: string;
  timeLabel: string;
  ethDate: {year: number; month: number; day: number};
  eventType: string;
  publisherModule: string;
  campus: CampusCode;
  correlationId: string;
  consumers: EventConsumerState[];
  payloadPreview: Record<string, string | number | boolean>;
  attemptsLog: Array<{attempt: number; timestamp: string; outcome: string; detail: string}>;
  resolved?: boolean;
  resolvedReason?: string;
}

