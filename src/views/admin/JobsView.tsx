import React, {useMemo, useState} from 'react';
import {AlertTriangle, Clock} from 'lucide-react';
import {ColumnDef, Message, Select, Tag, useToast} from '../../components/prime';
import {AdminListShell, StatusTag} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {BackgroundJobRecord} from '../../types/admin';

interface JobsViewProps {
  onOpenDetail: (jobId: string) => void;
}

export const JobsView: React.FC<JobsViewProps> = ({onOpenDetail}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    jobs,
    activeCampus,
    allowedCampuses,
    hasPermission,
    logAuditEvent,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');

  const hasAccess = hasPermission('cep.jobs.read');

  const failingJobs = useMemo(
    () => jobs.filter((j) => j.consecutiveFailures >= 3),
    [jobs],
  );

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      if (moduleFilter !== 'all' && j.ownerModule !== moduleFilter) return false;
      if (healthFilter === 'failed' && j.lastRunStatus !== 'Failed') return false;
      if (healthFilter === 'healthy' && j.lastRunStatus !== 'Healthy') return false;
      if (activeCampus !== 'all' && !j.enabledCampuses.includes(activeCampus)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${j.nameEn} ${j.nameAm} ${j.ownerModule} ${j.scheduleWordsEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, moduleFilter, healthFilter, activeCampus, search]);

  const columns: ColumnDef<BackgroundJobRecord>[] = [
    {
      field: 'name',
      header: t('cep.jobs.cols.name'),
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-[var(--text-primary)]">
            {locale === 'am' ? r.nameAm : r.nameEn}
          </p>
          <p className="text-xs text-[var(--text-muted)] truncate max-w-[260px]">
            {locale === 'am' ? r.descAm : r.descEn}
          </p>
        </div>
      ),
    },
    {
      field: 'ownerModule',
      header: t('cep.jobs.cols.ownerModule'),
      render: (r) => <Tag value={r.ownerModule} severity="secondary" />,
    },
    {
      field: 'schedule',
      header: t('cep.jobs.cols.schedule'),
      render: (r) => (
        <span className="text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
          <span>{locale === 'am' ? r.scheduleWordsAm : r.scheduleWordsEn}</span>
        </span>
      ),
    },
    {
      field: 'campuses',
      header: t('cep.jobs.cols.campuses'),
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.enabledCampuses
            .filter((c) => allowedCampuses.includes(c))
            .map((c) => (
              <Tag key={c} value={c} severity="info" />
            ))}
        </div>
      ),
    },
    {
      field: 'lastRun',
      header: t('cep.jobs.cols.lastRun'),
      render: (r) => (
        <div className="space-y-0.5">
          <StatusTag status={r.lastRunStatus} />
          <p className="text-[11px] text-[var(--text-muted)]">
            {r.lastRunDuration} · {locale === 'am' ? r.lastRunAgoAm : r.lastRunAgoEn}
          </p>
        </div>
      ),
    },
    {
      field: 'nextRun',
      header: t('cep.jobs.cols.nextRun'),
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {locale === 'am' ? r.nextRunAm : r.nextRunEn}
        </span>
      ),
    },
  ];

  const handleExport = (format: 'CSV' | 'XLSX') => {
    logAuditEvent({
      module: 'Jobs',
      action: 'export',
      entityType: 'JobsScheduleList',
      entityId: `EXP-JOB-${Date.now()}`,
      summaryEn: `Exported ${filtered.length} background jobs as ${format}`,
      summaryAm: `${filtered.length} የጀርባ ሥራዎች በ${format} ወጥተዋል`,
    });
    toast.add({severity: 'info', summary: t('cep.shared.exportRecordedToast', {format})});
  };

  return (
    <AdminListShell<BackgroundJobRecord>
      title={t('cep.jobs.title')}
      subtitle={t('cep.jobs.subtitle')}
      totalCount={jobs.length}
      filteredCount={filtered.length}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={t('cep.jobs.searchPlaceholder')}
      hasAccess={hasAccess}
      canExport={hasPermission('cep.jobs.manage') || hasPermission('cep.audit.export')}
      onExport={handleExport}
      columns={columns}
      optionalColumns={[
        {field: 'ownerModule', label: t('cep.jobs.cols.ownerModule'), defaultVisible: true},
        {field: 'nextRun', label: t('cep.jobs.cols.nextRun'), defaultVisible: true},
      ]}
      rows={filtered}
      rowKey={(r) => r.id}
      onRowClick={(r) => onOpenDetail(r.id)}
      topBanner={
        failingJobs.length > 0 ? (
          <div className="space-y-2">
            {failingJobs.map((fj) => (
              <Message
                key={fj.id}
                severity="danger"
                icon={<AlertTriangle className="h-4 w-4 shrink-0" />}
              >
                {t('cep.jobs.consecutiveFailBanner', {
                  job: locale === 'am' ? fj.nameAm : fj.nameEn,
                  count: fj.consecutiveFailures,
                })}
              </Message>
            ))}
          </div>
        ) : undefined
      }
      extraFilters={
        <>
          <div className="w-40">
            <Select<string>
              id="jobs-module-filter"
              ariaLabel={t('cep.jobs.cols.ownerModule')}
              size="sm"
              value={moduleFilter}
              onChange={setModuleFilter}
              options={[
                {label: t('cep.audit.allModules'), value: 'all'},
                {label: 'Platform', value: 'Platform'},
                {label: 'Students', value: 'Students'},
                {label: 'Finance', value: 'Finance'},
                {label: 'HR & Payroll', value: 'HR & Payroll'},
                {label: 'Inventory', value: 'Inventory'},
              ]}
            />
          </div>
          <div className="w-36">
            <Select<string>
              id="jobs-health-filter"
              ariaLabel={t('common.status')}
              size="sm"
              value={healthFilter}
              onChange={setHealthFilter}
              options={[
                {label: t('cep.shared.list.statusAll'), value: 'all'},
                {label: t('cep.status.healthy'), value: 'healthy'},
                {label: t('cep.status.failed'), value: 'failed'},
              ]}
            />
          </div>
        </>
      }
      mobileCardRender={(r) => (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-sm text-[var(--text-primary)]">
                {locale === 'am' ? r.nameAm : r.nameEn}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {locale === 'am' ? r.scheduleWordsAm : r.scheduleWordsEn}
              </p>
            </div>
            <StatusTag status={r.lastRunStatus} />
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>{r.ownerModule}</span>
            <span>{r.enabledCampuses.join(', ')}</span>
          </div>
        </div>
      )}
      onResetFilters={() => {
        setSearch('');
        setModuleFilter('all');
        setHealthFilter('all');
      }}
    />
  );
};
