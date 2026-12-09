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
  | 'cep.restricted.salaryClinic';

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
  module: 'Administration' | 'Authentication' | 'Operator' | 'Finance' | 'Academics';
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
  type: 'PrivilegedRoleAssignment' | 'MfaReset' | 'SodException' | 'SupportAccess';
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
  diffs: AuditDiffEntry[];
  decisionComment?: string;
  decidedBy?: string;
}
