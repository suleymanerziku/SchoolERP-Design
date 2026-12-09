import React, {useMemo, useState} from 'react';
import {CheckCircle2, Lock, Mail, Phone, RefreshCw, ShieldAlert, Unlock} from 'lucide-react';
import {
  Button,
  Card,
  EthDateDisplay,
  MaskedValue,
  Message,
  MoneyDisplay,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminDetailShell,
  ConfirmDeactivateDialog,
  PendingApprovalBanner,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {PendingApproval} from '../../types/admin';

interface UserDetailViewProps {
  userId: string;
  onBack: () => void;
  onReviewApproval: (approval: PendingApproval) => void;
}

export const UserDetailView: React.FC<UserDetailViewProps> = ({
  userId,
  onBack,
  onReviewApproval,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    users,
    setUsers,
    approvals,
    setApprovals,
    auditEvents,
    activeRole,
    hasPermission,
    isReadOnly,
    logAuditEvent,
  } = useAdminState();

  const user = users.find((u) => u.id === userId);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const userApprovals = useMemo(
    () => approvals.filter((a) => a.targetEntityId === user?.id && a.status === 'Pending approval'),
    [approvals, user],
  );

  const userAudit = useMemo(
    () =>
      auditEvents.filter(
        (ev) =>
          (ev.entityType === 'User' && (ev.entityId === user?.id || ev.entityId === user?.username)) ||
          ev.userId === user?.id,
      ),
    [auditEvents, user],
  );

  if (!user) {
    return (
      <Card title={t('cep.users.notFound')}>
        <Button label={t('cep.users.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const canManage = hasPermission('cep.users.manage') && !isReadOnly;
  const canResetMfa = hasPermission('cep.users.resetMfa') && !isReadOnly;
  const canViewRestricted = hasPermission('cep.restricted.salaryClinic');

  const handleUnlock = () => {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? {...u, status: 'Active'} : u)));
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'User',
      entityId: user.username,
      campus: user.defaultCampus,
      summaryEn: `Unlocked account ${user.username}`,
      summaryAm: `መለያ ${user.username} ተከፍቷል`,
      diffs: [{field: 'status', oldValue: 'Locked', newValue: 'Active'}],
    });
    toast.add({severity: 'success', summary: t('cep.users.unlockedToast')});
  };

  const handleRequestMfaReset = () => {
    const newReq: PendingApproval = {
      id: `apr-${Date.now()}`,
      type: 'MfaReset',
      titleEn: `Reset MFA device for ${user.nameEn}`,
      titleAm: `የ${user.nameAm}ን MFA መሣሪያ ዳግም ማስጀመር`,
      requesterName: `${activeRole} (Current Session)`,
      requesterRole: activeRole,
      requiredApproverRole: 'Principal',
      campus: user.defaultCampus,
      createdAtLabel: 'Tikimt 5, 2019 · Just now',
      status: 'Pending approval',
      targetEntityId: user.id,
      diffs: [
        {field: 'mfaEnabled', oldValue: String(user.mfaEnabled), newValue: 'Reset & require re-enrolment'},
      ],
    };
    setApprovals((prev) => [newReq, ...prev]);
    logAuditEvent({
      module: 'Administration',
      action: 'create',
      entityType: 'User',
      entityId: user.username,
      campus: user.defaultCampus,
      summaryEn: `Requested MFA reset for ${user.username} (waiting for Principal approval 👥)`,
      summaryAm: `ለ${user.username} የMFA ዳግም ማስጀመር ተጠይቋል (የርዕሰ መምህር ማጽደቅ ይጠብቃል)`,
    });
    toast.add({severity: 'info', summary: t('cep.users.mfaResetRequestedToast')});
  };

  const handleDeactivate = (reason: string) => {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? {...u, status: 'Inactive'} : u)));
    logAuditEvent({
      module: 'Administration',
      action: 'deactivate',
      entityType: 'User',
      entityId: user.username,
      campus: user.defaultCampus,
      summaryEn: `Deactivated user ${user.username}: ${reason}`,
      summaryAm: `ተጠቃሚ ${user.username} ቦዝኗል፡ ${reason}`,
      diffs: [
        {field: 'status', oldValue: user.status, newValue: 'Inactive'},
        {field: 'reason', oldValue: '—', newValue: reason},
      ],
    });
    setDeactivateOpen(false);
    toast.add({severity: 'warn', summary: t('cep.users.deactivatedToast')});
  };

  return (
    <>
      <AdminDetailShell
        title={locale === 'am' ? user.nameAm : user.nameEn}
        subtitle={`${user.personType}${user.linkedRecordCode ? ` · ${user.linkedRecordCode}` : ''}`}
        code={user.username}
        status={user.status}
        backLabel={t('cep.users.backToList')}
        onBack={onBack}
        hasAccess={hasPermission('cep.users.read')}
        auditEvents={userAudit}
        facts={[
          {label: t('cep.users.cols.campuses'), value: `${user.campuses.join(', ')} (Default: ${user.defaultCampus})`},
          {label: t('cep.users.cols.roles'), value: user.roles.join(', ')},
          {
            label: t('cep.users.cols.mfa'),
            value: user.mfaEnabled ? (
              <Tag value={t('cep.users.mfaOn')} severity="success" />
            ) : (
              <Tag value={t('cep.users.mfaOff')} severity={user.hasPrivilegedRole ? 'danger' : 'secondary'} />
            ),
          },
        ]}
        topBanner={
          <div className="space-y-2">
            {!user.mfaEnabled && user.hasPrivilegedRole && (
              <Message severity="danger" icon={<ShieldAlert className="h-4 w-4 shrink-0" />}>
                {t('cep.users.privilegedNoMfaSingle')}
              </Message>
            )}
            {userApprovals.map((apr) => (
              <PendingApprovalBanner key={apr.id} approval={apr} onReview={onReviewApproval} />
            ))}
          </div>
        }
        actions={
          canManage ? (
            <>
              {user.status === 'Locked' && (
                <Button
                  label={t('cep.users.unlockBtn')}
                  severity="success"
                  variant="outlined"
                  icon={<Unlock className="h-4 w-4" />}
                  onClick={handleUnlock}
                />
              )}
              {user.status !== 'Inactive' && (
                <Button
                  label={`${t('cep.users.deactivateBtn')} 🔐`}
                  severity="danger"
                  variant="outlined"
                  icon={<Lock className="h-4 w-4" />}
                  onClick={() => setDeactivateOpen(true)}
                />
              )}
            </>
          ) : undefined
        }
        tabs={[
          {
            value: 'profile',
            label: t('cep.users.detailTabs.profile'),
            content: (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                  <h3 className="font-semibold text-[var(--text-primary)]">{t('cep.users.linkedRecordLabel')}</h3>
                  <p className="text-[var(--text-secondary)]">
                    {user.personType} · <span className="font-mono">{user.linkedRecordCode ?? 'External'}</span>
                  </p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                  <h3 className="font-semibold text-[var(--text-primary)]">{t('cep.users.restrictedFieldsTitle')}</h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)]">{t('cep.users.salaryField')}</span>
                    <MaskedValue allowed={canViewRestricted}>
                      <MoneyDisplay amount={user.restrictedSalaryEtb ?? 0} />
                    </MaskedValue>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)]">{t('cep.users.bankField')}</span>
                    <MaskedValue allowed={canViewRestricted}>
                      <span className="font-mono">{user.restrictedBankAccount ?? '—'}</span>
                    </MaskedValue>
                  </div>
                </div>
              </div>
            ),
          },
          {
            value: 'roles',
            label: t('cep.users.detailTabs.rolesScope'),
            content: (
              <div className="space-y-3">
                {user.roles.map((r) => (
                  <div key={r} className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[var(--text-primary)]">{r}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('cep.campuses.assigned')}: {user.campuses.join(', ')} · {t('cep.campuses.effectiveDates')}: {user.campusValidFrom ?? '2026-09-12'}
                      </p>
                    </div>
                    <StatusTag status="Active" />
                  </div>
                ))}
              </div>
            ),
          },
          {
            value: 'campuses',
            label: t('cep.users.detailTabs.campuses'),
            content: (
              <div className="space-y-2">
                {user.campuses.map((c) => (
                  <div key={c} className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex items-center justify-between">
                    <span className="font-mono font-semibold text-sm">{c}</span>
                    {user.defaultCampus === c && <Tag value={t('cep.campuses.defaultLabel')} severity="info" />}
                  </div>
                ))}
              </div>
            ),
          },
          {
            value: 'contacts',
            label: t('cep.users.detailTabs.contacts'),
            content: (
              <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-[var(--text-muted)]" />
                    <span className="text-sm font-mono">{user.email}</span>
                  </div>
                  <Tag
                    value={user.emailVerified ? t('cep.profile.verified') : t('cep.status.pending')}
                    severity={user.emailVerified ? 'success' : 'warn'}
                    icon={user.emailVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : undefined}
                  />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-[var(--text-muted)]" />
                    <span className="text-sm font-mono">{user.phone}</span>
                  </div>
                  <Tag
                    value={user.phoneVerified ? t('cep.profile.verified') : t('cep.status.pending')}
                    severity={user.phoneVerified ? 'success' : 'warn'}
                  />
                </div>
              </div>
            ),
          },
          {
            value: 'security',
            label: t('cep.users.detailTabs.security'),
            content: (
              <div className="space-y-4">
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{t('cep.users.cols.mfa')}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {user.mfaEnabled ? t('cep.users.mfaEnrolledDesc') : t('cep.users.mfaNotEnrolledDesc')}
                    </p>
                  </div>
                  {canResetMfa && (
                    <Button
                      label={`${t('cep.users.resetMfaBtn')} 👥`}
                      size="sm"
                      variant="outlined"
                      severity="warn"
                      icon={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={handleRequestMfaReset}
                    />
                  )}
                </div>
              </div>
            ),
          },
          {
            value: 'signins',
            label: t('cep.users.detailTabs.signInHistory'),
            content:
              user.signInHistory.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">{t('cep.users.noSignIns')}</p>
              ) : (
                <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  {user.signInHistory.map((si) => (
                    <div key={si.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-medium text-sm text-[var(--text-primary)]">{si.device}</p>
                        <p className="text-[var(--text-muted)] font-mono">
                          {si.ip} · {si.location}
                        </p>
                      </div>
                      <div className="text-right space-y-1">
                        <StatusTag status={si.outcome === 'Success' ? 'Active' : si.outcome === 'Locked' ? 'Locked' : si.outcome === 'Failed' ? 'Failed' : 'Pending'} />
                        <div className="text-[var(--text-muted)]">
                          <EthDateDisplay date={si.ethDate} inlineSecondary /> · {si.timeLabel}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ),
          },
        ]}
      />

      <ConfirmDeactivateDialog
        visible={deactivateOpen}
        onHide={() => setDeactivateOpen(false)}
        title={`${t('cep.users.deactivateBtn')} (${user.username})`}
        warningText={t('cep.users.deactivateWarning')}
        confirmLabel={`${t('cep.users.deactivateBtn')} 🔐`}
        onConfirm={handleDeactivate}
      />
    </>
  );
};
