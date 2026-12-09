import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Database,
  Globe,
  HardDrive,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  EthDateDisplay,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminDetailShell,
  ConfirmDeactivateDialog,
  StatusTag,
  StepUpMfaDialog,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {SupportAccessLog} from '../../types/admin';

interface TenantDetailViewProps {
  tenantId: string;
  initialProvisioningOpen?: boolean;
  onBack: () => void;
}

export const TenantDetailView: React.FC<TenantDetailViewProps> = ({
  tenantId,
  initialProvisioningOpen = false,
  onBack,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {tenants, setTenants, auditEvents, logAuditEvent, hasPermission} = useAdminState();

  const tenant = tenants.find((ten) => ten.id === tenantId);

  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reactivateMfaOpen, setReactivateMfaOpen] = useState(false);
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [offboardDialogOpen, setOffboardDialogOpen] = useState(false);
  const [newDomainHost, setNewDomainHost] = useState('');
  const [supportReason, setSupportReason] = useState('');
  const [supportDuration, setSupportDuration] = useState('60');
  const [showProvisioningModal, setShowProvisioningModal] = useState(initialProvisioningOpen);

  const entityAudit = useMemo(
    () =>
      auditEvents.filter(
        (ev) =>
          ev.entityType === 'Tenant' &&
          (ev.entityId === tenant?.code || ev.entityId === tenant?.id),
      ),
    [auditEvents, tenant],
  );

  if (!tenant) {
    return (
      <Card title={t('central.tenants.notFound')}>
        <Button label={t('central.tenants.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const hasFailedProvisioning = tenant.provisioningSteps.some((s) => s.status === 'failed');

  const handleSuspend = (reason: string) => {
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id ? {...ten, status: 'Suspended', suspendReason: reason} : ten,
      ),
    );
    logAuditEvent({
      module: 'Operator',
      action: 'deactivate',
      entityType: 'Tenant',
      entityId: tenant.code,
      campus: 'OPERATOR',
      summaryEn: `Suspended tenant ${tenant.nameEn}: ${reason}`,
      summaryAm: `ቴናንት ${tenant.nameAm} ታግዷል፡ ${reason}`,
      diffs: [
        {field: 'status', oldValue: tenant.status, newValue: 'Suspended'},
        {field: 'suspendReason', oldValue: '—', newValue: reason},
      ],
    });
    setSuspendOpen(false);
    toast.add({severity: 'warn', summary: t('central.detail.suspendedToast')});
  };

  const handleReactivate = () => {
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id ? {...ten, status: 'Active', suspendReason: undefined} : ten,
      ),
    );
    logAuditEvent({
      module: 'Operator',
      action: 'update',
      entityType: 'Tenant',
      entityId: tenant.code,
      campus: 'OPERATOR',
      summaryEn: `Reactivated tenant ${tenant.nameEn}`,
      summaryAm: `ቴናንት ${tenant.nameAm} እንደገና ነቅቷል`,
      diffs: [{field: 'status', oldValue: 'Suspended', newValue: 'Active'}],
    });
    setReactivateMfaOpen(false);
    toast.add({severity: 'success', summary: t('central.detail.reactivatedToast')});
  };

  const handleRequestSupportAccess = () => {
    if (supportReason.trim().length < 5) return;
    const mins = Math.min(120, Math.max(15, Number(supportDuration) || 60));
    const entry: SupportAccessLog = {
      id: `sup-${Date.now()}`,
      requestedBy: 'Yared Mulugeta (Ops)',
      reason: supportReason.trim(),
      durationMinutes: mins,
      untilTime: '14:30',
      status: 'Pending approval',
      requestedAtIso: '2026-10-15',
    };
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id ? {...ten, supportLogs: [entry, ...ten.supportLogs]} : ten,
      ),
    );
    logAuditEvent({
      module: 'Operator',
      action: 'create',
      entityType: 'Tenant',
      entityId: tenant.code,
      campus: 'OPERATOR',
      summaryEn: `Requested ${mins}m break-glass support access (waiting for tenant Principal approval)`,
      summaryAm: `የ${mins} ደቂቃ ድንገተኛ የድጋፍ መግቢያ ተጠይቋል (የርዕሰ መምህር ማጽደቅ ይጠብቃል)`,
      diffs: [
        {field: 'durationMinutes', oldValue: '—', newValue: String(mins)},
        {field: 'reason', oldValue: '—', newValue: supportReason.trim()},
      ],
    });
    setSupportReason('');
    setSupportDialogOpen(false);
    toast.add({severity: 'info', summary: t('central.detail.supportRequestedToast')});
  };

  const handleRetryProvisioning = () => {
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id
          ? {
              ...ten,
              status: 'Active',
              usersCount: Math.max(1, ten.usersCount),
              provisioningSteps: ten.provisioningSteps.map((s) => ({
                ...s,
                status: 'done',
                error: undefined,
                durationSec: s.durationSec ?? 3,
              })),
            }
          : ten,
      ),
    );
    logAuditEvent({
      module: 'Operator',
      action: 'update',
      entityType: 'Tenant',
      entityId: tenant.code,
      campus: 'OPERATOR',
      summaryEn: `Retried failed provisioning step and activated ${tenant.nameEn}`,
      summaryAm: `ያልተሳካው የዝግጅት ደረጃ ተደግሞ ${tenant.nameAm} ነቅቷል`,
      diffs: [{field: 'status', oldValue: 'Provisioning', newValue: 'Active'}],
    });
    toast.add({severity: 'success', summary: t('central.wizard.provisionCompleteToast', {name: tenant.nameEn})});
  };

  const handleStartOffboarding = () => {
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id
          ? {...ten, status: 'Offboarding', offboardingStage: 'Export'}
          : ten,
      ),
    );
    logAuditEvent({
      module: 'Operator',
      action: 'update',
      entityType: 'Tenant',
      entityId: tenant.code,
      campus: 'OPERATOR',
      summaryEn: `Started offboarding workflow for ${tenant.nameEn} (waiting for dual approval 👥)`,
      summaryAm: `ለ${tenant.nameAm} የመውጫ ሂደት ተጀምሯል`,
      diffs: [{field: 'status', oldValue: tenant.status, newValue: 'Offboarding'}],
    });
    setOffboardDialogOpen(false);
    toast.add({severity: 'warn', summary: t('central.detail.offboardingStartedToast')});
  };

  const handleAddDomain = () => {
    if (!newDomainHost.trim()) return;
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === tenant.id
          ? {
              ...ten,
              domains: [
                ...ten.domains,
                {
                  id: `dom-${Date.now()}`,
                  hostname: newDomainHost.trim().toLowerCase(),
                  type: 'Custom',
                  status: 'Pending',
                },
              ],
            }
          : ten,
      ),
    );
    setNewDomainHost('');
    toast.add({severity: 'success', summary: t('central.detail.domainAddedToast')});
  };

  const activeOrLatestSupport = tenant.supportLogs[0];

  return (
    <div className="space-y-4">
      <AdminDetailShell
        title={locale === 'am' ? tenant.nameAm : tenant.nameEn}
        subtitle={locale === 'am' ? tenant.nameEn : tenant.nameAm}
        code={tenant.code}
        status={tenant.status}
        backLabel={t('central.tenants.backToList')}
        onBack={onBack}
        hasAccess={hasPermission('central.tenants.read')}
        auditEvents={entityAudit}
        facts={[
          {label: t('central.tenants.cols.plan'), value: tenant.plan},
          {label: t('central.tenants.cols.domain'), value: <span className="font-mono">{tenant.primaryDomain}</span>},
          {label: t('central.tenants.cols.schemaVersion'), value: <span className="font-mono">{tenant.schemaVersion}</span>},
          {label: t('central.tenants.cols.created'), value: <EthDateDisplay date={tenant.createdDateIso} inlineSecondary />},
        ]}
        topBanner={
          <div className="space-y-2">
            {hasFailedProvisioning && (
              <Message
                severity="danger"
                icon={<AlertCircle className="h-4 w-4 shrink-0" />}
                action={
                  <Button
                    label={t('central.wizard.retryFromStep')}
                    size="sm"
                    severity="danger"
                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={handleRetryProvisioning}
                  />
                }
              >
                {t('central.tenants.failedBanner', {
                  name: locale === 'am' ? tenant.nameAm : tenant.nameEn,
                  code: tenant.code,
                })}
              </Message>
            )}
            {tenant.status === 'Suspended' && (
              <Message severity="danger">
                <div>
                  <p className="font-semibold">{t('central.detail.suspendedPreviewTitle')}</p>
                  <p className="text-xs mt-0.5">{tenant.suspendReason}</p>
                </div>
              </Message>
            )}
            {tenant.status === 'Offboarding' && (
              <Message severity="warn">
                {t('central.detail.offboardingBanner', {stage: tenant.offboardingStage ?? 'Export'})}
              </Message>
            )}
          </div>
        }
        actions={
          hasPermission('central.tenants.manage') ? (
            <>
              <Button
                label={t('central.detail.requestSupportBtn')}
                variant="outlined"
                icon={<ShieldAlert className="h-4 w-4" />}
                onClick={() => setSupportDialogOpen(true)}
              />
              {tenant.status === 'Suspended' ? (
                <Button
                  label={`${t('central.detail.reactivateBtn')} 🔐`}
                  severity="success"
                  icon={<Play className="h-4 w-4" />}
                  onClick={() => setReactivateMfaOpen(true)}
                />
              ) : (
                tenant.status === 'Active' && (
                  <Button
                    label={`${t('central.detail.suspendBtn')} 🔐`}
                    severity="danger"
                    variant="outlined"
                    icon={<Lock className="h-4 w-4" />}
                    onClick={() => setSuspendOpen(true)}
                  />
                )
              )}
              {tenant.status !== 'Offboarding' && tenant.status !== 'Archived' && (
                <Button
                  label={`${t('central.detail.offboardBtn')} 👥`}
                  severity="secondary"
                  variant="outlined"
                  icon={<Archive className="h-4 w-4" />}
                  onClick={() => setOffboardDialogOpen(true)}
                />
              )}
            </>
          ) : undefined
        }
        tabs={[
          {
            value: 'overview',
            label: t('central.detail.tabs.overview'),
            content: (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                    <h3 className="font-semibold text-[var(--text-primary)]">{t('central.detail.adminContact')}</h3>
                    <p className="text-[var(--text-secondary)]">{tenant.adminName}</p>
                    <p className="text-xs font-mono text-[var(--text-muted)]">{tenant.adminEmail} · {tenant.adminPhone}</p>
                  </div>
                  <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                    <h3 className="font-semibold text-[var(--text-primary)]">{t('central.detail.infraIsolation')}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{t('central.detail.zeroBusinessDataNote')}</p>
                    <Button
                      label={t('central.tenants.inspectProvisioning')}
                      size="sm"
                      variant="outlined"
                      icon={<Wrench className="h-3.5 w-3.5" />}
                      onClick={() => setShowProvisioningModal(true)}
                    />
                  </div>
                </div>

                {activeOrLatestSupport && (
                  <div className="p-4 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]/40 space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--status-warning-text)]">
                      {t('central.detail.schoolBannerPreviewLabel')}
                    </p>
                    <p className="text-sm text-[var(--text-primary)]">
                      “{t('central.detail.schoolBannerText', {
                        until: activeOrLatestSupport.untilTime,
                        reason: activeOrLatestSupport.reason,
                      })}”
                    </p>
                  </div>
                )}
              </div>
            ),
          },
          {
            value: 'domains',
            label: t('central.detail.tabs.domains'),
            icon: <Globe className="h-4 w-4" />,
            content: (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2 max-w-lg">
                  <div className="flex-1">
                    <InputText
                      id="add-custom-domain"
                      size="sm"
                      value={newDomainHost}
                      onChange={setNewDomainHost}
                      placeholder="erp.schoolname.edu.et"
                    />
                  </div>
                  <Button label={t('central.detail.addDomain')} size="sm" onClick={handleAddDomain} />
                </div>

                <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  {tenant.domains.map((dom) => (
                    <div key={dom.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-medium text-[var(--text-primary)]">{dom.hostname}</p>
                        <p className="text-xs text-[var(--text-muted)]">{dom.type}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusTag status={dom.status} />
                        {dom.status === 'Pending' && (
                          <Button
                            label={t('central.detail.verifyDns')}
                            size="sm"
                            variant="outlined"
                            onClick={() => {
                              setTenants((prev) =>
                                prev.map((ten) =>
                                  ten.id === tenant.id
                                    ? {
                                        ...ten,
                                        domains: ten.domains.map((d) =>
                                          d.id === dom.id ? {...d, status: 'Active', verifiedAt: '2026-10-15'} : d,
                                        ),
                                      }
                                    : ten,
                                ),
                              );
                              toast.add({severity: 'success', summary: t('central.detail.dnsVerifiedToast')});
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ),
          },
          {
            value: 'subscription',
            label: t('central.detail.tabs.subscription'),
            content: (
              <div className="space-y-4">
                <p className="text-sm text-[var(--text-secondary)]">
                  {t('central.tenants.cols.plan')}: <strong className="text-[var(--text-primary)]">{tenant.plan}</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  {tenant.modules.map((mod) => (
                    <Tag key={mod} value={mod} severity="info" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
                  ))}
                </div>
              </div>
            ),
          },
          {
            value: 'database',
            label: t('central.detail.tabs.database'),
            icon: <Database className="h-4 w-4" />,
            content: (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.wizard.fields.dbLocation')}</span>
                  <span className="font-semibold text-[var(--text-primary)]">{tenant.dbLocation}</span>
                </div>
                <div className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.tenants.cols.schemaVersion')}</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{tenant.schemaVersion}</span>
                </div>
                <div className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.detail.migrationState')}</span>
                  <StatusTag status={hasFailedProvisioning ? 'Failed' : 'Healthy'} />
                </div>
              </div>
            ),
          },
          {
            value: 'usage',
            label: t('central.detail.tabs.usage'),
            icon: <HardDrive className="h-4 w-4" />,
            content: (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)]">{t('central.tenants.cols.users')}</span>
                  <p className="text-2xl font-bold tabular-nums-money mt-1">{tenant.usersCount}</p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)]">{t('central.detail.studentsCount')}</span>
                  <p className="text-2xl font-bold tabular-nums-money mt-1">{tenant.studentsCount.toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)]">{t('central.detail.smsSegmentsMonth')}</span>
                  <p className="text-2xl font-bold tabular-nums-money mt-1">{tenant.smsSegmentsMonth.toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)]">
                  <span className="text-xs text-[var(--text-muted)]">{t('central.detail.storage')}</span>
                  <p className="text-2xl font-bold tabular-nums-money mt-1">
                    {tenant.storageUsedGb} / {tenant.storageQuotaGb} GB
                  </p>
                </div>
              </div>
            ),
          },
          {
            value: 'support',
            label: t('central.detail.tabs.supportLog'),
            content: (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-[var(--text-secondary)]">
                    {t('central.detail.supportLogDesc')}
                  </p>
                  <Button
                    label={t('central.detail.requestSupportBtn')}
                    size="sm"
                    onClick={() => setSupportDialogOpen(true)}
                  />
                </div>
                {tenant.supportLogs.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                    {t('central.detail.noSupportLogs')}
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                    {tenant.supportLogs.map((log) => (
                      <div key={log.id} className="p-3.5 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[var(--text-primary)]">{log.requestedBy}</span>
                          <StatusTag status={log.status === 'Expired' ? 'Retired' : log.status} />
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">{log.reason}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {log.durationMinutes} min · {t('central.detail.until')} {log.untilTime}
                          {log.approvedBy ? ` · ${t('central.detail.approvedBy')}: ${log.approvedBy}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      <ConfirmDeactivateDialog
        visible={suspendOpen}
        onHide={() => setSuspendOpen(false)}
        title={t('central.detail.suspendDialogTitle')}
        warningText={t('central.detail.suspendWarning')}
        confirmLabel={`${t('central.detail.suspendBtn')} 🔐`}
        onConfirm={handleSuspend}
      />

      <StepUpMfaDialog
        visible={reactivateMfaOpen}
        onHide={() => setReactivateMfaOpen(false)}
        actionLabel={t('central.detail.reactivateBtn')}
        onVerified={handleReactivate}
      />

      {/* Support Access Request Dialog */}
      <Dialog
        visible={supportDialogOpen}
        onHide={() => setSupportDialogOpen(false)}
        header={t('central.detail.requestSupportTitle')}
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setSupportDialogOpen(false)} />
            <Button label={t('central.detail.submitSupportRequest')} onClick={handleRequestSupportAccess} />
          </>
        }
      >
        <div className="space-y-4">
          <Message severity="warn">{t('central.detail.supportApprovalNote')}</Message>
          <Select<string>
            id="support-duration"
            label={t('central.detail.supportDurationLabel')}
            value={supportDuration}
            onChange={setSupportDuration}
            options={[
              {label: '30 minutes', value: '30'},
              {label: '60 minutes', value: '60'},
              {label: '120 minutes (max 2h)', value: '120'},
            ]}
          />
          <InputText
            id="support-reason"
            label={t('central.detail.supportReasonLabel')}
            value={supportReason}
            onChange={setSupportReason}
            placeholder="e.g. Diagnose SMS callback failure"
            required
          />
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)]">
            <strong>{t('central.detail.schoolBannerPreviewLabel')}:</strong>{' '}
            {t('central.detail.schoolBannerText', {
              until: '14:30',
              reason: supportReason || '…',
            })}
          </div>
        </div>
      </Dialog>

      {/* Offboarding Dialog */}
      <Dialog
        visible={offboardDialogOpen}
        onHide={() => setOffboardDialogOpen(false)}
        header={`${t('central.detail.offboardBtn')} 👥`}
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setOffboardDialogOpen(false)} />
            <Button label={t('central.detail.confirmOffboard')} severity="danger" onClick={handleStartOffboarding} />
          </>
        }
      >
        <div className="space-y-3">
          <Message severity="warn">{t('central.detail.offboardDesc')}</Message>
          <ol className="list-decimal pl-5 text-sm space-y-1 text-[var(--text-secondary)]">
            <li>{t('central.detail.offboardStep1')}</li>
            <li>{t('central.detail.offboardStep2')}</li>
            <li>{t('central.detail.offboardStep3')}</li>
          </ol>
        </div>
      </Dialog>

      {/* Provisioning Steps Modal */}
      <Dialog
        visible={showProvisioningModal}
        onHide={() => setShowProvisioningModal(false)}
        header={t('central.wizard.provisioningTitle', {name: tenant.nameEn, code: tenant.code})}
        footer={
          <div className="flex items-center gap-2">
            {hasFailedProvisioning && (
              <Button
                label={t('central.wizard.retryFromStep')}
                severity="danger"
                icon={<RefreshCw className="h-4 w-4" />}
                onClick={handleRetryProvisioning}
              />
            )}
            <Button label={t('common.close')} variant="outlined" severity="secondary" onClick={() => setShowProvisioningModal(false)} />
          </div>
        }
      >
        <div className="space-y-2.5">
          {tenant.provisioningSteps.map((ps, idx) => (
            <div
              key={ps.id}
              className={`p-3 rounded-[var(--radius-md)] border ${
                ps.status === 'failed'
                  ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/40'
                  : 'border-[var(--surface-border)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {idx + 1}. {t(`central.provisioningSteps.${ps.key}`)}
                </span>
                <StatusTag status={ps.status === 'done' ? 'Approved' : ps.status === 'failed' ? 'Failed' : 'Pending'} />
              </div>
              {ps.error && (
                <p className="text-xs text-[var(--status-danger-text)] mt-1.5">{ps.error}</p>
              )}
            </div>
          ))}
        </div>
      </Dialog>
    </div>
  );
};
