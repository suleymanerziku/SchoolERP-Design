import React, {useMemo, useState} from 'react';
import {AlertTriangle, CheckSquare, Lock, Plus, ShieldAlert, UserPlus} from 'lucide-react';
import {
  Button,
  Card,
  ColumnDef,
  DatePicker,
  Dialog,
  InputText,
  Message,
  Select,
  Tabs,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminFormDrawer,
  AdminListShell,
  AdminStatusFilter,
  PendingApprovalBanner,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {CampusCode, PendingApproval, RoleRecord, SodRule} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

interface RolesViewProps {
  onOpenDetail: (roleId: string) => void;
  onReviewApproval: (approval: PendingApproval) => void;
}

export const RolesView: React.FC<RolesViewProps> = ({
  onOpenDetail,
  onReviewApproval,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    roles,
    users,
    setUsers,
    sodRules,
    setSodRules,
    approvals,
    setApprovals,
    allowedCampuses,
    activeRole,
    hasPermission,
    isReadOnly,
    logAuditEvent,
  } = useAdminState();

  const [tab, setTab] = useState('roles');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('active');
  const [showInactive, setShowInactive] = useState(false);

  // Assign Role Drawer
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignUserId, setAssignUserId] = useState('usr-7');
  const [assignRoleId, setAssignRoleId] = useState('role-fin-approver');
  const [assignCampus, setAssignCampus] = useState<CampusCode>(allowedCampuses[0] ?? 'MAIN');
  const [assignScope, setAssignScope] = useState('All sections');
  const [validFrom, setValidFrom] = useState<EthDate>({year: 2019, month: 2, day: 6});
  const [validTo, setValidTo] = useState<EthDate>({year: 2019, month: 10, day: 30});

  // SoD Conflict Dialog
  const [sodConflictRule, setSodConflictRule] = useState<SodRule | null>(null);
  const [sodReason, setSodReason] = useState('');

  const canManage = hasPermission('cep.roles.manage') && !isReadOnly;
  const canAssign = hasPermission('cep.roles.assign') && !isReadOnly;

  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      if (!showInactive && r.status === 'Inactive') return false;
      if (statusFilter === 'active' && r.status !== 'Active') return false;
      if (statusFilter === 'inactive' && r.status !== 'Inactive') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!`${r.nameEn} ${r.nameAm} ${r.code}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [roles, showInactive, statusFilter, search]);

  const pendingApprovals = useMemo(
    () => approvals.filter((a) => a.status === 'Pending approval'),
    [approvals],
  );

  const checkAndSubmitRoleAssignment = (bypassSod = false) => {
    const targetUser = users.find((u) => u.id === assignUserId);
    const targetRole = roles.find((r) => r.id === assignRoleId);
    if (!targetUser || !targetRole) return;

    // Detect SoD conflict: e.g. HR Officer or Cashier assigned Finance Approver
    if (!bypassSod) {
      const hasPayrollPrep = targetUser.roles.some((r) => r.includes('HR Officer'));
      const hasInvoiceCreate = targetUser.roles.some((r) => r.includes('Cashier'));
      if (hasPayrollPrep && targetRole.code === 'FIN_APPROVER') {
        const rule = sodRules.find((s) => s.id === 'sod-1' && s.status === 'Active');
        if (rule) {
          setSodConflictRule(rule);
          return;
        }
      }
      if (hasInvoiceCreate && targetRole.code === 'FIN_APPROVER') {
        const rule = sodRules.find((s) => s.id === 'sod-2' && s.status === 'Active');
        if (rule) {
          setSodConflictRule(rule);
          return;
        }
      }
    }

    // If privileged role -> create pending approval request 👥
    if (targetRole.privileged) {
      const req: PendingApproval = {
        id: `apr-${Date.now()}`,
        type: 'PrivilegedRoleAssignment',
        titleEn: `Assign ${targetRole.nameEn} 🔐 to ${targetUser.nameEn}`,
        titleAm: `ለ${targetUser.nameAm} ${targetRole.nameAm} 🔐 ድርሻ መመደብ`,
        requesterName: `${activeRole} (Current Session)`,
        requesterRole: activeRole,
        requiredApproverRole: 'Principal',
        campus: assignCampus,
        createdAtLabel: 'Tikimt 5, 2019 · Just now',
        status: 'Pending approval',
        targetEntityId: targetUser.id,
        diffs: [
          {field: 'user', oldValue: targetUser.username, newValue: targetUser.username},
          {field: 'role', oldValue: targetUser.roles.join(', '), newValue: `${targetRole.nameEn} (${assignCampus}, ${assignScope})`},
        ],
      };
      setApprovals((prev) => [req, ...prev]);
      logAuditEvent({
        module: 'Administration',
        action: 'create',
        entityType: 'RoleAssignment',
        entityId: targetUser.username,
        campus: assignCampus,
        summaryEn: `Submitted privileged role request (${targetRole.nameEn}) for ${targetUser.nameEn} — waiting for Principal approval`,
        summaryAm: `ለ${targetUser.nameAm} ከፍተኛ ድርሻ (${targetRole.nameAm}) ጥያቄ ቀርቧል`,
      });
      setAssignOpen(false);
      setTab('approvals');
      toast.add({severity: 'info', summary: t('cep.roles.pendingApprovalToast')});
      return;
    }

    // Non-privileged direct assignment
    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetUser.id && !u.roles.includes(targetRole.nameEn)
          ? {...u, roles: [...u.roles, targetRole.nameEn]}
          : u,
      ),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'User',
      entityId: targetUser.username,
      campus: assignCampus,
      summaryEn: `Assigned role ${targetRole.nameEn} at ${assignCampus} (${assignScope})`,
      summaryAm: `ድርሻ ${targetRole.nameAm} በ${assignCampus} ተመድቧል`,
    });
    setAssignOpen(false);
    toast.add({severity: 'success', summary: t('cep.roles.assignedToast')});
  };

  const handleSubmitSodException = () => {
    if (!sodConflictRule || sodReason.trim().length < 5) return;
    const targetUser = users.find((u) => u.id === assignUserId);
    const req: PendingApproval = {
      id: `apr-sod-${Date.now()}`,
      type: 'SodException',
      titleEn: `SoD Exception (${sodConflictRule.permA} × ${sodConflictRule.permB}) for ${targetUser?.nameEn ?? ''}`,
      titleAm: `የSoD ልዩ ፈቃድ (${sodConflictRule.permA} × ${sodConflictRule.permB})`,
      requesterName: `${activeRole} (Current Session)`,
      requesterRole: activeRole,
      requiredApproverRole: 'Principal',
      campus: assignCampus,
      createdAtLabel: 'Tikimt 5, 2019 · Just now',
      status: 'Pending approval',
      targetEntityId: sodConflictRule.id,
      diffs: [
        {field: 'rule', oldValue: `${sodConflictRule.mode}`, newValue: `Exception until ${validTo.year}-${validTo.month}-${validTo.day}`},
        {field: 'reason', oldValue: '—', newValue: sodReason.trim()},
      ],
    };
    setApprovals((prev) => [req, ...prev]);
    setSodConflictRule(null);
    setSodReason('');
    setAssignOpen(false);
    setTab('approvals');
    toast.add({severity: 'info', summary: t('cep.roles.sodExceptionSubmittedToast')});
  };

  const columns: ColumnDef<RoleRecord>[] = [
    {
      field: 'nameEn',
      header: t('cep.roles.cols.name'),
      render: (r) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-[var(--text-primary)]">
              {locale === 'am' ? r.nameAm : r.nameEn}
            </span>
            {r.privileged && (
              <Tag value={`${t('cep.roles.privilegedBadge')} 🔐`} severity="warn" icon={<Lock className="h-3 w-3" />} />
            )}
          </div>
          <p className="text-xs font-mono text-[var(--text-muted)]">{r.code}</p>
        </div>
      ),
    },
    {
      field: 'usersCount',
      header: t('cep.roles.cols.usersCount'),
      align: 'right',
      render: (r) => <span className="tabular-nums-money">{r.usersCount}</span>,
    },
    {
      field: 'basedOnTemplate',
      header: t('cep.roles.cols.template'),
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--text-secondary)]">{r.basedOnTemplate ?? 'Custom'}</span>
          {r.templateUpdateAvailable && (
            <Tag value={t('cep.roles.templateUpdateBadge')} severity="info" />
          )}
        </div>
      ),
    },
    {
      field: 'version',
      header: t('cep.roles.cols.version'),
      render: (r) => <span className="font-mono text-xs">v{r.version}</span>,
    },
    {
      field: 'status',
      header: t('common.status'),
      render: (r) => <StatusTag status={r.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('cep.roles.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t('cep.roles.subtitle')}
          </p>
        </div>

        {canAssign && (
          <Button
            label={t('cep.roles.assignRoleBtn')}
            icon={<UserPlus className="h-4 w-4" />}
            onClick={() => setAssignOpen(true)}
          />
        )}
      </div>

      <Card>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            {value: 'roles', label: t('cep.roles.tabs.roles')},
            {value: 'sod', label: t('cep.roles.tabs.sod'), icon: <ShieldAlert className="h-4 w-4" />},
            {
              value: 'approvals',
              label: `${t('cep.roles.tabs.pendingApprovals')} (${pendingApprovals.length})`,
              icon: <CheckSquare className="h-4 w-4" />,
            },
          ]}
        >
          {tab === 'roles' && (
            <AdminListShell
              title={t('cep.roles.tabs.roles')}
              totalCount={roles.length}
              filteredCount={filteredRoles.length}
              searchValue={search}
              onSearchChange={setSearch}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              showInactive={showInactive}
              onToggleShowInactive={setShowInactive}
              hasAccess={hasPermission('cep.roles.read')}
              columns={columns}
              rows={filteredRoles}
              rowKey={(r) => r.id}
              onRowClick={(r) => onOpenDetail(r.id)}
              onResetFilters={() => {
                setSearch('');
                setStatusFilter('active');
              }}
              mobileCardRender={(row) => (
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {locale === 'am' ? row.nameAm : row.nameEn}
                      </p>
                      <p className="text-xs font-mono text-[var(--text-muted)]">
                        v{row.version} · {row.usersCount} users
                      </p>
                    </div>
                    <StatusTag status={row.status} />
                  </div>
                  {row.privileged && <Tag value={`${t('cep.roles.privilegedBadge')} 🔐`} severity="warn" />}
                </div>
              )}
            />
          )}

          {tab === 'sod' && (
            <div className="space-y-3">
              <Message severity="info">{t('cep.roles.sodInfo')}</Message>
              <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                {sodRules.map((rule) => (
                  <div key={rule.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[var(--surface-subtle)]">
                          {rule.permA}
                        </span>
                        <span className="text-xs font-bold text-[var(--status-danger-text)]">×</span>
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[var(--surface-subtle)]">
                          {rule.permB}
                        </span>
                        <Tag
                          value={rule.mode}
                          severity={rule.mode === 'Block' ? 'danger' : 'warn'}
                        />
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {locale === 'am' ? rule.descriptionAm : rule.descriptionEn}
                      </p>
                    </div>
                    {canManage && (
                      <Button
                        label={rule.mode === 'Block' ? t('cep.roles.switchToWarn') : t('cep.roles.switchToBlock')}
                        size="sm"
                        variant="outlined"
                        severity="secondary"
                        onClick={() =>
                          setSodRules((prev) =>
                            prev.map((s) =>
                              s.id === rule.id ? {...s, mode: s.mode === 'Block' ? 'Warn' : 'Block'} : s,
                            ),
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'approvals' && (
            <div className="space-y-3">
              {pendingApprovals.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                  {t('cep.roles.noPendingApprovals')}
                </p>
              ) : (
                pendingApprovals.map((apr) => (
                  <PendingApprovalBanner
                    key={apr.id}
                    approval={apr}
                    onReview={onReviewApproval}
                  />
                ))
              )}
            </div>
          )}
        </Tabs>
      </Card>

      {/* Assign Role Drawer */}
      <AdminFormDrawer
        visible={assignOpen}
        onHide={() => setAssignOpen(false)}
        title={t('cep.roles.assignRoleBtn')}
        isDirty
        submitLabel={t('cep.roles.submitAssignBtn')}
        onSubmit={() => checkAndSubmitRoleAssignment(false)}
      >
        <div className="space-y-4">
          <Select<string>
            id="assign-role-user"
            label={t('cep.users.cols.name')}
            value={assignUserId}
            onChange={setAssignUserId}
            options={users.slice(0, 15).map((u) => ({
              label: `${locale === 'am' ? u.nameAm : u.nameEn} (${u.roles.join(', ')})`,
              value: u.id,
            }))}
          />
          <Select<string>
            id="assign-role-select"
            label={t('cep.roles.cols.name')}
            value={assignRoleId}
            onChange={setAssignRoleId}
            options={roles.map((r) => ({
              label: `${locale === 'am' ? r.nameAm : r.nameEn}${r.privileged ? ' 🔐' : ''}`,
              value: r.id,
            }))}
          />
          <Select<CampusCode>
            id="assign-role-campus"
            label={t('campuses.label')}
            value={assignCampus}
            onChange={setAssignCampus}
            required
            options={allowedCampuses.map((c) => ({label: c, value: c}))}
          />
          <Select<string>
            id="assign-role-scope"
            label={t('cep.roles.narrowerScopeLabel')}
            value={assignScope}
            onChange={setAssignScope}
            options={[
              {label: 'All sections', value: 'All sections'},
              {label: 'Secondary 9–12 only', value: 'Secondary 9–12 only'},
              {label: 'Finance Department', value: 'Finance Department'},
              {label: 'Own record only', value: 'Own record only'},
              {label: 'Linked children', value: 'Linked children'},
            ]}
          />
          <DatePicker
            id="assign-valid-from"
            label={t('cep.roles.validFrom')}
            value={validFrom}
            onChange={setValidFrom}
          />
          <DatePicker
            id="assign-valid-to"
            label={t('cep.roles.validTo')}
            value={validTo}
            onChange={setValidTo}
          />
        </div>
      </AdminFormDrawer>

      {/* SoD Conflict Warning Dialog */}
      <Dialog
        visible={Boolean(sodConflictRule)}
        onHide={() => setSodConflictRule(null)}
        header={
          <span className="inline-flex items-center gap-2 text-[var(--status-danger-text)]">
            <AlertTriangle className="h-5 w-5" />
            <span>{t('cep.roles.sodConflictTitle')}</span>
          </span>
        }
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setSodConflictRule(null)} />
            {sodConflictRule?.mode === 'Warn' ? (
              <Button label={t('cep.roles.proceedWithWarning')} severity="warn" onClick={() => {
                setSodConflictRule(null);
                checkAndSubmitRoleAssignment(true);
              }} />
            ) : (
              <Button
                label={`${t('cep.roles.requestSodException')} 👥`}
                severity="danger"
                onClick={handleSubmitSodException}
              />
            )}
          </>
        }
      >
        {sodConflictRule && (
          <div className="space-y-4">
            <Message severity="danger">
              {locale === 'am' ? sodConflictRule.descriptionAm : sodConflictRule.descriptionEn}
            </Message>
            {sodConflictRule.mode === 'Block' && (
              <InputText
                id="sod-exception-reason"
                label={t('cep.roles.sodExceptionReasonLabel')}
                value={sodReason}
                onChange={setSodReason}
                placeholder="e.g. Acting Finance Lead while primary approver is on medical leave"
                required
              />
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
};
