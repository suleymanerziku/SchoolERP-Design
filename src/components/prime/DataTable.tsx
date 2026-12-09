import React from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {Skeleton} from './Skeleton';
import {useI18n} from '../../i18n';

export interface ColumnDef<T> {
  field: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render?: (row: T) => React.ReactNode;
  widthClass?: string;
}

export interface DataTableProps<T> {
  value: T[];
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  paginator?: boolean;
  rows?: number;
  first?: number;
  totalRecords?: number;
  onPage?: (nextFirst: number) => void;
  emptyState?: React.ReactNode;
  onRowClick?: (row: T) => void;
  mobileCardRender?: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  value,
  columns,
  rowKey,
  loading = false,
  paginator = false,
  rows = 10,
  first = 0,
  totalRecords,
  onPage,
  emptyState,
  onRowClick,
  mobileCardRender,
  className = '',
}: DataTableProps<T>) {
  const {t} = useI18n();
  const total = totalRecords ?? value.length;
  const currentPage = Math.floor(first / rows) + 1;
  const totalPages = Math.max(1, Math.ceil(total / rows));

  if (loading) {
    return (
      <div className={`border border-[var(--surface-border)] rounded-[var(--radius-lg)] bg-[var(--surface-card)] p-4 space-y-3 ${className}`}>
        <Skeleton height="2.25rem" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height="2.75rem" />
        ))}
      </div>
    );
  }

  if (value.length === 0 && emptyState) {
    return <div className={className}>{emptyState}</div>;
  }

  return (
    <div
      className={`border border-[var(--surface-border)] rounded-[var(--radius-lg)] bg-[var(--surface-card)] overflow-hidden ${className}`}
    >
      {/* Mobile card list when mobileCardRender is supplied */}
      {mobileCardRender && (
        <div className="md:hidden divide-y divide-[var(--surface-border)]">
          {value.map((row) => (
            <div
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`p-4 ${onRowClick ? 'cursor-pointer hover:bg-[var(--surface-hover)]' : ''}`}
            >
              {mobileCardRender(row)}
            </div>
          ))}
        </div>
      )}

      {/* Desktop table (or always visible if no mobileCardRender) */}
      <div className={`${mobileCardRender ? 'hidden md:block' : 'block'} overflow-x-auto`}>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
              {columns.map((col) => (
                <th
                  key={col.field}
                  scope="col"
                  className={`px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                  } ${col.widthClass ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--surface-border)]">
            {value.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-[var(--surface-subtle)]/60'
                    : 'hover:bg-[var(--surface-subtle)]/40'
                }`}
              >
                {columns.map((col) => {
                  const raw = (row as Record<string, unknown>)[col.field];
                  return (
                    <td
                      key={col.field}
                      className={`px-4 py-3 text-sm text-[var(--text-primary)] ${
                        col.align === 'right'
                          ? 'text-right tabular-nums-money'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      }`}
                    >
                      {col.render ? col.render(row) : String(raw ?? '')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginator && total > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-t border-[var(--surface-border)] bg-[var(--surface-subtle)]/30 text-xs text-[var(--text-secondary)]">
          <span className="tabular-nums-money">
            {t('common.showing', {
              start: first + 1,
              end: Math.min(first + rows, total),
              total,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={first <= 0}
              onClick={() => onPage?.(Math.max(0, first - rows))}
              aria-label={t('common.previous')}
              className="min-h-[44px] sm:min-h-[36px] px-3 inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[var(--surface-subtle)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.previous')}</span>
            </button>
            <span className="px-2 tabular-nums-money font-medium text-[var(--text-primary)]">
              {t('common.page', {current: currentPage, total: totalPages})}
            </span>
            <button
              type="button"
              disabled={first + rows >= total}
              onClick={() => onPage?.(first + rows)}
              aria-label={t('common.next')}
              className="min-h-[44px] sm:min-h-[36px] px-3 inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[var(--surface-subtle)]"
            >
              <span>{t('common.next')}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
