import React, {useMemo, useState} from 'react';
import {AlertCircle, ArrowLeft, CheckCircle2, Clock, Loader2, RefreshCw} from 'lucide-react';
import {
  Button,
  Card,
  InputText,
  Message,
  Select,
  Stepper,
  Tag,
  useToast,
} from '../../components/prime';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {ProvisioningStep, TenantRecord} from '../../types/admin';

interface NewTenantWizardViewProps {
  onBack: () => void;
  onCreated: (tenantId: string) => void;
}

const RESERVED_CODES = ['admin', 'api', 'www', 'auth', 'static', 'central'];

const ALL_MODULES = [
  {id: 'Platform Core', locked: true},
  {id: 'Academics', locked: false},
  {id: 'Finance & Fees', locked: false},
  {id: 'HR & Payroll', locked: false},
  {id: 'LMS', locked: false},
  {id: 'Inventory', locked: false},
  {id: 'Transport & Clinic', locked: false},
];

export const NewTenantWizardView: React.FC<NewTenantWizardViewProps> = ({
  onBack,
  onCreated,
}) => {
  const {t} = useI18n();
  const toast = useToast();
  const {tenants, setTenants, logAuditEvent} = useAdminState();

  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameAm, setNameAm] = useState('');
  const [plan, setPlan] = useState<TenantRecord['plan']>('Standard');
  const [modules, setModules] = useState<string[]>(['Platform Core', 'Academics', 'Finance & Fees']);
  const [customDomain, setCustomDomain] = useState('');
  const [dbLocation, setDbLocation] = useState<TenantRecord['dbLocation']>('Shared server');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('+251 9');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [provisioningTenantId, setProvisioningTenantId] = useState<string | null>(null);

  const normalizedCode = code.trim().toLowerCase();
  const codeFormatValid = /^[a-z0-9-]{3,30}$/.test(normalizedCode);
  const codeTaken =
    RESERVED_CODES.includes(normalizedCode) ||
    tenants.some((ten) => ten.code.toLowerCase() === normalizedCode);

  const provisioningTenant = useMemo(
    () => tenants.find((ten) => ten.id === provisioningTenantId) ?? null,
    [tenants, provisioningTenantId],
  );

  const validateStep = (targetStep: number): boolean => {
    const nextErr: Record<string, string> = {};
    if (step === 1 && targetStep > 1) {
      if (!codeFormatValid) nextErr.code = t('central.wizard.errors.codeFormat');
      else if (codeTaken) nextErr.code = t('central.wizard.errors.codeTaken');
      if (!nameEn.trim()) nextErr.nameEn = t('common.required');
      if (!nameAm.trim()) nextErr.nameAm = t('common.required');
    }
    if (step === 5 && targetStep > 5) {
      if (!adminName.trim()) nextErr.adminName = t('common.required');
      if (!adminEmail.includes('@')) nextErr.adminEmail = t('central.wizard.errors.validEmail');
      if (adminPhone.trim().length < 9) nextErr.adminPhone = t('common.required');
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const handleCreateTenant = () => {
    if (!validateStep(6)) return;
    const newId = `ten-${normalizedCode}-${Date.now()}`;
    const initialSteps: ProvisioningStep[] = [
      {id: 'ps-1', key: 'create_db', status: 'done', durationSec: 3},
      {id: 'ps-2', key: 'run_migrations', status: 'done', durationSec: 8},
      {id: 'ps-3', key: 'seed_reference', status: 'running'},
      {id: 'ps-4', key: 'create_roles', status: 'pending'},
      {id: 'ps-5', key: 'invite_admin', status: 'pending'},
      {id: 'ps-6', key: 'activate', status: 'pending'},
    ];

    const created: TenantRecord = {
      id: newId,
      code: normalizedCode,
      nameEn: nameEn.trim(),
      nameAm: nameAm.trim(),
      status: 'Provisioning',
      plan,
      campusesCount: 1,
      usersCount: 1,
      studentsCount: 0,
      smsSegmentsMonth: 0,
      storageUsedGb: 0.1,
      storageQuotaGb: plan === 'Enterprise Network' ? 100 : plan === 'Standard' ? 50 : 25,
      schemaVersion: 'v2026.10.1',
      primaryDomain: `${normalizedCode}.ethioschool.et`,
      dbLocation,
      createdDateIso: '2026-10-15',
      adminName: adminName.trim(),
      adminEmail: adminEmail.trim(),
      adminPhone: adminPhone.trim(),
      modules,
      domains: [
        {
          id: `dom-${Date.now()}`,
          hostname: `${normalizedCode}.ethioschool.et`,
          type: 'Primary',
          status: 'Active',
          verifiedAt: '2026-10-15',
        },
        ...(customDomain.trim()
          ? [
              {
                id: `dom-c-${Date.now()}`,
                hostname: customDomain.trim().toLowerCase(),
                type: 'Custom' as const,
                status: 'Pending' as const,
              },
            ]
          : []),
      ],
      provisioningSteps: initialSteps,
      supportLogs: [],
    };

    setTenants((prev) => [created, ...prev]);
    setProvisioningTenantId(newId);
    logAuditEvent({
      module: 'Operator',
      action: 'create',
      entityType: 'Tenant',
      entityId: normalizedCode,
      campus: 'OPERATOR',
      summaryEn: `Created tenant ${nameEn.trim()} (${normalizedCode}) and started provisioning`,
      summaryAm: `ቴናንት ${nameAm.trim()} (${normalizedCode}) ተፈጥሮ ዝግጅት ተጀምሯል`,
      diffs: [
        {field: 'plan', oldValue: '—', newValue: plan},
        {field: 'dbLocation', oldValue: '—', newValue: dbLocation},
      ],
    });

    window.setTimeout(() => {
      setTenants((prev) =>
        prev.map((ten) =>
          ten.id === newId
            ? {
                ...ten,
                status: 'Active',
                provisioningSteps: ten.provisioningSteps.map((s) => ({
                  ...s,
                  status: 'done',
                  durationSec: s.durationSec ?? 2,
                })),
              }
            : ten,
        ),
      );
      toast.add({
        severity: 'success',
        summary: t('central.wizard.provisionCompleteToast', {name: nameEn.trim()}),
      });
    }, 1000);
  };

  const handleRetryStep = () => {
    if (!provisioningTenant) return;
    setTenants((prev) =>
      prev.map((ten) =>
        ten.id === provisioningTenant.id
          ? {
              ...ten,
              status: 'Active',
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
    toast.add({
      severity: 'success',
      summary: t('central.wizard.provisionCompleteToast', {name: provisioningTenant.nameEn}),
    });
  };

  if (provisioningTenant) {
    const allDone = provisioningTenant.provisioningSteps.every((s) => s.status === 'done');
    return (
      <div className="max-w-3xl space-y-5">
        <Button
          label={t('central.tenants.backToList')}
          variant="text"
          severity="secondary"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={onBack}
        />

        <Card
          title={t('central.wizard.provisioningTitle', {
            name: provisioningTenant.nameEn,
            code: provisioningTenant.code,
          })}
          subtitle={t('central.wizard.provisioningSubtitle')}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-muted)]">
                {provisioningTenant.primaryDomain} · {provisioningTenant.dbLocation}
              </span>
              {allDone && (
                <Button
                  label={t('central.wizard.openTenantDetail')}
                  onClick={() => onCreated(provisioningTenant.id)}
                />
              )}
            </div>
          }
        >
          <div className="space-y-3">
            {provisioningTenant.provisioningSteps.map((ps, idx) => (
              <div
                key={ps.id}
                className={`p-3.5 rounded-[var(--radius-md)] border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  ps.status === 'failed'
                    ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/40'
                    : ps.status === 'done'
                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)]/30'
                    : 'border-[var(--surface-border)] bg-[var(--surface-card)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5">
                    {ps.status === 'done' ? (
                      <CheckCircle2 className="h-5 w-5 text-[var(--status-success-text)]" />
                    ) : ps.status === 'failed' ? (
                      <AlertCircle className="h-5 w-5 text-[var(--status-danger-text)]" />
                    ) : ps.status === 'running' ? (
                      <Loader2 className="h-5 w-5 text-[var(--brand-primary-text)] animate-spin" />
                    ) : (
                      <Clock className="h-5 w-5 text-[var(--text-muted)]" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {idx + 1}. {t(`central.provisioningSteps.${ps.key}`)}
                    </p>
                    {ps.error && (
                      <p className="text-xs text-[var(--status-danger-text)] mt-1">{ps.error}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {ps.durationSec && (
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      {ps.durationSec}s
                    </span>
                  )}
                  {ps.status === 'failed' && (
                    <Button
                      label={t('central.wizard.retryFromStep')}
                      size="sm"
                      severity="danger"
                      icon={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={handleRetryStep}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      <Button
        label={t('central.tenants.backToList')}
        variant="text"
        severity="secondary"
        size="sm"
        icon={<ArrowLeft className="h-4 w-4" />}
        onClick={onBack}
      />

      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {t('central.wizard.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {t('central.wizard.subtitle')}
        </p>
      </div>

      <Card>
        <Stepper
          value={step}
          steps={[
            {value: 1, label: t('central.wizard.steps.identity')},
            {value: 2, label: t('central.wizard.steps.plan')},
            {value: 3, label: t('central.wizard.steps.domain')},
            {value: 4, label: t('central.wizard.steps.database')},
            {value: 5, label: t('central.wizard.steps.admin')},
            {value: 6, label: t('central.wizard.steps.review')},
          ]}
        />

        <div className="mt-6 pt-6 border-t border-[var(--surface-border)] space-y-5">
          {step === 1 && (
            <div className="space-y-4 max-w-xl">
              <div>
                <InputText
                  id="wizard-tenant-code"
                  label={t('central.wizard.fields.code')}
                  value={code}
                  onChange={(v) => setCode(v.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="e.g. mekelebright"
                  invalid={Boolean(errors.code)}
                  errorText={errors.code}
                  helperText={t('central.wizard.fields.codeHelp')}
                  required
                />
                {normalizedCode.length >= 3 && (
                  <div className="mt-1.5">
                    {codeFormatValid && !codeTaken ? (
                      <Tag value={t('central.wizard.codeAvailable')} severity="success" />
                    ) : (
                      <Tag value={t('central.wizard.codeUnavailable')} severity="danger" />
                    )}
                  </div>
                )}
              </div>

              <InputText
                id="wizard-name-en"
                label={t('central.wizard.fields.nameEn')}
                value={nameEn}
                onChange={setNameEn}
                placeholder="e.g. Mekelle Bright Academy"
                invalid={Boolean(errors.nameEn)}
                errorText={errors.nameEn}
                required
              />

              <InputText
                id="wizard-name-am"
                label={t('central.wizard.fields.nameAm')}
                value={nameAm}
                onChange={setNameAm}
                placeholder="ለምሳሌ መቀሌ ብሩህ አካዳሚ"
                invalid={Boolean(errors.nameAm)}
                errorText={errors.nameAm}
                required
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 max-w-xl">
              <Select<TenantRecord['plan']>
                id="wizard-plan"
                label={t('central.wizard.fields.plan')}
                value={plan}
                onChange={setPlan}
                options={[
                  {label: 'Starter (1 campus, core academics)', value: 'Starter'},
                  {label: 'Standard (Up to 3 campuses + Finance)', value: 'Standard'},
                  {label: 'Enterprise Network (Unlimited campuses + Dedicated DB)', value: 'Enterprise Network'},
                ]}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t('central.wizard.fields.modules')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_MODULES.map((mod) => {
                    const checked = modules.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`p-3 rounded-[var(--radius-md)] border flex items-center gap-2.5 text-sm cursor-pointer ${
                          checked
                            ? 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/50'
                            : 'border-[var(--surface-border)] bg-[var(--surface-card)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={mod.locked}
                          onChange={() => {
                            setModules((prev) =>
                              prev.includes(mod.id)
                                ? prev.filter((m) => m !== mod.id)
                                : [...prev, mod.id],
                            );
                          }}
                          className="accent-[var(--brand-primary)] h-4 w-4"
                        />
                        <span className="font-medium text-[var(--text-primary)]">{mod.id}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 max-w-xl">
              <InputText
                id="wizard-primary-domain"
                label={t('central.wizard.fields.primaryDomain')}
                value={`${normalizedCode || 'school'}.ethioschool.et`}
                onChange={() => {}}
                disabled
                helperText={t('central.wizard.fields.primaryDomainHelp')}
              />
              <InputText
                id="wizard-custom-domain"
                label={t('central.wizard.fields.customDomain')}
                value={customDomain}
                onChange={setCustomDomain}
                placeholder="erp.schoolname.edu.et"
                helperText={t('central.wizard.fields.customDomainHelp')}
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3 max-w-xl">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t('central.wizard.fields.dbLocation')}
              </p>
              {(['Shared server', 'Dedicated server'] as const).map((loc) => (
                <label
                  key={loc}
                  className={`block p-4 rounded-[var(--radius-md)] border cursor-pointer ${
                    dbLocation === loc
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/40'
                      : 'border-[var(--surface-border)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="db-location"
                      checked={dbLocation === loc}
                      onChange={() => setDbLocation(loc)}
                      className="accent-[var(--brand-primary)] h-4 w-4"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{loc}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {loc === 'Shared server'
                          ? t('central.wizard.fields.sharedDbDesc')
                          : t('central.wizard.fields.dedicatedDbDesc')}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 max-w-xl">
              <Message severity="info">{t('central.wizard.fields.adminInviteNote')}</Message>
              <InputText
                id="wizard-admin-name"
                label={t('central.wizard.fields.adminName')}
                value={adminName}
                onChange={setAdminName}
                placeholder="e.g. Samuel Girma"
                invalid={Boolean(errors.adminName)}
                errorText={errors.adminName}
                required
              />
              <InputText
                id="wizard-admin-email"
                label={t('central.wizard.fields.adminEmail')}
                type="email"
                value={adminEmail}
                onChange={setAdminEmail}
                placeholder="admin@school.edu.et"
                invalid={Boolean(errors.adminEmail)}
                errorText={errors.adminEmail}
                required
              />
              <InputText
                id="wizard-admin-phone"
                label={t('central.wizard.fields.adminPhone')}
                value={adminPhone}
                onChange={setAdminPhone}
                placeholder="+251 911 000 000"
                invalid={Boolean(errors.adminPhone)}
                errorText={errors.adminPhone}
                required
              />
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {t('central.wizard.reviewHeading')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm border border-[var(--surface-border)] rounded-[var(--radius-md)] p-4 bg-[var(--surface-subtle)]/30">
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.tenants.cols.code')}</span>
                  <span className="font-mono font-semibold">{normalizedCode}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.tenants.cols.name')}</span>
                  <span className="font-semibold">{nameEn} / {nameAm}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.tenants.cols.plan')}</span>
                  <span>{plan} ({modules.length} modules)</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.tenants.cols.domain')}</span>
                  <span className="font-mono">{normalizedCode}.ethioschool.et</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.wizard.fields.dbLocation')}</span>
                  <span>{dbLocation}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">{t('central.wizard.steps.admin')}</span>
                  <span>{adminName} ({adminEmail})</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[var(--surface-border)]">
            <Button
              label={t('common.previous')}
              variant="outlined"
              severity="secondary"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            />
            {step < 6 ? (
              <Button
                label={t('common.next')}
                onClick={() => {
                  const next = step + 1;
                  if (validateStep(next)) setStep(next);
                }}
              />
            ) : (
              <Button
                label={t('central.wizard.createAndProvision')}
                onClick={handleCreateTenant}
              />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
