import React, {useMemo, useState} from 'react';
import {AlertTriangle, Lock, Save, Search, Sparkles, UserMinus, UserPlus} from 'lucide-react';
import {
  Button,
  Card,
  DatePicker,
  Dialog,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminDetailShell,
  AdminFormDrawer,
  ConfirmDeactivateDialog,
  DiffViewer,
  PendingApprovalBanner,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {
  AuditDiffEntry,
  CampusCode,
  CrudAction,
  PendingApproval,
  PermissionMatrixRow,
  SodRule,
  UserRecord,
} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

interface RoleDetailViewProps {
  roleId: string;
  onBack: () => void;
  onReviewApproval?: (approval: PendingApproval) => void;
}

const CRUD_COLS: CrudAction[] = ['Read', 'Create', 'Update', 'Approve', 'Deactivate', 'Export'];

export const RoleDetailView: React.FC<RoleDetailViewProps> = ({
  roleId,
  onBack,
  onReviewApproval,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    roles,
    setRoles,
    users,
    setUsers,
    sodRules,
    approvals,
    setApprovals,
    allowedCampuses,
    activeRole,
    auditEvents,
    hasPermission,
    isReadOnly,
    logAuditEvent,
  } = useAdminState();

  const role = roles.find((r) => r.id === roleId);

  const [permSearch, setPermSearch] = useState('');
  const [draftMatrix, setDraftMatrix] = useState<PermissionMatrixRow[]>(
    () => role?.matrix.map((m) => ({...m, actions: {...m.actions}})) ?? [],
  );
  const [draftPrivileged, setDraftPrivileged] = useState<boolean>(role?.privileged ?? false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState<EthDate>({year: 2019, month: 2, day: 6});

  // Multi-user assignment drawer state
  const [assignUsersOpen, setAssignUsersOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [assignCampus, setAssignCampus] = useState<CampusCode>(allowedCampuses[0] ?? 'MAIN');
  const [assignScope, setAssignScope] = useState('All sections');
  const [validFrom, setValidFrom] = useState<EthDate>({year: 2019, month: 2, day: 6});
  const [validTo, setValidTo] = useState<EthDate>({year: 2019, month: 10, day: 30});

  // SoD conflict check state
  const [sodConflicts, setSodConflicts] = useState<Array<{user: UserRecord; rule: SodRule}>>([]);
  const [sodReason, setSodReason] = useState('');

  // Revoke user from role state
  const [revokeTarget, setRevokeTarget] = useState<UserRecord | null>(null);

  const assignedUsers = useMemo(
    () =>
      role
        ? users.filter((u) =>
            u.roles.some((ur) => ur.toLowerCase().includes(role.nameEn.toLowerCase())),
          )
        : [],
    [users, role],
  );

  const roleApprovals = useMemo(
    () =>
      role
        ? approvals.filter(
            (a) =>
              a.status === 'Pending approval' &&
              (a.targetEntityId === role.id || a.roleNameToAssign === `${role.nameEn}${role.privileged ? ' 🔐' : ''}` || a.roleNameToAssign === role.nameEn),
          )
        : [],
    [approvals, role],
  );

  const roleAudit = useMemo(
    () =>
      auditEvents.filter(
        (ev) =>
          (ev.entityType === 'Role' && ev.entityId === role?.id) ||
          (ev.entityType === 'RoleAssignment' && ev.entityId === role?.code),
      ),
    [auditEvents, role],
  );

  const computedDiffs = useMemo<AuditDiffEntry[]>(() => {
    if (!role) return [];
    const list: AuditDiffEntry[] = [];
    if (draftPrivileged !== role.privileged) {
      list.push({
        field: 'privileged',
        oldValue: String(role.privileged),
        newValue: String(draftPrivileged),
      });
    }
    draftMatrix.forEach((row, idx) => {
      const orig = role.matrix[idx];
      if (!orig) return;
      for (const act of CRUD_COLS) {
        if (row.actions[act] !== orig.actions[act]) {
          list.push({
            field: `${row.resourceEn}.${act}`,
            oldValue: String(orig.actions[act]),
            newValue: String(row.actions[act]),
          });
        }
      }
    });
    return list;
  }, [draftMatrix, draftPrivileged, role]);

  const groupedMatrix = useMemo(() => {
    const q = permSearch.toLowerCase();
    const groups = new Map<string, PermissionMatrixRow[]>();
    for (const row of draftMatrix) {
      if (q && !`${row.module} ${row.resourceEn} ${row.resourceAm}`.toLowerCase().includes(q)) continue;
      const list = groups.get(row.module) ?? [];
      list.push(row);
      groups.set(row.module, list);
    }
    return Array.from(groups.entries());
  }, [draftMatrix, permSearch]);

  // Candidate users for multi-select assignment
  const candidateUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (u.status === 'Inactive') return false;
      if (!u.campuses.some((c) => allowedCampuses.includes(c))) return false;
      if (q) {
        const hay = `${u.nameEn} ${u.nameAm} ${u.username} ${u.roles.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, allowedCampuses, userSearch]);

  const unassignedMatchingIds = useMemo(
    () =>
      role
        ? candidateUsers
            .filter((u) => !u.roles.some((ur) => ur.toLowerCase().includes(role.nameEn.toLowerCase())))
            .map((u) => u.id)
        : [],
    [candidateUsers, role],
  );

  if (!role) {
    return (
      <Card title={t('cep.roles.notFound')}>
        <Button label={t('cep.roles.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const canManage = hasPermission('cep.roles.manage') && !isReadOnly;
  const canAssign = hasPermission('cep.roles.assign') && !isReadOnly;

  const togglePerm = (rowId: string, action: CrudAction) => {
    if (!canManage) return;
    setDraftMatrix((prev) =>
      prev.map((row) =>
        row.id === rowId ? {...row, actions: {...row.actions, [action]: !row.actions[action]}} : row,
      ),
    );
  };

  const handleSaveRole = () => {
    const nextVersion = role.version + 1;
    setRoles((prev) =>
      prev.map((r) =>
        r.id === role.id
          ? {
              ...r,
              privileged: draftPrivileged,
              version: nextVersion,
              matrix: draftMatrix,
              templateUpdateAvailable: false,
            }
          : r,
      ),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'Role',
      entityId: role.id,
      campus: 'TENANT',
      summaryEn: `Updated role ${role.nameEn} to v${nextVersion} (${computedDiffs.length} change(s))`,
      summaryAm: `ድርሻ ${role.nameAm} ወደ v${nextVersion} ተዘምኗል`,
      diffs: computedDiffs,
    });
    setReviewOpen(false);
    toast.add({severity: 'success', summary: t('cep.roles.roleSavedToast', {version: nextVersion})});
  };

  const toggleSelectUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const executeAssignment = (targetUsers: UserRecord[]) => {
    if (targetUsers.length === 0) return;
    const roleLabel = `${role.nameEn}${role.privileged ? ' 🔐' : ''}`;
    const namesSummary = targetUsers.map((u) => u.nameEn).join(', ');

    if (role.privileged) {
      const req: PendingApproval = {
        id: `apr-${Date.now()}`,
        type: 'PrivilegedRoleAssignment',
        titleEn:
          targetUsers.length === 1
            ? `Assign ${role.nameEn} 🔐 to ${targetUsers[0].nameEn}`
            : `Assign ${role.nameEn} 🔐 to ${targetUsers.length} users`,
        titleAm:
          targetUsers.length === 1
            ? `ለ${targetUsers[0].nameAm} ${role.nameAm} 🔐 ድርሻ መመደብ`
            : `ለ${targetUsers.length} ተጠቃሚዎች ${role.nameAm} 🔐 ድርሻ መመደብ`,
        requesterName: `${activeRole} (Current Session)`,
        requesterRole: activeRole,
        requiredApproverRole: 'Principal',
        campus: assignCampus,
        createdAtLabel: 'Tikimt 5, 2019 · Just now',
        status: 'Pending approval',
        targetEntityId: role.id,
        targetEntityIds: targetUsers.map((u) => u.id),
        roleNameToAssign: roleLabel,
        diffs: [
          {field: 'role', oldValue: '—', newValue: `${roleLabel} (${assignCampus}, ${assignScope})`},
          {field: 'users', oldValue: `${assignedUsers.length} assigned`, newValue: `+${targetUsers.length}: ${namesSummary}`},
        ],
      };
      setApprovals((prev) => [req, ...prev]);
      logAuditEvent({
        module: 'Administration',
        action: 'create',
        entityType: 'RoleAssignment',
        entityId: role.code,
        campus: assignCampus,
        summaryEn: `Submitted privileged role request (${role.nameEn}) for ${targetUsers.length} user(s) — waiting for Principal approval`,
        summaryAm: `ለ${targetUsers.length} ተጠቃሚ(ዎች) የ${role.nameAm} ከፍተኛ ድርሻ ጥያቄ ቀርቧል`,
        diffs: req.diffs,
      });
      setAssignUsersOpen(false);
      setSelectedUserIds([]);
      toast.add({severity: 'info', summary: t('cep.roles.pendingApprovalToast')});
      return;
    }

    // Non-privileged role: apply immediately to all selected users
    const targetIds = targetUsers.map((u) => u.id);
    setUsers((prev) =>
      prev.map((u) =>
        targetIds.includes(u.id) && !u.roles.includes(role.nameEn)
          ? {
              ...u,
              roles: [...u.roles, role.nameEn],
              campuses: u.campuses.includes(assignCampus) ? u.campuses : [...u.campuses, assignCampus],
            }
          : u,
      ),
    );
    setRoles((prev) =>
      prev.map((r) => (r.id === role.id ? {...r, usersCount: assignedUsers.length + targetUsers.length} : r)),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'RoleAssignment',
      entityId: role.code,
      campus: assignCampus,
      summaryEn: `Added ${targetUsers.length} user(s) to ${role.nameEn} (${assignCampus}, ${assignScope})`,
      summaryAm: `${targetUsers.length} ተጠቃሚ(ዎች) ወደ ${role.nameAm} ተጨምረዋል`,
      diffs: [{field: 'addedUsers', oldValue: '—', newValue: namesSummary}],
    });
    setAssignUsersOpen(false);
    setSelectedUserIds([]);
    toast.add({
      severity: 'success',
      summary: t('cep.roles.multiAssignedToast', {count: targetUsers.length}),
    });
  };

  const handleSubmitMultiAssign = () => {
    const selected = users.filter((u) => selectedUserIds.includes(u.id));
    if (selected.length === 0) return;

    // Check SoD conflicts across all selected users
    const conflicts: Array<{user: UserRecord; rule: SodRule}> = [];
    for (const u of selected) {
      const hasPayrollPrep = u.roles.some((r) => r.includes('HR Officer'));
      const hasInvoiceCreate = u.roles.some((r) => r.includes('Cashier'));
      const hasUserManage = u.roles.some((r) => r.includes('System Administrator'));

      if (hasPayrollPrep && role.code === 'FIN_APPROVER') {
        const rule = sodRules.find((s) => s.id === 'sod-1' && s.status === 'Active');
        if (rule) conflicts.push({user: u, rule});
      } else if (hasInvoiceCreate && role.code === 'FIN_APPROVER') {
        const rule = sodRules.find((s) => s.id === 'sod-2' && s.status === 'Active');
        if (rule) conflicts.push({user: u, rule});
      } else if (hasUserManage && role.privileged && role.code !== 'SYSADMIN') {
        const rule = sodRules.find((s) => s.id === 'sod-3' && s.status === 'Active');
        if (rule) conflicts.push({user: u, rule});
      }
    }

    if (conflicts.length > 0) {
      setSodConflicts(conflicts);
      return;
    }

    executeAssignment(selected);
  };

  const handleRequestSodException = () => {
    if (sodConflicts.length === 0 || sodReason.trim().length < 5) return;
    const rule = sodConflicts[0].rule;
    const names = sodConflicts.map((c) => c.user.nameEn).join(', ');
    const req: PendingApproval = {
      id: `apr-sod-${Date.now()}`,
      type: 'SodException',
      titleEn: `SoD Exception (${rule.permA} × ${rule.permB}) for ${sodConflicts.length} user(s)`,
      titleAm: `የSoD ልዩ ፈቃድ (${rule.permA} × ${rule.permB})`,
      requesterName: `${activeRole} (Current Session)`,
      requesterRole: activeRole,
      requiredApproverRole: 'Principal',
      campus: assignCampus,
      createdAtLabel: 'Tikimt 5, 2019 · Just now',
      status: 'Pending approval',
      targetEntityId: role.id,
      diffs: [
        {field: 'users', oldValue: '—', newValue: names},
        {field: 'rule', oldValue: rule.mode, newValue: `Exception until ${validTo.year}-${validTo.month}-${validTo.day}`},
        {field: 'reason', oldValue: '—', newValue: sodReason.trim()},
      ],
    };
    setApprovals((prev) => [req, ...prev]);
    setSodConflicts([]);
    setSodReason('');
    setAssignUsersOpen(false);
    setSelectedUserIds([]);
    toast.add({severity: 'info', summary: t('cep.roles.sodExceptionSubmittedToast')});
  };

  const handleRevokeUser = (reason: string) => {
    if (!revokeTarget) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === revokeTarget.id
          ? {
              ...u,
              roles: u.roles.filter((ur) => !ur.toLowerCase().includes(role.nameEn.toLowerCase())),
            }
          : u,
      ),
    );
    setRoles((prev) =>
      prev.map((r) =>
        r.id === role.id ? {...r, usersCount: Math.max(0, assignedUsers.length - 1)} : r,
      ),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'deactivate',
      entityType: 'RoleAssignment',
      entityId: role.code,
      campus: 'TENANT',
      summaryEn: `Revoked ${role.nameEn} from ${revokeTarget.nameEn}: ${reason}`,
      summaryAm: `${role.nameAm} ከ${revokeTarget.nameAm} ተነስቷል፡ ${reason}`,
      diffs: [
        {field: 'user', oldValue: revokeTarget.username, newValue: revokeTarget.username},
        {field: 'role', oldValue: role.nameEn, newValue: 'Revoked'},
      ],
    });
    setRevokeTarget(null);
    toast.add({severity: 'warn', summary: t('cep.roles.revokedUserToast')});
  };

  return (
    <>
      <AdminDetailShell
        title={locale === 'am' ? role.nameAm : role.nameEn}
        subtitle={role.basedOnTemplate}
        code={`${role.code} · v${role.version}`}
        status={role.status}
        backLabel={t('cep.roles.backToList')}
        onBack={onBack}
        hasAccess={hasPermission('cep.roles.read')}
        auditEvents={roleAudit}
        facts={[
          {label: t('cep.roles.cols.usersCount'), value: String(assignedUsers.length)},
          {label: t('cep.roles.cols.version'), value: `v${role.version}`},
          {
            label: t('cep.roles.privilegedBadge'),
            value: draftPrivileged ? <Tag value="Yes 🔐" severity="warn" /> : 'No',
          },
        ]}
        topBanner={
          <div className="space-y-2">
            {role.templateUpdateAvailable && (
              <Message
                severity="info"
                icon={<Sparkles className="h-4 w-4 shrink-0" />}
                action={
                  canManage ? (
                    <Button
                      label={t('cep.roles.applyTemplateUpdate')}
                      size="sm"
                      variant="outlined"
                      onClick={() => {
                        setRoles((prev) =>
                          prev.map((r) => (r.id === role.id ? {...r, templateUpdateAvailable: false} : r)),
                        );
                        toast.add({severity: 'success', summary: t('cep.roles.templateUpdatedToast')});
                      }}
                    />
                  ) : undefined
                }
              >
                {t('cep.roles.templateUpdateNotice')}
              </Message>
            )}
            {roleApprovals.map((apr) => (
              <PendingApprovalBanner
                key={apr.id}
                approval={apr}
                onReview={(a) => onReviewApproval?.(a)}
              />
            ))}
          </div>
        }
        actions={
          <>
            {canAssign && (
              <Button
                label={t('cep.roles.addUsersBtn')}
                variant="outlined"
                icon={<UserPlus className="h-4 w-4" />}
                onClick={() => setAssignUsersOpen(true)}
              />
            )}
            {canManage && (
              <Button
                label={t('cep.roles.reviewAndSaveBtn')}
                icon={<Save className="h-4 w-4" />}
                disabled={computedDiffs.length === 0}
                onClick={() => setReviewOpen(true)}
              />
            )}
          </>
        }
        tabs={[
          {
            value: 'matrix',
            label: t('cep.roles.detailTabs.matrix'),
            content: (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="w-full sm:w-72">
                    <InputText
                      id="perm-search"
                      size="sm"
                      value={permSearch}
                      onChange={setPermSearch}
                      placeholder={t('cep.roles.searchPermissions')}
                      leadingIcon={<Search className="h-4 w-4" />}
                    />
                  </div>
                  <label className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftPrivileged}
                      disabled={!canManage}
                      onChange={(e) => setDraftPrivileged(e.target.checked)}
                      className="accent-[var(--brand-primary)] h-4 w-4"
                    />
                    <Lock className="h-3.5 w-3.5 text-[var(--status-warning-text)]" />
                    <span>{t('cep.roles.privilegedToggleLabel')}</span>
                  </label>
                </div>

                <div className="overflow-x-auto border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-xs text-[var(--text-secondary)]">
                        <th className="px-4 py-3">{t('cep.roles.resourceHeader')}</th>
                        {CRUD_COLS.map((act) => (
                          <th key={act} className="px-3 py-3 text-center">
                            {act}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--surface-border)]">
                      {groupedMatrix.map(([moduleName, rows]) => (
                        <React.Fragment key={moduleName}>
                          <tr className="bg-[var(--surface-subtle)]/50">
                            <td colSpan={7} className="px-4 py-2 text-xs font-bold text-[var(--text-secondary)]">
                              {moduleName}
                            </td>
                          </tr>
                          {rows.map((row) => (
                            <tr key={row.id}>
                              <td className="px-4 py-2.5 text-sm text-[var(--text-primary)]">
                                {locale === 'am' ? row.resourceAm : row.resourceEn}
                              </td>
                              {CRUD_COLS.map((act) => (
                                <td key={act} className="px-3 py-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    aria-label={`${row.resourceEn} ${act}`}
                                    checked={row.actions[act]}
                                    disabled={!canManage}
                                    onChange={() => togglePerm(row.id, act)}
                                    className="accent-[var(--brand-primary)] h-4 w-4 cursor-pointer"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ),
          },
          {
            value: 'users',
            label: `${t('cep.roles.detailTabs.assignedUsers')} (${assignedUsers.length})`,
            content: (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-[var(--text-secondary)]">
                    {t('cep.roles.assignedUsersSummary', {
                      count: assignedUsers.length,
                      role: locale === 'am' ? role.nameAm : role.nameEn,
                    })}
                  </p>
                  {canAssign && (
                    <Button
                      label={t('cep.roles.addUsersBtn')}
                      size="sm"
                      icon={<UserPlus className="h-4 w-4" />}
                      onClick={() => setAssignUsersOpen(true)}
                    />
                  )}
                </div>

                {assignedUsers.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] py-6 text-center border border-dashed border-[var(--surface-border)] rounded-[var(--radius-md)]">
                    {t('cep.roles.noAssignedUsers')}
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                    {assignedUsers.map((u) => (
                      <div key={u.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-[var(--text-primary)]">
                              {locale === 'am' ? u.nameAm : u.nameEn}
                            </span>
                            <span className="text-xs font-mono text-[var(--text-muted)]">{u.username}</span>
                            <StatusTag status={u.status} />
                          </div>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {u.personType}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs text-[var(--text-secondary)]">{u.campuses.join(', ')}</span>
                          {canAssign && (
                            <Button
                              label={t('cep.roles.revokeBtn')}
                              size="sm"
                              variant="outlined"
                              severity="danger"
                              icon={<UserMinus className="h-3.5 w-3.5" />}
                              onClick={() => setRevokeTarget(u)}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* Multi-User Role Assignment Drawer */}
      <AdminFormDrawer
        visible={assignUsersOpen}
        onHide={() => {
          setAssignUsersOpen(false);
          setSelectedUserIds([]);
          setUserSearch('');
        }}
        title={`${t('cep.roles.addUsersToRoleTitle', {role: locale === 'am' ? role.nameAm : role.nameEn})}`}
        isDirty={selectedUserIds.length > 0}
        submitLabel={
          role.privileged
            ? `${t('cep.roles.requestAssignCountBtn', {count: selectedUserIds.length})} 👥`
            : t('cep.roles.assignCountBtn', {count: selectedUserIds.length})
        }
        submitDisabled={selectedUserIds.length === 0}
        onSubmit={handleSubmitMultiAssign}
      >
        <div className="space-y-4">
          {role.privileged && (
            <Message severity="warn">
              {t('cep.roles.privilegedMultiApprovalNote')}
            </Message>
          )}

          {/* Multi-select user picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {t('cep.roles.selectUsersLabel')} ({selectedUserIds.length})
              </span>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedUserIds(unassignedMatchingIds)}
                  className="text-[var(--brand-primary-text)] hover:underline cursor-pointer"
                >
                  {t('cep.roles.selectAllMatching')}
                </button>
                {selectedUserIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedUserIds([])}
                    className="text-[var(--text-muted)] hover:underline cursor-pointer"
                  >
                    {t('cep.roles.clearSelection')}
                  </button>
                )}
              </div>
            </div>

            <InputText
              id="multi-assign-user-search"
              size="sm"
              value={userSearch}
              onChange={setUserSearch}
              placeholder={t('cep.users.searchPlaceholder')}
              leadingIcon={<Search className="h-4 w-4" />}
            />

            <div className="max-h-60 overflow-y-auto border border-[var(--surface-border)] rounded-[var(--radius-md)] divide-y divide-[var(--surface-border)]">
              {candidateUsers.map((u) => {
                const alreadyAssigned = u.roles.some((ur) =>
                  ur.toLowerCase().includes(role.nameEn.toLowerCase()),
                );
                const checked = selectedUserIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 text-sm ${
                      alreadyAssigned
                        ? 'bg-[var(--surface-subtle)]/50 opacity-60 cursor-not-allowed'
                        : 'hover:bg-[var(--surface-subtle)]/40 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={alreadyAssigned || checked}
                        disabled={alreadyAssigned}
                        onChange={() => toggleSelectUser(u.id)}
                        className="accent-[var(--brand-primary)] h-4 w-4 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)] truncate">
                          {locale === 'am' ? u.nameAm : u.nameEn}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate font-mono">
                          {u.username} · {u.roles.join(', ')}
                        </p>
                      </div>
                    </div>
                    {alreadyAssigned ? (
                      <Tag value={t('cep.roles.alreadyAssigned')} severity="secondary" />
                    ) : (
                      <span className="text-xs font-mono text-[var(--text-muted)] shrink-0">
                        {u.campuses.join(', ')}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          <Select<CampusCode>
            id="multi-assign-campus"
            label={t('campuses.label')}
            value={assignCampus}
            onChange={setAssignCampus}
            required
            options={allowedCampuses.map((c) => ({label: c, value: c}))}
          />

          <Select<string>
            id="multi-assign-scope"
            label={t('cep.roles.narrowerScopeLabel')}
            value={assignScope}
            onChange={setAssignScope}
            options={[
              {label: 'All sections', value: 'All sections'},
              {label: 'Secondary 9–12 only', value: 'Secondary 9–12 only'},
              {label: 'Finance Department', value: 'Finance Department'},
              {label: 'Own record only', value: 'Own record only'},
            ]}
          />

          <DatePicker
            id="multi-assign-valid-from"
            label={t('cep.roles.validFrom')}
            value={validFrom}
            onChange={setValidFrom}
          />
          <DatePicker
            id="multi-assign-valid-to"
            label={t('cep.roles.validTo')}
            value={validTo}
            onChange={setValidTo}
          />
        </div>
      </AdminFormDrawer>

      {/* SoD Conflict Warning Dialog for Multi-User Assignment */}
      <Dialog
        visible={sodConflicts.length > 0}
        onHide={() => setSodConflicts([])}
        header={
          <span className="inline-flex items-center gap-2 text-[var(--status-danger-text)]">
            <AlertTriangle className="h-5 w-5" />
            <span>{t('cep.roles.sodConflictTitle')}</span>
          </span>
        }
        footer={
          <>
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={() => setSodConflicts([])}
            />
            {selectedUserIds.length > sodConflicts.length && (
              <Button
                label={t('cep.roles.skipConflictsBtn')}
                variant="outlined"
                onClick={() => {
                  const conflictIds = sodConflicts.map((c) => c.user.id);
                  const cleanUsers = users.filter(
                    (u) => selectedUserIds.includes(u.id) && !conflictIds.includes(u.id),
                  );
                  setSodConflicts([]);
                  executeAssignment(cleanUsers);
                }}
              />
            )}
            {sodConflicts[0]?.rule.mode === 'Warn' ? (
              <Button
                label={t('cep.roles.proceedWithWarning')}
                severity="warn"
                onClick={() => {
                  const selected = users.filter((u) => selectedUserIds.includes(u.id));
                  setSodConflicts([]);
                  executeAssignment(selected);
                }}
              />
            ) : (
              <Button
                label={`${t('cep.roles.requestSodException')} 👥`}
                severity="danger"
                onClick={handleRequestSodException}
              />
            )}
          </>
        }
      >
        {sodConflicts.length > 0 && (
          <div className="space-y-4">
            <Message severity="danger">
              {locale === 'am' ? sodConflicts[0].rule.descriptionAm : sodConflicts[0].rule.descriptionEn}
            </Message>
            <div className="text-xs space-y-1">
              <p className="font-semibold text-[var(--text-primary)]">{t('cep.roles.conflictingUsersLabel')}:</p>
              <ul className="list-disc pl-5 text-[var(--text-secondary)]">
                {sodConflicts.map((c) => (
                  <li key={c.user.id}>
                    {locale === 'am' ? c.user.nameAm : c.user.nameEn} ({c.user.roles.join(', ')})
                  </li>
                ))}
              </ul>
            </div>
            {sodConflicts[0].rule.mode === 'Block' && (
              <InputText
                id="multi-sod-reason"
                label={t('cep.roles.sodExceptionReasonLabel')}
                value={sodReason}
                onChange={setSodReason}
                placeholder="e.g. Acting cover during term 1 close"
                required
              />
            )}
          </div>
        )}
      </Dialog>

      {/* Revoke Role Confirmation Dialog */}
      <ConfirmDeactivateDialog
        visible={Boolean(revokeTarget)}
        onHide={() => setRevokeTarget(null)}
        title={t('cep.roles.revokeDialogTitle', {
          user: revokeTarget ? (locale === 'am' ? revokeTarget.nameAm : revokeTarget.nameEn) : '',
        })}
        warningText={t('cep.roles.revokeWarning', {
          role: locale === 'am' ? role.nameAm : role.nameEn,
        })}
        confirmLabel={`${t('cep.roles.revokeBtn')} 🔐`}
        onConfirm={handleRevokeUser}
      />

      {/* Change Summary Diff + Version Bump Dialog */}
      <Dialog
        visible={reviewOpen}
        onHide={() => setReviewOpen(false)}
        maxWidthClass="max-w-2xl"
        header={t('cep.roles.changeSummaryTitle', {
          oldVer: role.version,
          newVer: role.version + 1,
        })}
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setReviewOpen(false)} />
            <Button label={t('cep.roles.confirmSaveVersion')} onClick={handleSaveRole} />
          </>
        }
      >
        <div className="space-y-4">
          <DiffViewer diffs={computedDiffs} />
          <DatePicker
            id="role-effective-date"
            label={t('cep.shared.form.changesApplyFrom')}
            value={effectiveDate}
            onChange={setEffectiveDate}
          />
        </div>
      </Dialog>
    </>
  );
};
