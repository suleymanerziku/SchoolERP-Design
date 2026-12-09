import React, {useMemo, useState} from 'react';
import {AlertTriangle, Lock, Mail, Plus, Send, ShieldAlert} from 'lucide-react';
import {
  Button,
  ColumnDef,
  EthDateDisplay,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminFormDrawer,
  AdminListShell,
  AdminStatusFilter,
  ConfirmDeactivateDialog,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {CampusCode, PersonType, UserRecord} from '../../types/admin';

interface UsersViewProps {
  onOpenDetail: (userId: string) => void;
}

const LINKABLE_PEOPLE = [
  {id: 'EMP-2019-112', type: 'Employee' as PersonType, nameEn: 'Girma Tadesse (Physics Teacher)', nameAm: 'ግርማ ታደሰ (የፊዚክስ መምህር)', email: 'girma.t@selam.edu.et', phone: '+251 911 540 221'},
  {id: 'MAIN/2019/000412', type: 'Student' as PersonType, nameEn: 'Liya Solomon (Grade 8A)', nameAm: 'ሊያ ሰለሞን (8ኛ ሀ)', email: 'liya.s@student.selam.edu.et', phone: '+251 913 221 900'},
  {id: 'GRD-2019-088', type: 'Guardian' as PersonType, nameEn: 'Solomon Bekele (Parent of Liya)', nameAm: 'ሰለሞን በቀለ (የሊያ ወላጅ)', email: 'solomon.b@example.et', phone: '+251 911 334 891'},
];

export const UsersView: React.FC<UsersViewProps> = ({onOpenDetail}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    users,
    setUsers,
    allowedCampuses,
    activeCampus,
    hasPermission,
    isReadOnly,
    logAuditEvent,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('active');
  const [showInactive, setShowInactive] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [campusFilter, setCampusFilter] = useState<'all' | CampusCode>('all');
  const [mfaOffOnly, setMfaOffOnly] = useState(false);
  const [dormantOnly, setDormantOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeactivateOpen, setBulkDeactivateOpen] = useState(false);

  // Create user drawer
  const [createOpen, setCreateOpen] = useState(false);
  const [createPersonType, setCreatePersonType] = useState<PersonType>('Employee');
  const [linkedSearch, setLinkedSearch] = useState('');
  const [selectedLinkedId, setSelectedLinkedId] = useState('EMP-2019-112');
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameAm, setNewNameAm] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('+251 9');
  const [newCampus, setNewCampus] = useState<CampusCode>(allowedCampuses[0] ?? 'MAIN');
  const [newRole, setNewRole] = useState('Teacher');
  const [inviteSms, setInviteSms] = useState(true);
  const [inviteEmail, setInviteEmail] = useState(true);

  const canManageAll = hasPermission('cep.users.manage') && !isReadOnly;
  const canManageEmp = hasPermission('cep.users.manageEmployees') && !isReadOnly;
  const canInviteStud = hasPermission('cep.users.inviteStudentGuardian') && !isReadOnly;
  const canCreateAny = canManageAll || canManageEmp || canInviteStud;

  const filtered = useMemo(() => {
    return users.filter((u) => {
      // Campus visibility scoping
      if (!u.campuses.some((c) => allowedCampuses.includes(c))) return false;
      if (activeCampus !== 'all' && !u.campuses.includes(activeCampus)) return false;
      if (campusFilter !== 'all' && !u.campuses.includes(campusFilter)) return false;

      if (!showInactive && u.status === 'Inactive') return false;
      if (statusFilter === 'active' && (u.status === 'Inactive' || u.status === 'Suspended')) return false;
      if (statusFilter === 'inactive' && u.status !== 'Inactive' && u.status !== 'Suspended') return false;

      if (roleFilter !== 'all' && !u.roles.some((r) => r.toLowerCase().includes(roleFilter.toLowerCase()))) return false;
      if (mfaOffOnly && u.mfaEnabled) return false;
      if (dormantOnly && u.dormantDays <= 90) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${u.nameEn} ${u.nameAm} ${u.username} ${u.email} ${u.linkedRecordCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    users,
    allowedCampuses,
    activeCampus,
    campusFilter,
    showInactive,
    statusFilter,
    roleFilter,
    mfaOffOnly,
    dormantOnly,
    search,
  ]);

  const privilegedWithoutMfaCount = useMemo(
    () => filtered.filter((u) => u.hasPrivilegedRole && !u.mfaEnabled && u.status === 'Active').length,
    [filtered],
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkResendInvite = () => {
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'User',
      entityId: `${selectedIds.length}-users`,
      summaryEn: `Resent invitation to ${selectedIds.length} user(s)`,
      summaryAm: `ለ${selectedIds.length} ተጠቃሚ(ዎች) ግብዣ እንደገና ተልኳል`,
    });
    setSelectedIds([]);
    toast.add({severity: 'success', summary: t('cep.users.invitesResentToast')});
  };

  const handleBulkDeactivate = (reason: string) => {
    setUsers((prev) =>
      prev.map((u) => (selectedIds.includes(u.id) ? {...u, status: 'Inactive'} : u)),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'deactivate',
      entityType: 'User',
      entityId: `${selectedIds.length}-users`,
      summaryEn: `Bulk deactivated ${selectedIds.length} user(s): ${reason}`,
      summaryAm: `${selectedIds.length} ተጠቃሚ(ዎች) ቦዝነዋል፡ ${reason}`,
      diffs: [{field: 'status', oldValue: 'Active', newValue: 'Inactive'}],
    });
    setSelectedIds([]);
    setBulkDeactivateOpen(false);
    toast.add({severity: 'warn', summary: t('cep.users.bulkDeactivatedToast')});
  };

  const handleCreateUser = () => {
    const linked = LINKABLE_PEOPLE.find((p) => p.id === selectedLinkedId);
    const finalNameEn = createPersonType === 'External' ? newNameEn.trim() : linked?.nameEn.split(' (')[0] ?? newNameEn;
    const finalNameAm = createPersonType === 'External' ? newNameAm.trim() : linked?.nameAm.split(' (')[0] ?? newNameAm;
    const finalEmail = createPersonType === 'External' ? newEmail.trim() : linked?.email ?? newEmail;
    const finalPhone = createPersonType === 'External' ? newPhone.trim() : linked?.phone ?? newPhone;
    if (!finalNameEn || !finalEmail) return;

    const uname = finalEmail.split('@')[0];
    const created: UserRecord = {
      id: `usr-${Date.now()}`,
      username: uname,
      nameEn: finalNameEn,
      nameAm: finalNameAm || finalNameEn,
      personType: createPersonType,
      linkedRecordCode: createPersonType === 'External' ? undefined : linked?.id,
      email: finalEmail,
      emailVerified: false,
      phone: finalPhone,
      phoneVerified: false,
      roles: [newRole],
      hasPrivilegedRole: newRole.includes('Principal') || newRole.includes('Admin') || newRole.includes('Approver'),
      campuses: [newCampus],
      defaultCampus: newCampus,
      status: 'Pending',
      mfaEnabled: false,
      lastSignInIso: null,
      dormantDays: 0,
      signInHistory: [],
    };
    setUsers((prev) => [created, ...prev]);
    logAuditEvent({
      module: 'Administration',
      action: 'create',
      entityType: 'User',
      entityId: created.username,
      campus: newCampus,
      summaryEn: `Created user ${created.nameEn} and sent invite (${[inviteSms && 'SMS', inviteEmail && 'Email'].filter(Boolean).join(' + ')})`,
      summaryAm: `ተጠቃሚ ${created.nameAm} ተፈጥሮ ግብዣ ተልኳል`,
    });
    setCreateOpen(false);
    setNewNameEn('');
    setNewNameAm('');
    setNewEmail('');
    toast.add({severity: 'success', summary: t('cep.users.userCreatedToast')});
  };

  const columns: ColumnDef<UserRecord>[] = [
    ...(canManageAll
      ? [
          {
            field: 'select',
            header: '',
            widthClass: 'w-10',
            render: (r: UserRecord) => (
              <div onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  aria-label={`Select ${r.username}`}
                  checked={selectedIds.includes(r.id)}
                  onChange={() => toggleSelect(r.id)}
                  className="accent-[var(--brand-primary)] h-4 w-4 cursor-pointer"
                />
              </div>
            ),
          },
        ]
      : []),
    {
      field: 'nameEn',
      header: t('cep.users.cols.name'),
      render: (r) => (
        <div className={r.status === 'Inactive' ? 'opacity-55' : ''}>
          <p className="font-medium text-[var(--text-primary)]">{locale === 'am' ? r.nameAm : r.nameEn}</p>
          <p className="text-xs font-mono text-[var(--text-muted)]">{r.username}</p>
        </div>
      ),
    },
    {
      field: 'personType',
      header: t('cep.users.cols.personType'),
      render: (r) => (
        <div>
          <span className="text-xs font-medium">{r.personType}</span>
          {r.linkedRecordCode && (
            <p className="text-[11px] font-mono text-[var(--text-muted)]">{r.linkedRecordCode}</p>
          )}
        </div>
      ),
    },
    {
      field: 'roles',
      header: t('cep.users.cols.roles'),
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.roles.map((role) => (
            <Tag key={role} value={role} severity={r.hasPrivilegedRole ? 'warn' : 'secondary'} />
          ))}
        </div>
      ),
    },
    {
      field: 'campuses',
      header: t('cep.users.cols.campuses'),
      render: (r) => <span className="font-mono text-xs">{r.campuses.join(', ')}</span>,
    },
    {
      field: 'status',
      header: t('common.status'),
      render: (r) => <StatusTag status={r.status} />,
    },
    {
      field: 'mfaEnabled',
      header: t('cep.users.cols.mfa'),
      render: (r) => {
        if (!r.mfaEnabled && r.hasPrivilegedRole) {
          return (
            <Tag
              value={t('cep.users.mfaOffPrivileged')}
              severity="danger"
              icon={<ShieldAlert className="h-3.5 w-3.5" />}
            />
          );
        }
        return r.mfaEnabled ? (
          <Tag value={t('cep.users.mfaOn')} severity="success" />
        ) : (
          <Tag value={t('cep.users.mfaOff')} severity="secondary" />
        );
      },
    },
    {
      field: 'lastSignInIso',
      header: t('cep.users.cols.lastSignIn'),
      render: (r) =>
        r.lastSignInIso ? (
          <div>
            <EthDateDisplay date={r.lastSignInIso} inlineSecondary />
            {r.dormantDays > 90 && (
              <p className="text-[11px] text-[var(--status-warning-text)]">
                {t('cep.users.dormantDays', {days: r.dormantDays})}
              </p>
            )}
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">{t('cep.users.neverSignedIn')}</span>
        ),
    },
  ];

  return (
    <>
      <AdminListShell
        title={t('cep.users.title')}
        subtitle={t('cep.users.subtitle')}
        totalCount={users.length}
        filteredCount={filtered.length}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('cep.users.searchPlaceholder')}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        showInactive={showInactive}
        onToggleShowInactive={setShowInactive}
        hasAccess={hasPermission('cep.users.read')}
        canExport={hasPermission('cep.audit.export')}
        onExport={(fmt) => {
          logAuditEvent({
            module: 'Administration',
            action: 'export',
            entityType: 'UserList',
            entityId: fmt,
            summaryEn: `Exported ${filtered.length} users as ${fmt}`,
            summaryAm: `${filtered.length} ተጠቃሚዎች በ${fmt} ወጥተዋል`,
          });
          toast.add({severity: 'info', summary: t('cep.shared.exportRecordedToast', {format: fmt})});
        }}
        onResetFilters={() => {
          setSearch('');
          setRoleFilter('all');
          setCampusFilter('all');
          setMfaOffOnly(false);
          setDormantOnly(false);
          setStatusFilter('active');
        }}
        topBanner={
          <div className="space-y-2">
            <Message severity="info">{t('cep.users.autoCreateNotice')}</Message>
            {privilegedWithoutMfaCount > 0 && (
              <Message severity="danger" icon={<AlertTriangle className="h-4 w-4 shrink-0" />}>
                {t('cep.users.privilegedNoMfaBanner', {count: privilegedWithoutMfaCount})}
              </Message>
            )}
          </div>
        }
        headerActions={
          canCreateAny ? (
            <Button
              label={t('cep.users.createUserBtn')}
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                if (canInviteStud && !canManageAll && !canManageEmp) {
                  setCreatePersonType('Student');
                  setNewRole('Student Portal');
                }
                setCreateOpen(true);
              }}
            />
          ) : undefined
        }
        extraFilters={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <Select<string>
                id="users-role-filter"
                ariaLabel={t('cep.users.cols.roles')}
                size="sm"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  {label: t('cep.users.allRoles'), value: 'all'},
                  {label: 'Principal', value: 'Principal'},
                  {label: 'System Administrator', value: 'System Administrator'},
                  {label: 'Finance Approver', value: 'Finance Approver'},
                  {label: 'Teacher', value: 'Teacher'},
                  {label: 'Cashier', value: 'Cashier'},
                  {label: 'Parent Portal', value: 'Parent'},
                ]}
              />
            </div>
            {allowedCampuses.length > 1 && (
              <div className="w-36">
                <Select<'all' | CampusCode>
                  id="users-campus-filter"
                  ariaLabel={t('cep.users.cols.campuses')}
                  size="sm"
                  value={campusFilter}
                  onChange={setCampusFilter}
                  options={[
                    {label: t('cep.campuses.allMyCampuses'), value: 'all'},
                    ...allowedCampuses.map((c) => ({label: c, value: c})),
                  ]}
                />
              </div>
            )}
          </div>
        }
        filterChips={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMfaOffOnly((p) => !p)}
              aria-pressed={mfaOffOnly}
              className={`min-h-[34px] px-3 rounded-full text-xs font-medium border cursor-pointer ${
                mfaOffOnly
                  ? 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]'
                  : 'bg-[var(--surface-card)] border-[var(--surface-border-strong)] text-[var(--text-secondary)]'
              }`}
            >
              {t('cep.users.filterMfaOff')}
            </button>
            <button
              type="button"
              onClick={() => setDormantOnly((p) => !p)}
              aria-pressed={dormantOnly}
              className={`min-h-[34px] px-3 rounded-full text-xs font-medium border cursor-pointer ${
                dormantOnly
                  ? 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-text)]'
                  : 'bg-[var(--surface-card)] border-[var(--surface-border-strong)] text-[var(--text-secondary)]'
              }`}
            >
              {t('cep.users.filterDormant')}
            </button>
          </div>
        }
        bulkActionsBar={
          selectedIds.length > 0 && canManageAll ? (
            <div className="px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--brand-primary-soft)] border border-[var(--brand-primary-border)] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--brand-primary-text)]">
                {t('cep.users.selectedCount', {count: selectedIds.length})}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  label={t('cep.users.resendInviteBtn')}
                  size="sm"
                  variant="outlined"
                  icon={<Send className="h-3.5 w-3.5" />}
                  onClick={handleBulkResendInvite}
                />
                <Button
                  label={`${t('cep.users.deactivateBtn')} 🔐`}
                  size="sm"
                  severity="danger"
                  variant="outlined"
                  icon={<Lock className="h-3.5 w-3.5" />}
                  onClick={() => setBulkDeactivateOpen(true)}
                />
              </div>
            </div>
          ) : undefined
        }
        optionalColumns={[
          {field: 'personType', label: t('cep.users.cols.personType'), defaultVisible: true},
          {field: 'lastSignInIso', label: t('cep.users.cols.lastSignIn'), defaultVisible: true},
        ]}
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        onRowClick={(r) => onOpenDetail(r.id)}
        mobileCardRender={(row) => (
          <div className={`space-y-1.5 ${row.status === 'Inactive' ? 'opacity-55' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  {locale === 'am' ? row.nameAm : row.nameEn}
                </p>
                <p className="text-xs font-mono text-[var(--text-muted)]">
                  {row.username} · {row.campuses.join(', ')}
                </p>
              </div>
              <StatusTag status={row.status} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-secondary)]">{row.roles.join(', ')}</span>
              {!row.mfaEnabled && row.hasPrivilegedRole && (
                <Tag value={t('cep.users.mfaOffPrivileged')} severity="danger" />
              )}
            </div>
          </div>
        )}
      />

      <ConfirmDeactivateDialog
        visible={bulkDeactivateOpen}
        onHide={() => setBulkDeactivateOpen(false)}
        title={t('cep.users.bulkDeactivateTitle', {count: selectedIds.length})}
        warningText={t('cep.users.deactivateWarning')}
        confirmLabel={`${t('cep.users.deactivateBtn')} 🔐`}
        onConfirm={handleBulkDeactivate}
      />

      <AdminFormDrawer
        visible={createOpen}
        onHide={() => setCreateOpen(false)}
        title={t('cep.users.createUserBtn')}
        isDirty={Boolean(newNameEn || newEmail)}
        submitLabel={t('cep.users.createAndInviteBtn')}
        onSubmit={handleCreateUser}
      >
        <div className="space-y-4">
          <Message severity="info">{t('cep.users.autoCreateNotice')}</Message>

          <Select<PersonType>
            id="create-user-type"
            label={t('cep.users.cols.personType')}
            value={createPersonType}
            onChange={(v) => {
              setCreatePersonType(v);
              if (v === 'Student') setNewRole('Student Portal');
              else if (v === 'Guardian') setNewRole('Parent Portal');
            }}
            options={[
              ...(canManageAll || canManageEmp ? [{label: 'Employee', value: 'Employee' as PersonType}] : []),
              ...(canManageAll || canInviteStud ? [{label: 'Student', value: 'Student' as PersonType}, {label: 'Guardian', value: 'Guardian' as PersonType}] : []),
              ...(canManageAll ? [{label: 'External', value: 'External' as PersonType}] : []),
            ]}
          />

          {createPersonType !== 'External' ? (
            <div className="space-y-3 p-3 rounded-[var(--radius-md)] border border-[var(--surface-border)] bg-[var(--surface-subtle)]/30">
              <InputText
                id="search-linked-record"
                size="sm"
                label={t('cep.users.linkRecordSearch')}
                value={linkedSearch}
                onChange={setLinkedSearch}
                placeholder="EMP-2019 / Student ID / Name"
              />
              <Select<string>
                id="select-linked-record"
                label={t('cep.users.linkedRecordLabel')}
                value={selectedLinkedId}
                onChange={setSelectedLinkedId}
                options={LINKABLE_PEOPLE.filter(
                  (p) =>
                    p.type === createPersonType &&
                    (!linkedSearch.trim() ||
                      `${p.id} ${p.nameEn}`.toLowerCase().includes(linkedSearch.toLowerCase())),
                ).map((p) => ({
                  label: `${p.id} — ${locale === 'am' ? p.nameAm : p.nameEn}`,
                  value: p.id,
                }))}
              />
            </div>
          ) : (
            <>
              <InputText id="ext-name-en" label={t('cep.campuses.fields.nameEn')} value={newNameEn} onChange={setNewNameEn} required />
              <InputText id="ext-name-am" label={t('cep.campuses.fields.nameAm')} value={newNameAm} onChange={setNewNameAm} />
              <InputText id="ext-email" label="Email" type="email" value={newEmail} onChange={setNewEmail} required />
              <InputText id="ext-phone" label="Phone" value={newPhone} onChange={setNewPhone} />
            </>
          )}

          <Select<CampusCode>
            id="create-user-campus"
            label={t('campuses.label')}
            value={newCampus}
            onChange={setNewCampus}
            options={allowedCampuses.map((c) => ({label: c, value: c}))}
          />

          <Select<string>
            id="create-user-role"
            label={t('cep.users.initialRole')}
            value={newRole}
            onChange={setNewRole}
            options={[
              {label: 'Teacher', value: 'Teacher'},
              {label: 'Cashier', value: 'Cashier'},
              {label: 'HR Officer', value: 'HR Officer'},
              {label: 'Student Portal', value: 'Student Portal'},
              {label: 'Parent Portal', value: 'Parent Portal'},
              {label: 'External Reviewer', value: 'External Reviewer'},
            ]}
          />

          <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={inviteSms} onChange={(e) => setInviteSms(e.target.checked)} className="accent-[var(--brand-primary)] h-4 w-4" />
              <span>{t('cep.users.inviteBySms')}</span>
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={inviteEmail} onChange={(e) => setInviteEmail(e.target.checked)} className="accent-[var(--brand-primary)] h-4 w-4" />
              <Mail className="h-4 w-4 text-[var(--text-muted)]" />
              <span>{t('cep.users.inviteByEmail')}</span>
            </label>
          </div>
        </div>
      </AdminFormDrawer>
    </>
  );
};
