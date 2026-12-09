import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Puzzle,
  Users,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  DatePicker,
  EthDateDisplay,
  Message,
  NoPermissionState,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminFormDrawer,
  PendingApprovalBanner,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {
  CampusCode,
  ModuleId,
  ModuleRecord,
  PendingApproval,
} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

interface ModulesViewProps {
  onReviewApproval: (approval: PendingApproval) => void;
}

export const ModulesView: React.FC<ModulesViewProps> = ({onReviewApproval}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    modules,
    setModules,
    campuses,
    approvals,
    setApprovals,
    activeRole,
    allowedCampuses,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [showInactiveCampuses, setShowInactiveCampuses] = useState(true);
  const [selectedModuleId, setSelectedModuleId] = useState<ModuleId>('portal');

  // Cell action drawer state
  const [drawerTarget, setDrawerTarget] = useState<{
    moduleId: ModuleId;
    campus: CampusCode;
    mode: 'activate' | 'deactivate';
  } | null>(null);
  const [effectiveDate, setEffectiveDate] = useState<EthDate>({year: 2019, month: 2, day: 6});
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const hasAccess = hasPermission('cep.modules.read');
  const canActivate = hasPermission('cep.modules.activate') && !isReadOnly && !isOffline;

  const visibleCampuses = useMemo(() => {
    return campuses.filter((c) => {
      const permitted = allowedCampuses.includes(c.code) || (c.status === 'Inactive' && allowedCampuses.length > 1);
      if (!permitted) return false;
      if (!showInactiveCampuses && c.status === 'Inactive') return false;
      return true;
    });
  }, [campuses, allowedCampuses, showInactiveCampuses]);

  const selectedModule = modules.find((m) => m.id === selectedModuleId) ?? modules[0];

  const dependantsForSelected = useMemo(
    () => modules.filter((m) => m.dependencies.includes(selectedModule.id)),
    [modules, selectedModule.id],
  );

  const pendingModuleApprovals = useMemo(
    () => approvals.filter((a) => a.status === 'Pending approval' && a.type === 'ModuleEnablement'),
    [approvals],
  );

  const drawerModule = drawerTarget
    ? modules.find((m) => m.id === drawerTarget.moduleId) ?? null
    : null;

  const dependencyChecks = useMemo(() => {
    if (!drawerModule || !drawerTarget) return [];
    return drawerModule.dependencies.map((depId) => {
      const depMod = modules.find((m) => m.id === depId)!;
      const cell = depMod.campusStates[drawerTarget.campus];
      return {
        module: depMod,
        satisfied: cell.status === 'Active',
        status: cell.status,
      };
    });
  }, [drawerModule, drawerTarget, modules]);

  const activeDependantsBlocking = useMemo(() => {
    if (!drawerModule || !drawerTarget || drawerTarget.mode !== 'deactivate') return [];
    return modules.filter(
      (m) =>
        m.dependencies.includes(drawerModule.id) &&
        (m.campusStates[drawerTarget.campus].status === 'Active' ||
          m.campusStates[drawerTarget.campus].status === 'Scheduled' ||
          m.campusStates[drawerTarget.campus].status === 'Pending approval'),
    );
  }, [drawerModule, drawerTarget, modules]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const openCellAction = (mod: ModuleRecord, campus: CampusCode) => {
    const cell = mod.campusStates[campus];
    setSelectedModuleId(mod.id);
    if (!canActivate || mod.lockedAlwaysActive) return;

    if (cell.status === 'Not in plan') {
      toast.add({
        severity: 'info',
        summary: t('cep.modules.notInPlanTooltip'),
      });
      return;
    }

    if (cell.status === 'Pending approval') {
      const matchApr = pendingModuleApprovals.find(
        (a) => a.moduleMeta?.moduleId === mod.id && a.moduleMeta?.campus === campus,
      );
      if (matchApr) onReviewApproval(matchApr);
      return;
    }

    setReason('');
    setReasonErr('');
    setEffectiveDate({year: 2019, month: 2, day: 6});
    setDrawerTarget({
      moduleId: mod.id,
      campus,
      mode: cell.status === 'Inactive' ? 'activate' : 'deactivate',
    });
  };

  const handleSubmitCellRequest = () => {
    if (!drawerTarget || !drawerModule) return;

    if (drawerTarget.mode === 'activate' && dependencyChecks.some((d) => !d.satisfied)) {
      return;
    }
    if (drawerTarget.mode === 'deactivate' && activeDependantsBlocking.length > 0) {
      return;
    }
    if (reason.trim().length < 5) {
      setReasonErr(t('cep.shared.deactivate.reasonRequired'));
      return;
    }

    const isAct = drawerTarget.mode === 'activate';
    const isFuture =
      effectiveDate.year > 2019 ||
      effectiveDate.month > 2 ||
      (effectiveDate.month === 2 && effectiveDate.day > 5);
    const targetStatus: 'Active' | 'Scheduled' | 'Inactive' = isAct
      ? isFuture
        ? 'Scheduled'
        : 'Active'
      : 'Inactive';

    const campusObj = campuses.find((c) => c.code === drawerTarget.campus);
    const campusNameEn = campusObj?.nameEn ?? drawerTarget.campus;
    const campusNameAm = campusObj?.nameAm ?? drawerTarget.campus;

    const req: PendingApproval = {
      id: `apr-mod-${Date.now()}`,
      type: 'ModuleEnablement',
      titleEn: `${isAct ? 'Activate' : 'Deactivate'} ${drawerModule.nameEn} at ${campusNameEn}`,
      titleAm: `በ${campusNameAm} ${drawerModule.nameAm} ${isAct ? 'አንቃ' : 'አቦዝን'}`,
      requesterName: `${activeRole} (Current Session)`,
      requesterRole: activeRole,
      requiredApproverRole: 'Principal',
      campus: drawerTarget.campus,
      createdAtLabel: 'Tikimt 5, 2019 · Just now',
      status: 'Pending approval',
      targetEntityId: drawerModule.id,
      moduleMeta: {
        moduleId: drawerModule.id,
        campus: drawerTarget.campus,
        targetStatus,
        effectiveFrom: effectiveDate,
      },
      diffs: [
        {
          field: `${drawerModule.nameEn} (${drawerTarget.campus})`,
          oldValue: drawerModule.campusStates[drawerTarget.campus].status,
          newValue: `${targetStatus} (from ${effectiveDate.month}/${effectiveDate.day}/${effectiveDate.year})`,
        },
        {field: 'reason', oldValue: '—', newValue: reason.trim()},
      ],
    };

    setApprovals((prev) => [req, ...prev]);
    setModules((prev) =>
      prev.map((m) =>
        m.id === drawerModule.id
          ? {
              ...m,
              campusStates: {
                ...m.campusStates,
                [drawerTarget.campus]: {
                  ...m.campusStates[drawerTarget.campus],
                  status: 'Pending approval',
                  dateEth: effectiveDate,
                },
              },
            }
          : m,
      ),
    );
    logAuditEvent({
      module: 'Modules',
      action: 'create',
      entityType: 'ModuleEnablement',
      entityId: `${drawerModule.id}:${drawerTarget.campus}`,
      campus: drawerTarget.campus,
      summaryEn: `Submitted ${drawerTarget.mode} request for ${drawerModule.nameEn} at ${drawerTarget.campus}`,
      summaryAm: `በ${drawerTarget.campus} የ${drawerModule.nameAm} ጥያቄ ቀርቧል`,
      diffs: req.diffs,
    });

    setDrawerTarget(null);
    toast.add({severity: 'info', summary: t('cep.modules.requestSubmittedToast')});
  };

  const renderCellButton = (mod: ModuleRecord, campusCode: CampusCode) => {
    const cell = mod.campusStates[campusCode];
    const notInPlan = cell.status === 'Not in plan';
    const disabled = !canActivate || Boolean(mod.lockedAlwaysActive);

    return (
      <button
        key={campusCode}
        type="button"
        title={notInPlan ? t('cep.modules.notInPlanTooltip') : undefined}
        onClick={() => openCellAction(mod, campusCode)}
        className={`w-full min-h-[48px] px-2.5 py-2 rounded-[var(--radius-md)] border text-left transition-colors flex flex-col gap-1 ${
          notInPlan
            ? 'bg-[var(--surface-subtle)] border-dashed border-[var(--surface-border)] text-[var(--text-muted)] cursor-help'
            : disabled
            ? 'bg-[var(--surface-card)] border-[var(--surface-border)] cursor-default'
            : 'bg-[var(--surface-card)] border-[var(--surface-border-strong)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]/30 cursor-pointer'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          {cell.status === 'Not in plan' ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('cep.modules.notInPlan')}</span>
            </span>
          ) : cell.status === 'Scheduled' ? (
            <Tag value={t('cep.modules.scheduledTag')} severity="info" />
          ) : (
            <StatusTag status={cell.status} />
          )}
          {cell.status === 'Pending approval' && (
            <Users className="h-3.5 w-3.5 text-[var(--status-warning-text)] shrink-0" />
          )}
          {mod.lockedAlwaysActive && (
            <Lock className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
          )}
        </div>
        {cell.dateEth && (
          <span className="text-[11px] text-[var(--text-muted)]">
            {cell.status === 'Scheduled' ? t('cep.modules.fromPrefix') : t('cep.modules.sincePrefix')}{' '}
            <EthDateDisplay date={cell.dateEth} />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {t('cep.modules.title')}
            </h1>
            <Tag value={String(modules.length)} severity="secondary" rounded />
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.modules.subtitle')}</p>
        </div>

        <label className="min-h-[44px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs font-medium cursor-pointer self-start">
          <input
            type="checkbox"
            checked={showInactiveCampuses}
            onChange={(e) => setShowInactiveCampuses(e.target.checked)}
            className="accent-[var(--brand-primary)] h-4 w-4"
          />
          <span>{t('cep.modules.showInactiveCampuses')}</span>
        </label>
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {/* Pending Module Approval Banners */}
      {pendingModuleApprovals.map((apr) => (
        <PendingApprovalBanner key={apr.id} approval={apr} onReview={onReviewApproval} />
      ))}

      {/* Matrix + Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 min-w-0">
          <Card title={t('cep.modules.matrixTitle')}>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--surface-border)] bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)]">
                    <th className="px-3.5 py-3">{t('cep.modules.moduleCol')}</th>
                    {visibleCampuses.map((c) => (
                      <th key={c.id} className="px-3 py-3 min-w-[165px]">
                        <div className="flex items-center gap-1.5">
                          <span>{locale === 'am' ? c.nameAm : c.nameEn}</span>
                          {c.status === 'Inactive' && (
                            <Tag value={t('cep.status.inactive')} severity="secondary" />
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {modules.map((mod) => {
                    const isSelected = selectedModule.id === mod.id;
                    return (
                      <tr
                        key={mod.id}
                        className={isSelected ? 'bg-[var(--brand-primary-soft)]/25' : undefined}
                      >
                        <td className="px-3.5 py-3 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedModuleId(mod.id)}
                            className="text-left group cursor-pointer"
                          >
                            <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand-primary-text)] flex items-center gap-1.5">
                              <Puzzle className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                              <span>{locale === 'am' ? mod.nameAm : mod.nameEn}</span>
                            </p>
                            {mod.dependencies.length > 0 && (
                              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                {t('cep.modules.requiresLabel')}:{' '}
                                {mod.dependencies
                                  .map((id) => {
                                    const dep = modules.find((x) => x.id === id);
                                    return dep ? (locale === 'am' ? dep.nameAm : dep.nameEn) : id;
                                  })
                                  .join(', ')}
                              </p>
                            )}
                          </button>
                        </td>
                        {visibleCampuses.map((c) => (
                          <td key={c.id} className="px-3 py-2.5 align-top">
                            {renderCellButton(mod, c.code)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile 360px Cards */}
            <div className="md:hidden space-y-3">
              {modules.map((mod) => (
                <div
                  key={mod.id}
                  className={`p-3 rounded-[var(--radius-md)] border space-y-2.5 ${
                    selectedModule.id === mod.id
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/20'
                      : 'border-[var(--surface-border)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedModuleId(mod.id)}
                    className="w-full text-left font-semibold text-sm text-[var(--text-primary)] flex items-center justify-between"
                  >
                    <span>{locale === 'am' ? mod.nameAm : mod.nameEn}</span>
                    <span className="text-xs text-[var(--brand-primary-text)]">{t('cep.modules.detailsLink')}</span>
                  </button>
                  <div className="space-y-2">
                    {visibleCampuses.map((c) => (
                      <div key={c.id} className="space-y-1">
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {locale === 'am' ? c.nameAm : c.nameEn}
                        </span>
                        {renderCellButton(mod, c.code)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Side Module Info Panel */}
        <div className="xl:col-span-4 min-w-0">
          <Card title={locale === 'am' ? selectedModule.nameAm : selectedModule.nameEn}>
            <div className="space-y-4 text-sm">
              <p className="text-[var(--text-secondary)] leading-relaxed">
                {locale === 'am' ? selectedModule.descAm : selectedModule.descEn}
              </p>

              <div className="space-y-1.5 pt-2 border-t border-[var(--surface-border)]">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  {t('cep.modules.dependenciesHeading')}
                </p>
                {selectedModule.dependencies.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">{t('cep.modules.noDependencies')}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedModule.dependencies.map((id) => {
                      const dep = modules.find((m) => m.id === id);
                      return (
                        <Tag
                          key={id}
                          value={dep ? (locale === 'am' ? dep.nameAm : dep.nameEn) : id}
                          severity="info"
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--surface-border)]">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  {t('cep.modules.dependantsHeading')}
                </p>
                {dependantsForSelected.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">{t('cep.modules.noDependants')}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {dependantsForSelected.map((dep) => (
                      <Tag
                        key={dep.id}
                        value={locale === 'am' ? dep.nameAm : dep.nameEn}
                        severity="secondary"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1 pt-2 border-t border-[var(--surface-border)]">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  {t('cep.modules.planEntitlementHeading')}
                </p>
                <p className="text-xs text-[var(--text-primary)] font-medium">
                  {locale === 'am' ? selectedModule.planNameAm : selectedModule.planNameEn}
                </p>
              </div>

              <div className="space-y-1 pt-2 border-t border-[var(--surface-border)]">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  {t('cep.modules.deactivationImpactHeading')}
                </p>
                <Message severity="info">
                  {locale === 'am'
                    ? selectedModule.deactivationImpactAm
                    : selectedModule.deactivationImpactEn}
                </Message>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Activate / Deactivate Module Drawer */}
      <AdminFormDrawer
        visible={Boolean(drawerTarget && drawerModule)}
        onHide={() => setDrawerTarget(null)}
        title={
          drawerTarget && drawerModule
            ? `${drawerTarget.mode === 'activate' ? t('cep.modules.activateTitle') : t('cep.modules.deactivateTitle')} · ${locale === 'am' ? drawerModule.nameAm : drawerModule.nameEn}`
            : ''
        }
        isDirty={reason.length > 0}
        effectiveDate={effectiveDate}
        onEffectiveDateChange={setEffectiveDate}
        submitLabel={
          drawerTarget?.mode === 'activate'
            ? `${t('cep.modules.submitActivateBtn')} 👥`
            : `${t('cep.modules.submitDeactivateBtn')} 👥`
        }
        submitDisabled={
          (drawerTarget?.mode === 'activate' && dependencyChecks.some((d) => !d.satisfied)) ||
          (drawerTarget?.mode === 'deactivate' && activeDependantsBlocking.length > 0)
        }
        onSubmit={handleSubmitCellRequest}
      >
        {drawerTarget && drawerModule && (
          <div className="space-y-4">
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] text-xs flex items-center justify-between">
              <span className="text-[var(--text-muted)]">{t('campuses.label')}</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {campuses.find((c) => c.code === drawerTarget.campus)?.nameEn ?? drawerTarget.campus}
              </span>
            </div>

            {drawerTarget.mode === 'activate' && dependencyChecks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t('cep.modules.dependencyChecklist')}
                </p>
                <div className="space-y-2">
                  {dependencyChecks.map(({module: depMod, satisfied}) => (
                    <div
                      key={depMod.id}
                      className={`p-3 rounded-[var(--radius-md)] border flex items-center justify-between gap-2 text-xs ${
                        satisfied
                          ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-text)]'
                          : 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        {satisfied ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0" />
                        )}
                        <span>
                          {satisfied
                            ? t('cep.modules.depActiveCheck', {
                                module: locale === 'am' ? depMod.nameAm : depMod.nameEn,
                                campus: drawerTarget.campus,
                              })
                            : t('cep.modules.depInactiveCheck', {
                                module: locale === 'am' ? depMod.nameAm : depMod.nameEn,
                                campus: drawerTarget.campus,
                              })}
                        </span>
                      </span>
                      {!satisfied && (
                        <Button
                          label={t('cep.modules.activateFirstLink', {
                            module: locale === 'am' ? depMod.nameAm : depMod.nameEn,
                          })}
                          size="sm"
                          variant="outlined"
                          onClick={() =>
                            setDrawerTarget({
                              moduleId: depMod.id,
                              campus: drawerTarget.campus,
                              mode: 'activate',
                            })
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {drawerTarget.mode === 'deactivate' && activeDependantsBlocking.length > 0 && (
              <Message severity="danger" icon={<AlertTriangle className="h-4 w-4 shrink-0" />}>
                {t('cep.modules.blockedByDependants', {
                  dependants: activeDependantsBlocking
                    .map((d) => (locale === 'am' ? d.nameAm : d.nameEn))
                    .join(', '),
                  campus: drawerTarget.campus,
                })}
              </Message>
            )}

            {drawerTarget.mode === 'deactivate' && activeDependantsBlocking.length === 0 && (
              <Message severity="warn">
                {locale === 'am'
                  ? drawerModule.deactivationImpactAm
                  : drawerModule.deactivationImpactEn}
              </Message>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="module-reason-input" className="text-sm font-medium text-[var(--text-primary)]">
                {t('cep.shared.deactivate.reasonLabel')}
                <span className="text-[var(--status-danger-text)] ml-1">*</span>
              </label>
              <textarea
                id="module-reason-input"
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonErr) setReasonErr('');
                }}
                placeholder={t('cep.modules.reasonPlaceholder')}
                className={`w-full rounded-[var(--radius-md)] border p-3 text-sm bg-[var(--surface-card)] text-[var(--text-primary)] ${
                  reasonErr ? 'border-[var(--status-danger-text)]' : 'border-[var(--surface-border-strong)]'
                }`}
              />
              {reasonErr && (
                <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
                  {reasonErr}
                </p>
              )}
            </div>
          </div>
        )}
      </AdminFormDrawer>
    </div>
  );
};
