import React from 'react';
import {AlertTriangle, FolderOpen, Lock, RefreshCw} from 'lucide-react';
import {Button} from './Button';
import {useI18n} from '../../i18n';

export const EmptyState: React.FC<{
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({title, description, actionLabel, onAction}) => {
  const {t} = useI18n();
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 border border-dashed border-[var(--surface-border-strong)] rounded-[var(--radius-lg)] bg-[var(--surface-card)]">
      <div className="h-11 w-11 rounded-full bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--text-muted)] mb-3">
        <FolderOpen className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">
        {title ?? t('states.emptyTitle')}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mt-1 leading-relaxed">
        {description ?? t('states.emptyDescription')}
      </p>
      {onAction && (
        <div className="mt-4">
          <Button
            label={actionLabel ?? t('states.emptyAction')}
            variant="outlined"
            severity="secondary"
            onClick={onAction}
          />
        </div>
      )}
    </div>
  );
};

export const ErrorState: React.FC<{
  title?: string;
  description?: string;
  onRetry?: () => void;
}> = ({title, description, onRetry}) => {
  const {t} = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center text-center px-6 py-10 border border-[var(--status-danger-border)] rounded-[var(--radius-lg)] bg-[var(--status-danger-bg)]/40"
    >
      <div className="h-11 w-11 rounded-full bg-[var(--status-danger-bg)] flex items-center justify-center text-[var(--status-danger-text)] mb-3">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">
        {title ?? t('states.errorTitle')}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mt-1 leading-relaxed">
        {description ?? t('states.errorDescription')}
      </p>
      {onRetry && (
        <div className="mt-4">
          <Button
            label={t('states.retry')}
            icon={<RefreshCw className="h-4 w-4" />}
            severity="danger"
            variant="outlined"
            onClick={onRetry}
          />
        </div>
      )}
    </div>
  );
};

export const NoPermissionState: React.FC<{
  title?: string;
  description?: string;
}> = ({title, description}) => {
  const {t} = useI18n();
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 border border-[var(--surface-border)] rounded-[var(--radius-lg)] bg-[var(--surface-card)]">
      <div className="h-11 w-11 rounded-full bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--text-secondary)] mb-3">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">
        {title ?? t('states.noPermissionTitle')}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mt-1 leading-relaxed">
        {description ?? t('states.noPermissionDescription')}
      </p>
    </div>
  );
};

export const MaskedValue: React.FC<{
  allowed: boolean;
  children: React.ReactNode;
}> = ({allowed, children}) => {
  const {t} = useI18n();
  if (allowed) return <>{children}</>;
  return (
    <span
      title={t('states.maskedTooltip')}
      aria-label={t('states.maskedTooltip')}
      className="inline-flex items-center gap-1 text-[var(--text-muted)] font-mono tracking-wider"
    >
      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>••••</span>
    </span>
  );
};
