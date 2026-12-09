import React, {useMemo, useState} from 'react';
import {AlertCircle, Plus, Wrench} from 'lucide-react';
import {Button, ColumnDef, EthDateDisplay, Message, Select, useToast} from '../../components/prime';
import {AdminListShell, AdminStatusFilter, StatusTag} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {TenantRecord} from '../../types/admin';

interface TenantsListViewProps {
  onOpenNew: () => void;
  onOpenDetail: (tenantId: string, openProvisioning?: boolean) => void;
}

export const TenantsListView: React.FC<TenantsListViewProps> = ({
  onOpenNew,
  onOpenDetail,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {tenants, hasPermission, logAuditEvent} = useAdminState();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');
  const [showInactive, setShowInactive] = useState(true);
  const [planFilter, setPlanFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return tenants.filter((ten) => {
      if (!showInactive && (ten.status === 'Archived' || ten.status === 'Inactive')) {
        return false;
      }
      if (statusFilter === 'active' && ten.status !== 'Active') return false;
      if (
        statusFilter === 'inactive' &&
        ten.status !== 'Suspended' &&
        ten.status !== 'Archived' &&
        ten.status !== 'Offboarding'
      ) {
        return false;
      }
      if (planFilter !== 'all' && ten.plan !== planFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${ten.code} ${ten.nameEn} ${ten.nameAm} ${ten.primaryDomain}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tenants, search, statusFilter, showInactive, planFilter]);

  const failedTenant = tenants.find(
    (ten) => ten.status === 'Provisioning' && ten.provisioningSteps.some((s) => s.status === 'failed'),
  );

  const columns: ColumnDef<TenantRecord>[] = [
    {
      field: 'code',
      header: t('central.tenants.cols.code'),
      render: (row) => <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">{row.code}</span>,
    },
    {
      field: 'nameEn',
      header: t('central.tenants.cols.name'),
      render: (row) => (
        <div className={row.status === 'Archived' ? 'opacity-60' : ''}>
          <p className="font-medium text-[var(--text-primary)]">
            {locale === 'am' ? row.nameAm : row.nameEn}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === 'am' ? row.nameEn : row.nameAm}
          </p>
        </div>
      ),
    },
    {
      field: 'status',
      header: t('common.status'),
      render: (row) => <StatusTag status={row.status} />,
    },
    {
      field: 'plan',
      header: t('central.tenants.cols.plan'),
    },
    {
      field: 'campusesCount',
      header: t('central.tenants.cols.campuses'),
      align: 'right',
      render: (row) => <span className="tabular-nums-money">{row.campusesCount}</span>,
    },
    {
      field: 'usersCount',
      header: t('central.tenants.cols.users'),
      align: 'right',
      render: (row) => <span className="tabular-nums-money">{row.usersCount}</span>,
    },
    {
      field: 'schemaVersion',
      header: t('central.tenants.cols.schemaVersion'),
      render: (row) => <span className="font-mono text-xs text-[var(--text-secondary)]">{row.schemaVersion}</span>,
    },
    {
      field: 'primaryDomain',
      header: t('central.tenants.cols.domain'),
      render: (row) => <span className="font-mono text-xs text-[var(--brand-primary-text)]">{row.primaryDomain}</span>,
    },
    {
      field: 'createdDateIso',
      header: t('central.tenants.cols.created'),
      render: (row) => <EthDateDisplay date={row.createdDateIso} inlineSecondary />,
    },
  ];

  const handleExport = (format: 'CSV' | 'XLSX') => {
    logAuditEvent({
      module: 'Operator',
      action: 'export',
      entityType: 'TenantList',
      entityId: `EXPORT-${format}`,
      campus: 'OPERATOR',
      summaryEn: `Exported ${filtered.length} tenant records as ${format}`,
      summaryAm: `${filtered.length} የቴናንት መዝገቦች በ${format} ወጥተዋል`,
      diffs: [{field: 'format', oldValue: '—', newValue: format}],
    });
    toast.add({
      severity: 'info',
      summary: t('cep.shared.exportRecordedToast', {format}),
    });
  };

  return (
    <AdminListShell
      title={t('central.tenants.title')}
      subtitle={t('central.tenants.subtitle')}
      totalCount={tenants.length}
      filteredCount={filtered.length}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={t('central.tenants.searchPlaceholder')}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      showInactive={showInactive}
      onToggleShowInactive={setShowInactive}
      hasAccess={hasPermission('central.tenants.read')}
      canExport={hasPermission('central.tenants.read')}
      onExport={handleExport}
      onResetFilters={() => {
        setSearch('');
        setStatusFilter('all');
        setPlanFilter('all');
      }}
      topBanner={
        failedTenant ? (
          <Message
            severity="danger"
            icon={<AlertCircle className="h-4 w-4 shrink-0" />}
            action={
              <Button
                label={t('central.tenants.inspectProvisioning')}
                size="sm"
                severity="danger"
                variant="outlined"
                icon={<Wrench className="h-3.5 w-3.5" />}
                onClick={() => onOpenDetail(failedTenant.id, true)}
              />
            }
          >
            {t('central.tenants.failedBanner', {
              name: locale === 'am' ? failedTenant.nameAm : failedTenant.nameEn,
              code: failedTenant.code,
            })}
          </Message>
        ) : undefined
      }
      headerActions={
        hasPermission('central.tenants.manage') ? (
          <Button
            label={t('central.tenants.newTenantBtn')}
            icon={<Plus className="h-4 w-4" />}
            onClick={onOpenNew}
          />
        ) : undefined
      }
      extraFilters={
        <div className="w-48">
          <Select<string>
            id="tenant-plan-filter"
            ariaLabel={t('central.tenants.cols.plan')}
            size="sm"
            value={planFilter}
            onChange={setPlanFilter}
            options={[
              {label: t('central.tenants.allPlans'), value: 'all'},
              {label: 'Enterprise Network', value: 'Enterprise Network'},
              {label: 'Standard', value: 'Standard'},
              {label: 'Starter', value: 'Starter'},
            ]}
          />
        </div>
      }
      optionalColumns={[
        {field: 'schemaVersion', label: t('central.tenants.cols.schemaVersion'), defaultVisible: true},
        {field: 'createdDateIso', label: t('central.tenants.cols.created'), defaultVisible: true},
      ]}
      columns={columns}
      rows={filtered}
      rowKey={(r) => r.id}
      onRowClick={(r) => onOpenDetail(r.id)}
      mobileCardRender={(row) => (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {locale === 'am' ? row.nameAm : row.nameEn}
              </p>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                {row.code} · {row.primaryDomain}
              </p>
            </div>
            <StatusTag status={row.status} />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {row.plan} · {row.campusesCount} {t('central.tenants.cols.campuses')} · {row.usersCount} {t('central.tenants.cols.users')}
          </p>
        </div>
      )}
    />
  );
};
