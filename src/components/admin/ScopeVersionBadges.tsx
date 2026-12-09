import React from 'react';
import {Building2, Layers} from 'lucide-react';
import {Tag} from '../prime';
import {CampusCode} from '../../types/admin';
import {useI18n} from '../../i18n';

interface ScopeBadgeProps {
  scope: 'TENANT' | CampusCode;
}

export const ScopeBadge: React.FC<ScopeBadgeProps> = ({scope}) => {
  const {t} = useI18n();
  if (scope === 'TENANT') {
    return (
      <Tag
        value={t('cep.shared.scope.tenantDefault')}
        severity="secondary"
        icon={<Layers className="h-3 w-3" />}
      />
    );
  }
  const campusLabel =
    scope === 'MAIN'
      ? t('campuses.main')
      : scope === 'BOLE'
      ? t('campuses.bole')
      : scope;
  return (
    <Tag
      value={t('cep.shared.scope.campusOverride', {campus: campusLabel})}
      severity="info"
      icon={<Building2 className="h-3 w-3" />}
    />
  );
};

interface VersionBadgeProps {
  version: number;
}

export const VersionBadge: React.FC<VersionBadgeProps> = ({version}) => (
  <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] font-mono text-xs text-[var(--text-secondary)]">
    v{version}
  </span>
);
