import React, {useState} from 'react';
import {ArrowLeft, ChevronDown, ChevronRight, History} from 'lucide-react';
import {Button, Card, EthDateDisplay, NoPermissionState, TabItem, Tabs, Tag} from '../prime';
import {AdminStatus, AuditEvent} from '../../types/admin';
import {useI18n} from '../../i18n';
import {StatusTag} from './StatusTag';
import {DiffViewer} from './DiffViewer';

export interface DetailFact {
  label: string;
  value: React.ReactNode;
}

interface AdminDetailShellProps {
  title: string;
  subtitle?: string;
  code: string;
  status: AdminStatus;
  facts?: DetailFact[];
  actions?: React.ReactNode;
  topBanner?: React.ReactNode;
  backLabel: string;
  onBack: () => void;
  tabs: Array<{
    value: string;
    label: string;
    icon?: React.ReactNode;
    content: React.ReactNode;
  }>;
  auditEvents: AuditEvent[];
  hasAccess?: boolean;
  defaultTab?: string;
}

export const AdminDetailShell: React.FC<AdminDetailShellProps> = ({
  title,
  subtitle,
  code,
  status,
  facts = [],
  actions,
  topBanner,
  backLabel,
  onBack,
  tabs,
  auditEvents,
  hasAccess = true,
  defaultTab,
}) => {
  const {t, locale} = useI18n();
  const [activeTab, setActiveTab] = useState(defaultTab ?? tabs[0]?.value ?? 'audit');
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const allTabItems: TabItem[] = [
    ...tabs.map((tb) => ({value: tb.value, label: tb.label, icon: tb.icon})),
    {
      value: 'audit',
      label: t('cep.shared.tabs.auditHistory'),
      icon: <History className="h-4 w-4" />,
    },
  ];

  const activeContent = tabs.find((tb) => tb.value === activeTab)?.content;

  return (
    <div className="space-y-4 min-w-0">
      <div>
        <Button
          label={backLabel}
          variant="text"
          severity="secondary"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={onBack}
        />
      </div>

      {topBanner}

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {title}
              </h1>
              <span className="font-mono text-xs px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] text-[var(--text-secondary)]">
                {code}
              </span>
              <StatusTag status={status} />
            </div>
            {subtitle && (
              <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
            )}
            {facts.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                {facts.map((fact, idx) => (
                  <div key={idx} className="text-xs">
                    <span className="text-[var(--text-muted)] block">{fact.label}</span>
                    <span className="font-medium text-[var(--text-primary)]">{fact.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      </Card>

      <Card>
        <Tabs value={activeTab} onChange={setActiveTab} tabs={allTabItems}>
          {activeTab !== 'audit' ? (
            activeContent
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('cep.shared.tabs.auditHistory')} ({auditEvents.length})
                </h2>
              </div>
              {auditEvents.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                  {t('cep.audit.noEventsForEntity')}
                </p>
              ) : (
                <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  {auditEvents.map((ev) => {
                    const isOpen = expandedAuditId === ev.id;
                    return (
                      <div key={ev.id} className="p-3.5 space-y-2.5">
                        <div
                          onClick={() => setExpandedAuditId(isOpen ? null : ev.id)}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="mt-0.5 text-[var(--text-muted)]">
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </span>
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <Tag value={ev.action} severity={ev.action === 'deactivate' || ev.action === 'denied' ? 'danger' : ev.action === 'approve' ? 'success' : 'info'} />
                                <span className="text-sm font-medium text-[var(--text-primary)]">
                                  {locale === 'am' ? ev.summaryAm : ev.summaryEn}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-muted)]">
                                {locale === 'am' ? ev.userNameAm : ev.userNameEn} · {ev.campus} · <span className="font-mono">{ev.correlationId}</span>
                              </p>
                            </div>
                          </div>
                          <div className="text-xs text-[var(--text-muted)] shrink-0 pl-6 sm:pl-0">
                            <EthDateDisplay date={ev.ethDate} inlineSecondary /> · {ev.timeLabel}
                          </div>
                        </div>

                        {isOpen && (
                          <div className="pl-6 pt-1">
                            <DiffViewer diffs={ev.diffs} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Tabs>
      </Card>
    </div>
  );
};
