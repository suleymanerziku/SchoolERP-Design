import React, {useMemo, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  WifiOff,
} from 'lucide-react';
import {
  Button,
  Card,
  ColumnDef,
  DataTable,
  Dialog,
  Drawer,
  EmptyState,
  EthDateDisplay,
  InputText,
  Message,
  NoPermissionState,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {StatusTag} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {IntegrationEventRecord} from '../../types/admin';

export const IntegrationMonitorView: React.FC = () => {
  const {t} = useI18n();
  const toast = useToast();
  const {
    integrationEvents,
    setIntegrationEvents,
    activeCampus,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState<IntegrationEventRecord | null>(null);
  const [resolveReason, setResolveReason] = useState('');
  const [resolveErr, setResolveErr] = useState('');

  // Replay dialog state
  const [replayOpen, setReplayOpen] = useState(false);
  const [replayConsumer, setReplayConsumer] = useState('fam.InvoiceOnStudentRegistered');
  const [replayRange, setReplayRange] = useState('Last 24 hours');

  const hasAccess = hasPermission('cep.events.read');
  const canManage = hasPermission('cep.events.manage') && !isReadOnly && !isOffline;

  const summary = useMemo(() => {
    let waiting = 0;
    let deadLetters = 0;
    let failedToday = 0;
    const consumersAll = new Set<string>();
    const consumersUnhealthy = new Set<string>();

    for (const ev of integrationEvents) {
      for (const c of ev.consumers) {
        consumersAll.add(c.consumerName);
        if (c.status === 'Retrying') {
          waiting += 1;
          failedToday += 1;
          consumersUnhealthy.add(c.consumerName);
        } else if (c.status === 'Dead letter') {
          deadLetters += 1;
          failedToday += 1;
          consumersUnhealthy.add(c.consumerName);
        }
      }
    }
    return {
      waiting,
      oldestLag: waiting > 0 || deadLetters > 0 ? '4 min' : '0 min',
      failedToday,
      deadLetters,
      healthyConsumers: `${consumersAll.size - consumersUnhealthy.size} / ${consumersAll.size}`,
    };
  }, [integrationEvents]);

  const backlogByType = useMemo(() => {
    const counts = new Map<string, {total: number; failed: number}>();
    for (const ev of integrationEvents) {
      const cur = counts.get(ev.eventType) ?? {total: 0, failed: 0};
      cur.total += 1;
      if (ev.consumers.some((c) => c.status !== 'Delivered')) cur.failed += 1;
      counts.set(ev.eventType, cur);
    }
    return Array.from(counts.entries());
  }, [integrationEvents]);

  const filteredEvents = useMemo(() => {
    return integrationEvents.filter((ev) => {
      if (activeCampus !== 'all' && ev.campus !== activeCampus) return false;
      if (statusFilter === 'dead' && !ev.consumers.some((c) => c.status === 'Dead letter')) return false;
      if (statusFilter === 'retrying' && !ev.consumers.some((c) => c.status === 'Retrying')) return false;
      if (statusFilter === 'delivered' && !ev.consumers.every((c) => c.status === 'Delivered')) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${ev.eventType} ${ev.publisherModule} ${ev.correlationId} ${ev.consumers.map((c) => c.consumerName).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [integrationEvents, activeCampus, statusFilter, search]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const handleRetrySingle = (ev: IntegrationEventRecord) => {
    if (!canManage) return;
    setIntegrationEvents((prev) =>
      prev.map((item) =>
        item.id === ev.id
          ? {
              ...item,
              consumers: item.consumers.map((c) =>
                c.status === 'Dead letter' || c.status === 'Retrying'
                  ? {...c, status: 'Delivered', nextRetryIn: undefined, errorMessage: undefined}
                  : c,
              ),
              attemptsLog: [
                ...item.attemptsLog,
                {
                  attempt: item.attemptsLog.length + 1,
                  timestamp: 'Just now',
                  outcome: 'Delivered',
                  detail: 'Manual retry succeeded after fee structure check',
                },
              ],
            }
          : item,
      ),
    );
    logAuditEvent({
      module: 'Integration',
      action: 'update',
      entityType: 'OutboxEvent',
      entityId: ev.correlationId,
      campus: ev.campus,
      summaryEn: `Retried dead-letter event ${ev.eventType} (${ev.correlationId})`,
      summaryAm: `ክስተት ${ev.eventType} (${ev.correlationId}) እንደገና ተሞክሯል`,
    });
    setSelectedEvent(null);
    toast.add({severity: 'success', summary: t('cep.events.retrySuccessToast')});
  };

  const handleRetryAllForConsumer = (consumerName: string) => {
    if (!canManage) return;
    let count = 0;
    setIntegrationEvents((prev) =>
      prev.map((item) => {
        const hasTarget = item.consumers.some(
          (c) => c.consumerName === consumerName && c.status !== 'Delivered',
        );
        if (!hasTarget) return item;
        count += 1;
        return {
          ...item,
          consumers: item.consumers.map((c) =>
            c.consumerName === consumerName
              ? {...c, status: 'Delivered', nextRetryIn: undefined, errorMessage: undefined}
              : c,
          ),
        };
      }),
    );
    logAuditEvent({
      module: 'Integration',
      action: 'update',
      entityType: 'EventConsumer',
      entityId: consumerName,
      campus: 'TENANT',
      summaryEn: `Retried all failed events for consumer ${consumerName} (${count} events)`,
      summaryAm: `ለተቀባይ ${consumerName} ሁሉም ያልተሳኩ ክስተቶች ተሞክረዋል`,
    });
    toast.add({severity: 'success', summary: t('cep.events.retryAllToast', {consumer: consumerName})});
  };

  const handleMarkResolved = (ev: IntegrationEventRecord) => {
    if (!canManage) return;
    if (resolveReason.trim().length < 5) {
      setResolveErr(t('cep.shared.deactivate.reasonRequired'));
      return;
    }
    setIntegrationEvents((prev) =>
      prev.map((item) =>
        item.id === ev.id
          ? {
              ...item,
              resolved: true,
              resolvedReason: resolveReason.trim(),
              consumers: item.consumers.map((c) =>
                c.status === 'Dead letter' ? {...c, status: 'Delivered'} : c,
              ),
            }
          : item,
      ),
    );
    logAuditEvent({
      module: 'Integration',
      action: 'update',
      entityType: 'DeadLetter',
      entityId: ev.correlationId,
      campus: ev.campus,
      summaryEn: `Marked dead-letter ${ev.correlationId} resolved: ${resolveReason.trim()}`,
      summaryAm: `ያልተሳካ ክስተት ${ev.correlationId} እንደተፈታ ተመዝግቧል`,
    });
    setResolveReason('');
    setResolveErr('');
    setSelectedEvent(null);
    toast.add({severity: 'info', summary: t('cep.events.resolvedToast')});
  };

  const handleConfirmReplay = () => {
    logAuditEvent({
      module: 'Integration',
      action: 'update',
      entityType: 'EventReplay',
      entityId: replayConsumer,
      campus: 'TENANT',
      summaryEn: `Replayed ${replayRange} events for consumer ${replayConsumer} (idempotent)`,
      summaryAm: `ለ${replayConsumer} የ${replayRange} ክስተቶች እንደገና ተላኩ`,
    });
    setReplayOpen(false);
    toast.add({
      severity: 'success',
      summary: t('cep.events.replayStartedToast', {consumer: replayConsumer}),
    });
  };

  const columns: ColumnDef<IntegrationEventRecord>[] = [
    {
      field: 'time',
      header: t('cep.audit.cols.time'),
      render: (r) => (
        <div className="text-xs">
          <p className="font-mono text-[var(--text-primary)]">{r.timeLabel}</p>
          <p className="text-[var(--text-muted)]">
            <EthDateDisplay date={r.ethDate} />
          </p>
        </div>
      ),
    },
    {
      field: 'type',
      header: t('cep.events.cols.eventType'),
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[var(--text-primary)]">{r.eventType}</p>
          <p className="text-[11px] font-mono text-[var(--text-muted)]">{r.correlationId}</p>
        </div>
      ),
    },
    {
      field: 'publisher',
      header: t('cep.events.cols.publisher'),
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Tag value={r.publisherModule} severity="secondary" />
          <Tag value={r.campus} severity="info" />
        </div>
      ),
    },
    {
      field: 'consumers',
      header: t('cep.events.cols.consumers'),
      render: (r) => (
        <div className="space-y-1.5">
          {r.consumers.map((c) => (
            <div key={c.consumerName} className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-mono text-[var(--text-primary)]">{c.consumerName}</span>
              <StatusTag
                status={
                  c.status === 'Delivered'
                    ? 'Healthy'
                    : c.status === 'Retrying'
                    ? 'Pending'
                    : 'Dead letter'
                }
              />
              {c.status === 'Retrying' && (
                <span className="text-[11px] text-[var(--status-warning-text)]">
                  (attempt {c.attempt} of {c.maxAttempts}, next in {c.nextRetryIn})
                </span>
              )}
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('cep.events.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.events.subtitle')}</p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              label={t('cep.events.retryAllConsumerBtn')}
              size="sm"
              variant="outlined"
              icon={<RefreshCw className="h-4 w-4" />}
              onClick={() => handleRetryAllForConsumer('fam.InvoiceOnStudentRegistered')}
            />
            <Button
              label={t('cep.events.replayRangeBtn')}
              size="sm"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setReplayOpen(true)}
            />
          </div>
        )}
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {/* Summary KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card>
          <p className="text-xs text-[var(--text-muted)]">{t('cep.events.tiles.waiting')}</p>
          <p className="text-2xl font-bold font-mono text-[var(--text-primary)] mt-1">
            {summary.waiting}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--text-muted)]">{t('cep.events.tiles.oldestLag')}</p>
          <p className="text-2xl font-bold font-mono text-[var(--status-warning-text)] mt-1 inline-flex items-center gap-1.5">
            <Clock className="h-5 w-5" />
            <span>{summary.oldestLag}</span>
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--text-muted)]">{t('cep.events.tiles.failedToday')}</p>
          <p className="text-2xl font-bold font-mono text-[var(--text-primary)] mt-1">
            {summary.failedToday}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--text-muted)]">{t('cep.events.tiles.deadLetters')}</p>
          <p className="text-2xl font-bold font-mono text-[var(--status-danger-text)] mt-1 inline-flex items-center gap-1.5">
            <AlertTriangle className="h-5 w-5" />
            <span>{summary.deadLetters}</span>
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--text-muted)]">{t('cep.events.tiles.consumersHealthy')}</p>
          <p className="text-2xl font-bold font-mono text-[var(--status-success-text)] mt-1 inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-5 w-5" />
            <span>{summary.healthyConsumers}</span>
          </p>
        </Card>
      </div>

      {/* 24h Backlog Chart by Event Type */}
      <Card title={t('cep.events.backlogChartTitle')}>
        <div className="space-y-3">
          {backlogByType.map(([evType, stats]) => (
            <div key={evType} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-[var(--text-primary)]">{evType}</span>
                <span className="font-mono text-[var(--text-secondary)]">
                  {stats.total} events ({stats.failed} attention)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden flex">
                <div
                  className="bg-[var(--brand-primary)] h-full"
                  style={{width: `${((stats.total - stats.failed) / Math.max(1, integrationEvents.length)) * 100}%`}}
                />
                {stats.failed > 0 && (
                  <div
                    className="bg-[var(--status-danger-text)] h-full"
                    style={{width: `${(stats.failed / Math.max(1, integrationEvents.length)) * 100}%`}}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Events List */}
      <Card title={t('cep.events.eventLogTitle')}>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <InputText
                id="events-search"
                size="sm"
                value={search}
                onChange={setSearch}
                placeholder={t('cep.events.searchPlaceholder')}
                leadingIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-full sm:w-44">
              <Select<string>
                id="events-status-filter"
                ariaLabel={t('common.status')}
                size="sm"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  {label: t('cep.shared.list.statusAll'), value: 'all'},
                  {label: t('cep.status.deadLetter'), value: 'dead'},
                  {label: t('cep.events.retryingFilter'), value: 'retrying'},
                  {label: t('cep.events.deliveredFilter'), value: 'delivered'},
                ]}
              />
            </div>
          </div>

          <DataTable
            value={filteredEvents}
            columns={columns}
            rowKey={(r) => r.id}
            onRowClick={setSelectedEvent}
            emptyState={
              <EmptyState
                onAction={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
              />
            }
            mobileCardRender={(r) => (
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {r.eventType}
                  </span>
                  <StatusTag
                    status={
                      r.consumers.some((c) => c.status === 'Dead letter')
                        ? 'Dead letter'
                        : r.consumers.some((c) => c.status === 'Retrying')
                        ? 'Pending'
                        : 'Healthy'
                    }
                  />
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  {r.timeLabel} · {r.campus} · {r.correlationId}
                </p>
              </div>
            )}
          />
        </div>
      </Card>

      {/* Dead-Letter / Event Detail Drawer */}
      <Drawer
        visible={Boolean(selectedEvent)}
        onHide={() => setSelectedEvent(null)}
        position="right"
        closeLabel={t('common.close')}
        header={
          selectedEvent ? (
            <span className="inline-flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--brand-primary-text)]" />
              <span className="font-mono text-sm truncate">{selectedEvent.eventType}</span>
            </span>
          ) : (
            ''
          )
        }
      >
        {selectedEvent && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag value={selectedEvent.campus} severity="info" />
              <span className="font-mono text-xs text-[var(--text-muted)]">
                {selectedEvent.correlationId}
              </span>
            </div>

            {/* Consumers & Error Messages */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('cep.events.cols.consumers')}
              </h4>
              {selectedEvent.consumers.map((c) => (
                <div
                  key={c.consumerName}
                  className="p-3 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {c.consumerName}
                    </span>
                    <StatusTag
                      status={
                        c.status === 'Delivered'
                          ? 'Healthy'
                          : c.status === 'Retrying'
                          ? 'Pending'
                          : 'Dead letter'
                      }
                    />
                  </div>
                  {c.errorMessage && (
                    <p className="text-[var(--status-danger-text)] font-medium">
                      {c.errorMessage}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Masked Payload Preview */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>{t('cep.events.payloadPreviewTitle')}</span>
              </h4>
              <pre className="p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] font-mono text-xs overflow-x-auto">
                {JSON.stringify(selectedEvent.payloadPreview, null, 2)}
              </pre>
            </div>

            {/* Attempt History */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('cep.events.attemptHistoryTitle')}
              </h4>
              <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                {selectedEvent.attemptsLog.map((att) => (
                  <div key={att.attempt} className="p-2.5 text-xs space-y-0.5">
                    <div className="flex justify-between">
                      <span className="font-semibold">Attempt #{att.attempt} · {att.outcome}</span>
                      <span className="text-[var(--text-muted)]">{att.timestamp}</span>
                    </div>
                    <p className="text-[var(--text-secondary)]">{att.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions (hidden for Auditor) */}
            {canManage &&
              selectedEvent.consumers.some((c) => c.status !== 'Delivered') && (
                <div className="space-y-3 pt-3 border-t border-[var(--surface-border)]">
                  <Button
                    label={t('cep.events.retryEventBtn')}
                    icon={<RefreshCw className="h-4 w-4" />}
                    fluid
                    onClick={() => handleRetrySingle(selectedEvent)}
                  />
                  <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
                    <InputText
                      id="resolve-reason"
                      label={t('cep.events.resolveReasonLabel')}
                      value={resolveReason}
                      onChange={(v) => {
                        setResolveReason(v);
                        setResolveErr('');
                      }}
                      invalid={Boolean(resolveErr)}
                      errorText={resolveErr}
                      placeholder="e.g. Grade 9 Bole fee structure created manually"
                    />
                    <Button
                      label={t('cep.events.markResolvedBtn')}
                      variant="outlined"
                      severity="secondary"
                      fluid
                      onClick={() => handleMarkResolved(selectedEvent)}
                    />
                  </div>
                </div>
              )}
          </div>
        )}
      </Drawer>

      {/* Replay Time Range Confirmation Dialog */}
      <Dialog
        visible={replayOpen}
        onHide={() => setReplayOpen(false)}
        header={t('cep.events.replayRangeBtn')}
        footer={
          <>
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={() => setReplayOpen(false)}
            />
            <Button label={t('cep.events.confirmReplayBtn')} onClick={handleConfirmReplay} />
          </>
        }
      >
        <div className="space-y-4">
          <Message severity="info">{t('cep.events.idempotentNotice')}</Message>
          <Select<string>
            id="replay-consumer"
            label={t('cep.events.cols.consumers')}
            value={replayConsumer}
            onChange={setReplayConsumer}
            options={[
              {label: 'fam.InvoiceOnStudentRegistered', value: 'fam.InvoiceOnStudentRegistered'},
              {label: 'notif.AbsenceSmsDispatcher', value: 'notif.AbsenceSmsDispatcher'},
              {label: 'sec.AccountProvisioner', value: 'sec.AccountProvisioner'},
            ]}
          />
          <Select<string>
            id="replay-range"
            label={t('cep.events.timeRangeLabel')}
            value={replayRange}
            onChange={setReplayRange}
            options={[
              {label: 'Last 1 hour', value: 'Last 1 hour'},
              {label: 'Last 24 hours', value: 'Last 24 hours'},
              {label: 'Since Tikimt 1, 2019', value: 'Since Tikimt 1, 2019'},
            ]}
          />
        </div>
      </Dialog>
    </div>
  );
};
