import React from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  Lock,
  PauseCircle,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {Tag, TagSeverity} from '../prime';
import {AdminStatus} from '../../types/admin';
import {useI18n} from '../../i18n';

const STATUS_CONFIG: Record<
  AdminStatus,
  {severity: TagSeverity; key: string; icon: React.ReactNode}
> = {
  Active: {severity: 'success', key: 'cep.status.active', icon: <CheckCircle2 className="h-3.5 w-3.5" />},
  Inactive: {severity: 'secondary', key: 'cep.status.inactive', icon: <PauseCircle className="h-3.5 w-3.5" />},
  Pending: {severity: 'warn', key: 'cep.status.pending', icon: <Clock className="h-3.5 w-3.5" />},
  'Pending approval': {severity: 'warn', key: 'cep.status.pendingApproval', icon: <Clock className="h-3.5 w-3.5" />},
  Suspended: {severity: 'danger', key: 'cep.status.suspended', icon: <AlertTriangle className="h-3.5 w-3.5" />},
  Locked: {severity: 'danger', key: 'cep.status.locked', icon: <Lock className="h-3.5 w-3.5" />},
  Provisioning: {severity: 'info', key: 'cep.status.provisioning', icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />},
  Offboarding: {severity: 'warn', key: 'cep.status.offboarding', icon: <Archive className="h-3.5 w-3.5" />},
  Archived: {severity: 'secondary', key: 'cep.status.archived', icon: <Archive className="h-3.5 w-3.5" />},
  Failed: {severity: 'danger', key: 'cep.status.failed', icon: <XCircle className="h-3.5 w-3.5" />},
  'Dead letter': {severity: 'danger', key: 'cep.status.deadLetter', icon: <AlertCircle className="h-3.5 w-3.5" />},
  Quarantined: {severity: 'danger', key: 'cep.status.quarantined', icon: <ShieldAlert className="h-3.5 w-3.5" />},
  Draft: {severity: 'secondary', key: 'cep.status.draft', icon: <FileEdit className="h-3.5 w-3.5" />},
  Approved: {severity: 'success', key: 'cep.status.approved', icon: <CheckCircle2 className="h-3.5 w-3.5" />},
  Retired: {severity: 'secondary', key: 'cep.status.retired', icon: <Archive className="h-3.5 w-3.5" />},
  Healthy: {severity: 'success', key: 'cep.status.healthy', icon: <Activity className="h-3.5 w-3.5" />},
  Degraded: {severity: 'warn', key: 'cep.status.degraded', icon: <AlertTriangle className="h-3.5 w-3.5" />},
  Down: {severity: 'danger', key: 'cep.status.down', icon: <XCircle className="h-3.5 w-3.5" />},
};

export const StatusTag: React.FC<{status: AdminStatus; className?: string}> = ({
  status,
  className = '',
}) => {
  const {t} = useI18n();
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.Inactive;
  const translated = t(cfg.key);
  const label = translated === cfg.key ? status : translated;
  return <Tag value={label} severity={cfg.severity} icon={cfg.icon} className={className} />;
};
