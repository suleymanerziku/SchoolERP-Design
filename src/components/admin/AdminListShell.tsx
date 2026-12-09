import React, {useState} from 'react';
import {Columns3, Download, Search, WifiOff} from 'lucide-react';
import {
  Button,
  ColumnDef,
  DataTable,
  EmptyState,
  ErrorState,
  InputText,
  Message,
  NoPermissionState,
  Select,
  Tag,
} from '../prime';
import {useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';

export type AdminStatusFilter = 'active' | 'inactive' | 'all';

export interface OptionalColumnConfig {
  field: string;
  label: string;
  defaultVisible?: boolean;
}

export interface AdminListShellProps<T> {
  title: string;
  subtitle?: string;
  totalCount: number;
  filteredCount: number;
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  statusFilter?: AdminStatusFilter;
  onStatusFilterChange?: (next: AdminStatusFilter) => void;
  showInactive?: boolean;
  onToggleShowInactive?: (next: boolean) => void;
  filterChips?: React.ReactNode;
  extraFilters?: React.ReactNode;
  headerActions?: React.ReactNode;
  bulkActionsBar?: React.ReactNode;
  topBanner?: React.ReactNode;
  columns: ColumnDef<T>[];
  optionalColumns?: OptionalColumnConfig[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  mobileCardRender: (row: T) => React.ReactNode;
  rowsPerPage?: number;
  canExport?: boolean;
  onExport?: (format: 'CSV' | 'XLSX') => void;
  hasAccess?: boolean;
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  onResetFilters?: () => void;
}

export function AdminListShell<T>({
  title,
  subtitle,
  totalCount,
  filteredCount,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  statusFilter = 'active',
  onStatusFilterChange,
  showInactive = false,
  onToggleShowInactive,
  filterChips,
  extraFilters,
  headerActions,
  bulkActionsBar,
  topBanner,
  columns,
  optionalColumns = [],
  rows,
  rowKey,
  onRowClick,
  mobileCardRender,
  rowsPerPage = 10,
  canExport = false,
  onExport,
  hasAccess = true,
  isLoading = false,
  hasError = false,
  onRetry,
  onResetFilters,
}: AdminListShellProps<T>) {
  const {t} = useI18n();
  const {isOffline} = useAdminState();
  const [pageFirst, setPageFirst] = useState(0);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [demoState, setDemoState] = useState<'live' | 'loading' | 'error'>('live');
  const [hiddenFields, setHiddenFields] = useState<string[]>(() =>
    optionalColumns.filter((c) => c.defaultVisible === false).map((c) => c.field),
  );

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const visibleColumns = columns.filter((col) => !hiddenFields.includes(col.field));
  const pagedRows = rows.slice(pageFirst, pageFirst + rowsPerPage);

  const toggleColumn = (field: string) => {
    setHiddenFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field],
    );
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {title}
            </h1>
            <Tag
              value={
                filteredCount === totalCount
                  ? String(totalCount)
                  : `${filteredCount} / ${totalCount}`
              }
              severity="secondary"
              rounded
              className="tabular-nums-money"
            />
          </div>
          {subtitle && (
            <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {headerActions}
        </div>
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {topBanner}

      {/* Filter Toolbar */}
      <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-lg)] p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex-1 min-w-0">
            <InputText
              id="admin-list-search"
              size="sm"
              value={searchValue}
              onChange={(val) => {
                setPageFirst(0);
                onSearchChange(val);
              }}
              placeholder={searchPlaceholder ?? t('common.search')}
              leadingIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onStatusFilterChange && (
              <div className="w-36">
                <Select<AdminStatusFilter>
                  id="admin-list-status-filter"
                  ariaLabel={t('common.status')}
                  size="sm"
                  value={statusFilter}
                  onChange={(val) => {
                    setPageFirst(0);
                    onStatusFilterChange(val);
                  }}
                  options={[
                    {label: t('cep.shared.list.statusActive'), value: 'active'},
                    {label: t('cep.shared.list.statusInactive'), value: 'inactive'},
                    {label: t('cep.shared.list.statusAll'), value: 'all'},
                  ]}
                />
              </div>
            )}

            {onToggleShowInactive && (
              <label className="min-h-[44px] md:min-h-[38px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs font-medium text-[var(--text-primary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => {
                    setPageFirst(0);
                    onToggleShowInactive(e.target.checked);
                  }}
                  className="accent-[var(--brand-primary)] h-4 w-4"
                />
                <span>{t('cep.shared.list.showInactive')}</span>
              </label>
            )}

            {optionalColumns.length > 0 && (
              <div className="relative">
                <Button
                  label={t('cep.shared.list.columns')}
                  size="sm"
                  variant="outlined"
                  severity="secondary"
                  icon={<Columns3 className="h-3.5 w-3.5" />}
                  onClick={() => setColMenuOpen((prev) => !prev)}
                />
                {colMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setColMenuOpen(false)} />
                    <div className="absolute right-0 mt-1.5 w-52 z-40 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-overlay)] p-2 space-y-1">
                      <p className="px-2 py-1 text-xs font-semibold text-[var(--text-muted)]">
                        {t('cep.shared.list.toggleColumns')}
                      </p>
                      {optionalColumns.map((oc) => {
                        const visible = !hiddenFields.includes(oc.field);
                        return (
                          <label
                            key={oc.field}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-subtle)] text-xs text-[var(--text-primary)] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={visible}
                              onChange={() => toggleColumn(oc.field)}
                              className="accent-[var(--brand-primary)] h-3.5 w-3.5"
                            />
                            <span>{oc.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {canExport && onExport && (
              <div className="relative">
                <Button
                  label={t('cep.shared.list.export')}
                  size="sm"
                  variant="outlined"
                  severity="secondary"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                />
                {exportMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setExportMenuOpen(false)} />
                    <div className="absolute right-0 mt-1.5 w-56 z-40 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-overlay)] p-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          onExport('CSV');
                        }}
                        className="w-full text-left px-3 py-2 text-xs rounded-[var(--radius-sm)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] cursor-pointer"
                      >
                        {t('cep.shared.list.exportCsv')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          onExport('XLSX');
                        }}
                        className="w-full text-left px-3 py-2 text-xs rounded-[var(--radius-sm)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] cursor-pointer"
                      >
                        {t('cep.shared.list.exportXlsx')}
                      </button>
                      <p className="px-3 py-1.5 text-[11px] text-[var(--text-muted)] border-t border-[var(--surface-border)]">
                        {t('cep.shared.exportAuditNote')}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {(extraFilters || filterChips) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--surface-border)]">
            {extraFilters}
            {filterChips}
          </div>
        )}

        {canExport && onExport && (
          <p className="text-[11px] text-[var(--text-muted)]">
            {t('cep.shared.exportAuditNote')}
          </p>
        )}
      </div>

      {bulkActionsBar}

      {/* Table / States */}
      {hasError || demoState === 'error' ? (
        <ErrorState
          onRetry={() => {
            setDemoState('live');
            onRetry?.();
          }}
        />
      ) : (
        <DataTable
          value={pagedRows}
          columns={visibleColumns}
          rowKey={rowKey}
          loading={isLoading || demoState === 'loading'}
          paginator
          rows={rowsPerPage}
          first={pageFirst}
          totalRecords={rows.length}
          onPage={setPageFirst}
          onRowClick={onRowClick}
          mobileCardRender={mobileCardRender}
          emptyState={
            <EmptyState
              onAction={onResetFilters}
            />
          }
        />
      )}
    </div>
  );
}
