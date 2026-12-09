import React, {useMemo, useState} from 'react';
import {Hash} from 'lucide-react';
import {ColumnDef, Select, Tag, useToast} from '../../components/prime';
import {AdminListShell, AdminStatusFilter, StatusTag, VersionBadge} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {NumberingSequence} from '../../types/admin';

export function formatNumberSample(
  pattern: string,
  campus: string,
  seqNum: number,
  yearCalendar: 'Ethiopian' | 'Gregorian',
): string {
  const yr = yearCalendar === 'Ethiopian' ? '2019' : '2026';
  const fy = yearCalendar === 'Ethiopian' ? '2019' : '26';
  const mo = '02';
  const campusToken = campus === 'TENANT' ? 'ALL' : campus;
  let out = pattern
    .replace(/\{campus\}/g, campusToken)
    .replace(/\{year\}/g, yr)
    .replace(/\{fiscalYear\}/g, fy)
    .replace(/\{month\}/g, mo);
  out = out.replace(/\{seq(?::(\d+))?\}/g, (_, padStr) => {
    const pad = padStr ? Math.min(10, Math.max(1, Number(padStr))) : 1;
    return String(seqNum).padStart(pad, '0');
  });
  return out;
}

interface NumberingViewProps {
  onOpenDetail: (seqId: string) => void;
}

export const NumberingView: React.FC<NumberingViewProps> = ({onOpenDetail}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    numbering,
    activeCampus,
    allowedCampuses,
    hasPermission,
    logAuditEvent,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('active');
  const [showInactive, setShowInactive] = useState(false);
  const [scopeFilter, setScopeFilter] = useState('all');

  const hasAccess = hasPermission('cep.numbering.read');
  const canManage = hasPermission('cep.numbering.manage');

  const filtered = useMemo(() => {
    return numbering.filter((seq) => {
      if (!showInactive && seq.status === 'Inactive') return false;
      if (statusFilter === 'active' && seq.status !== 'Active') return false;
      if (statusFilter === 'inactive' && seq.status !== 'Inactive') return false;
      if (scopeFilter !== 'all' && seq.scope !== scopeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${seq.docTypeEn} ${seq.docTypeAm} ${seq.key} ${seq.pattern}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [numbering, showInactive, statusFilter, scopeFilter, search]);

  const formatNextPerCampus = (seq: NumberingSequence) => {
    const relevantCounters = seq.counters.filter((c) => {
      if (c.campus === 'TENANT') return true;
      if (activeCampus !== 'all') return c.campus === activeCampus;
      return allowedCampuses.includes(c.campus);
    });
    const list = relevantCounters.length > 0 ? relevantCounters : seq.counters;
    return list
      .map((c) => formatNumberSample(seq.pattern, c.campus, c.nextNumber, seq.yearCalendar))
      .join(' · ');
  };

  const columns: ColumnDef<NumberingSequence>[] = [
    {
      field: 'docType',
      header: t('cep.numbering.cols.docType'),
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-[var(--text-primary)]">
            {locale === 'am' ? r.docTypeAm : r.docTypeEn}
          </p>
          <p className="text-xs font-mono text-[var(--text-muted)]">{r.key}</p>
        </div>
      ),
    },
    {
      field: 'pattern',
      header: t('cep.numbering.cols.pattern'),
      render: (r) => <span className="font-mono text-xs text-[var(--text-primary)]">{r.pattern}</span>,
    },
    {
      field: 'next',
      header: t('cep.numbering.cols.nextNumbers'),
      render: (r) => (
        <span className="font-mono text-xs text-[var(--brand-primary-text)] font-medium">
          {formatNextPerCampus(r)}
        </span>
      ),
    },
    {
      field: 'scope',
      header: t('cep.numbering.cols.scope'),
      render: (r) => <Tag value={r.scope} severity="secondary" />,
    },
    {
      field: 'resets',
      header: t('cep.numbering.cols.resets'),
      render: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.resets}</span>,
    },
    {
      field: 'mode',
      header: t('cep.numbering.cols.mode'),
      render: (r) => (
        <Tag
          value={r.mode}
          severity={r.mode === 'Gap-free' ? 'info' : 'secondary'}
        />
      ),
    },
    {
      field: 'version',
      header: t('cep.numbering.cols.version'),
      render: (r) => <VersionBadge version={r.version} />,
    },
    {
      field: 'status',
      header: t('common.status'),
      render: (r) => <StatusTag status={r.status} />,
    },
  ];

  const handleExport = (format: 'CSV' | 'XLSX') => {
    logAuditEvent({
      module: 'Numbering',
      action: 'export',
      entityType: 'NumberingList',
      entityId: `EXP-NUM-${Date.now()}`,
      summaryEn: `Exported ${filtered.length} numbering sequences as ${format}`,
      summaryAm: `${filtered.length} የቁጥር ቅደም ተከተሎች በ${format} ወጥተዋል`,
    });
    toast.add({
      severity: 'info',
      summary: t('cep.shared.exportRecordedToast', {format}),
    });
  };

  return (
    <AdminListShell<NumberingSequence>
      title={t('cep.numbering.title')}
      subtitle={t('cep.numbering.subtitle')}
      totalCount={numbering.length}
      filteredCount={filtered.length}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={t('cep.numbering.searchPlaceholder')}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      showInactive={showInactive}
      onToggleShowInactive={setShowInactive}
      hasAccess={hasAccess}
      canExport={canManage || hasPermission('cep.audit.export')}
      onExport={handleExport}
      columns={columns}
      optionalColumns={[
        {field: 'scope', label: t('cep.numbering.cols.scope'), defaultVisible: true},
        {field: 'resets', label: t('cep.numbering.cols.resets'), defaultVisible: true},
        {field: 'mode', label: t('cep.numbering.cols.mode'), defaultVisible: true},
      ]}
      rows={filtered}
      rowKey={(r) => r.id}
      onRowClick={(r) => onOpenDetail(r.id)}
      extraFilters={
        <div className="w-44">
          <Select<string>
            id="numbering-scope-filter"
            ariaLabel={t('cep.numbering.cols.scope')}
            size="sm"
            value={scopeFilter}
            onChange={setScopeFilter}
            options={[
              {label: t('cep.numbering.allScopes'), value: 'all'},
              {label: 'Per campus', value: 'Per campus'},
              {label: 'Whole school', value: 'Whole school'},
            ]}
          />
        </div>
      }
      mobileCardRender={(r) => (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>{locale === 'am' ? r.docTypeAm : r.docTypeEn}</span>
              </p>
              <p className="text-xs font-mono text-[var(--text-muted)]">{r.pattern}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <VersionBadge version={r.version} />
              <StatusTag status={r.status} />
            </div>
          </div>
          <p className="text-xs font-mono text-[var(--brand-primary-text)] font-medium">
            {formatNextPerCampus(r)}
          </p>
        </div>
      )}
      onResetFilters={() => {
        setSearch('');
        setScopeFilter('all');
        setStatusFilter('active');
        setShowInactive(false);
      }}
    />
  );
};
