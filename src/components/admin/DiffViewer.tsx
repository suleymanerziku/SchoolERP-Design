import React from 'react';
import {AuditDiffEntry} from '../../types/admin';
import {useI18n} from '../../i18n';

interface DiffViewerProps {
  diffs: AuditDiffEntry[];
  mode?: 'structured' | 'text';
  oldText?: string;
  newText?: string;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  diffs,
  mode = 'structured',
  oldText,
  newText,
}) => {
  const {t} = useI18n();

  if (mode === 'text' && oldText !== undefined && newText !== undefined) {
    const oldLines = oldText.split('\n');
    const newLines = newText.split('\n');
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
        <div className="border border-[var(--status-danger-border)] rounded-[var(--radius-md)] bg-[var(--status-danger-bg)]/40 overflow-hidden">
          <div className="px-3 py-1.5 bg-[var(--status-danger-bg)] border-b border-[var(--status-danger-border)] font-sans font-semibold text-[var(--status-danger-text)]">
            {t('cep.shared.diff.oldValue')}
          </div>
          <pre className="p-3 overflow-x-auto text-[var(--text-primary)] whitespace-pre-wrap">
            {oldLines.map((line, i) => (
              <div key={i} className="leading-relaxed">
                - {line}
              </div>
            ))}
          </pre>
        </div>
        <div className="border border-[var(--status-success-border)] rounded-[var(--radius-md)] bg-[var(--status-success-bg)]/40 overflow-hidden">
          <div className="px-3 py-1.5 bg-[var(--status-success-bg)] border-b border-[var(--status-success-border)] font-sans font-semibold text-[var(--status-success-text)]">
            {t('cep.shared.diff.newValue')}
          </div>
          <pre className="p-3 overflow-x-auto text-[var(--text-primary)] whitespace-pre-wrap">
            {newLines.map((line, i) => (
              <div key={i} className="leading-relaxed">
                + {line}
              </div>
            ))}
          </pre>
        </div>
      </div>
    );
  }

  if (diffs.length === 0) {
    return (
      <p className="text-xs text-[var(--text-muted)] py-2">
        {t('cep.shared.diff.noFieldChanges')}
      </p>
    );
  }

  return (
    <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] overflow-hidden">
      <div className="hidden md:grid grid-cols-12 bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-xs font-semibold text-[var(--text-secondary)]">
        <div className="col-span-3 px-3 py-2">{t('cep.shared.diff.field')}</div>
        <div className="col-span-4 px-3 py-2 border-l border-[var(--surface-border)]">
          {t('cep.shared.diff.oldValue')}
        </div>
        <div className="col-span-5 px-3 py-2 border-l border-[var(--surface-border)]">
          {t('cep.shared.diff.newValue')}
        </div>
      </div>
      <div className="divide-y divide-[var(--surface-border)]">
        {diffs.map((d, idx) => (
          <div key={`${d.field}-${idx}`} className="grid grid-cols-1 md:grid-cols-12 text-xs">
            <div className="md:col-span-3 px-3 py-2 font-mono font-semibold text-[var(--text-primary)] bg-[var(--surface-subtle)]/40">
              {d.field}
            </div>
            <div className="md:col-span-4 px-3 py-2 font-mono text-[var(--status-danger-text)] bg-[var(--status-danger-bg)]/40 md:border-l border-[var(--surface-border)] break-all">
              <span className="md:hidden font-sans font-semibold mr-1">{t('cep.shared.diff.oldValue')}:</span>
              {d.oldValue}
            </div>
            <div className="md:col-span-5 px-3 py-2 font-mono text-[var(--status-success-text)] bg-[var(--status-success-bg)]/40 md:border-l border-[var(--surface-border)] break-all">
              <span className="md:hidden font-sans font-semibold mr-1">{t('cep.shared.diff.newValue')}:</span>
              {d.newValue}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
