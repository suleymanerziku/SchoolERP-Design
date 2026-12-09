import React, {useMemo, useState} from 'react';
import {AlertOctagon, CheckCircle2, ChevronDown, ChevronRight} from 'lucide-react';
import {
  Button,
  ColumnDef,
  DatePicker,
  EthDateDisplay,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {AdminListShell, DiffViewer} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {AuditEvent, CampusCode} from '../../types/admin';
import {EthDate, ethiopianToJdn} from '../../utils/ethiopianDate';

export const AuditViewerView: React.FC = () => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    auditEvents,
    logAuditEvent,
    allowedCampuses,
    activeCampus,
    hasPermission,
    auditChainBroken,
    setAuditChainBroken,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState<EthDate>({year: 2019, month: 1, day: 1});
  const [toDate, setToDate] = useState<EthDate>({year: 2019, month: 2, day: 10});
  const [moduleFilter, setModuleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [campusFilter, setCampusFilter] = useState<'all' | CampusCode | 'TENANT'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const fromJdn = ethiopianToJdn(fromDate);
    const toJdn = ethiopianToJdn(toDate);

    return auditEvents.filter((ev) => {
      if (ev.campus === 'OPERATOR') return false;
      if (ev.campus !== 'TENANT' && !allowedCampuses.includes(ev.campus)) return false;
      if (activeCampus !== 'all' && ev.campus !== 'TENANT' && ev.campus !== activeCampus) return false;
      if (campusFilter !== 'all' && ev.campus !== campusFilter) return false;
      if (moduleFilter !== 'all' && ev.module !== moduleFilter) return false;
      if (actionFilter !== 'all' && ev.action !== actionFilter) return false;

      const evJdn = ethiopianToJdn(ev.ethDate);
      if (evJdn < fromJdn || evJdn > toJdn) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${ev.userNameEn} ${ev.userNameAm} ${ev.entityType} ${ev.entityId} ${ev.correlationId} ${ev.summaryEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    auditEvents,
    fromDate,
    toDate,
    allowedCampuses,
    activeCampus,
    campusFilter,
    moduleFilter,
    actionFilter,
    search,
  ]);

  const expandedEvent = useMemo(
    () => filtered.find((e) => e.id === expandedId) ?? null,
    [filtered, expandedId],
  );

  const handleExport = (format: 'CSV' | 'XLSX') => {
    logAuditEvent({
      module: 'Administration',
      action: 'export',
      entityType: 'AuditLog',
      entityId: `EXP-${format}-${filtered.length}`,
      campus: 'TENANT',
      summaryEn: `Exported ${filtered.length} audit log records (${format})`,
      summaryAm: `${filtered.length} የኦዲት መዝገቦች በ${format} ወጥተዋል`,
      diffs: [{field: 'format', oldValue: '—', newValue: format}],
    });
    toast.add({severity: 'info', summary: t('cep.shared.exportRecordedToast', {format})});
  };

  const columns: ColumnDef<AuditEvent>[] = [
    {
      field: 'expand',
      header: '',
      widthClass: 'w-8',
      render: (r) =>
        expandedId === r.id ? (
          <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
        ) : (
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        ),
    },
    {
      field: 'ethDate',
      header: t('cep.audit.cols.time'),
      render: (r) => (
        <div className="text-xs">
          <EthDateDisplay date={r.ethDate} inlineSecondary />
          <p className="text-[var(--text-muted)] font-mono">{r.timeLabel}</p>
        </div>
      ),
    },
    {
      field: 'userNameEn',
      header: t('cep.audit.cols.user'),
      render: (r) => (
        <span className="font-medium text-sm text-[var(--text-primary)]">
          {locale === 'am' ? r.userNameAm : r.userNameEn}
        </span>
      ),
    },
    {
      field: 'campus',
      header: t('campuses.label'),
      render: (r) => <span className="font-mono text-xs">{r.campus}</span>,
    },
    {
      field: 'action',
      header: t('cep.audit.cols.action'),
      render: (r) => (
        <Tag
          value={r.action}
          severity={
            r.action === 'deactivate' || r.action === 'denied'
              ? 'danger'
              : r.action === 'approve'
              ? 'success'
              : r.action === 'export'
              ? 'warn'
              : 'info'
          }
        />
      ),
    },
    {
      field: 'entityType',
      header: t('cep.audit.cols.entity'),
      render: (r) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {r.entityType} · {r.entityId}
        </span>
      ),
    },
    {
      field: 'summaryEn',
      header: t('cep.audit.cols.summary'),
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {locale === 'am' ? r.summaryAm : r.summaryEn}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminListShell
        title={t('cep.audit.title')}
        subtitle={t('cep.audit.subtitle')}
        totalCount={auditEvents.filter((e) => e.campus !== 'OPERATOR').length}
        filteredCount={filtered.length}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('cep.audit.searchPlaceholder')}
        hasAccess={hasPermission('cep.audit.read')}
        canExport={hasPermission('cep.audit.export')}
        onExport={handleExport}
        onResetFilters={() => {
          setSearch('');
          setModuleFilter('all');
          setActionFilter('all');
          setCampusFilter('all');
        }}
        topBanner={
          auditChainBroken ? (
            <Message
              severity="danger"
              icon={<AlertOctagon className="h-4 w-4 shrink-0" />}
              action={
                <Button
                  label={t('cep.audit.simulateVerified')}
                  size="sm"
                  severity="danger"
                  variant="outlined"
                  onClick={() => setAuditChainBroken(false)}
                />
              }
            >
              {t('cep.audit.chainBroken')}
            </Message>
          ) : (
            <Message
              severity="success"
              icon={<CheckCircle2 className="h-4 w-4 shrink-0" />}
              action={
                <Button
                  label={t('cep.audit.simulateBreak')}
                  size="sm"
                  variant="outlined"
                  severity="secondary"
                  onClick={() => setAuditChainBroken(true)}
                />
              }
            >
              {t('cep.audit.chainVerified')}
            </Message>
          )
        }
        extraFilters={
          <div className="w-full space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <DatePicker id="audit-from" label={t('cep.audit.fromDate')} value={fromDate} onChange={setFromDate} />
              <DatePicker id="audit-to" label={t('cep.audit.toDate')} value={toDate} onChange={setToDate} />
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="w-40">
                <Select<string>
                  id="audit-module-filter"
                  ariaLabel="Module"
                  size="sm"
                  value={moduleFilter}
                  onChange={setModuleFilter}
                  options={[
                    {label: t('cep.audit.allModules'), value: 'all'},
                    {label: 'Administration', value: 'Administration'},
                    {label: 'Authentication', value: 'Authentication'},
                    {label: 'Finance', value: 'Finance'},
                    {label: 'Academics', value: 'Academics'},
                  ]}
                />
              </div>
              <div className="w-40">
                <Select<string>
                  id="audit-action-filter"
                  ariaLabel={t('cep.audit.cols.action')}
                  size="sm"
                  value={actionFilter}
                  onChange={setActionFilter}
                  options={[
                    {label: t('cep.audit.allActions'), value: 'all'},
                    {label: 'create', value: 'create'},
                    {label: 'update', value: 'update'},
                    {label: 'deactivate', value: 'deactivate'},
                    {label: 'sign-in', value: 'sign-in'},
                    {label: 'denied', value: 'denied'},
                    {label: 'export', value: 'export'},
                    {label: 'approve', value: 'approve'},
                  ]}
                />
              </div>
              <div className="w-44">
                <Select<'all' | CampusCode | 'TENANT'>
                  id="audit-campus-filter"
                  ariaLabel={t('campuses.label')}
                  size="sm"
                  value={campusFilter}
                  onChange={setCampusFilter}
                  options={[
                    {label: t('cep.campuses.allMyCampuses'), value: 'all'},
                    ...allowedCampuses.map((c) => ({label: c, value: c})),
                    {label: 'TENANT', value: 'TENANT'},
                  ]}
                />
              </div>
            </div>
          </div>
        }
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        onRowClick={(r) => setExpandedId((prev) => (prev === r.id ? null : r.id))}
        mobileCardRender={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-sm text-[var(--text-primary)]">
                  {locale === 'am' ? row.userNameAm : row.userNameEn}
                </p>
                <p className="text-xs font-mono text-[var(--text-muted)]">
                  {row.entityType} · {row.entityId} · {row.campus}
                </p>
              </div>
              <Tag value={row.action} severity={row.action === 'deactivate' || row.action === 'denied' ? 'danger' : 'info'} />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {locale === 'am' ? row.summaryAm : row.summaryEn}
            </p>
          </div>
        )}
      />

      {expandedEvent && (
        <div className="bg-[var(--surface-card)] border border-[var(--brand-primary-border)] rounded-[var(--radius-lg)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {locale === 'am' ? expandedEvent.summaryAm : expandedEvent.summaryEn}
              </h3>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                Correlation: {expandedEvent.correlationId} · IP: {expandedEvent.ipAddress} · {expandedEvent.device}
              </p>
            </div>
            <Button
              label={t('common.close')}
              size="sm"
              variant="text"
              severity="secondary"
              onClick={() => setExpandedId(null)}
            />
          </div>
          <DiffViewer diffs={expandedEvent.diffs} />
        </div>
      )}
    </div>
  );
};
