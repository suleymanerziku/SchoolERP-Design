import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  Play,
  Square,
} from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  Drawer,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {AdminDetailShell, StatusTag} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {
  BackgroundJobRecord,
  CampusCode,
  JobRunRecord,
} from '../../types/admin';

interface JobDetailViewProps {
  jobId: string;
  onBack: () => void;
}

export const JobDetailView: React.FC<JobDetailViewProps> = ({jobId, onBack}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    jobs,
    setJobs,
    allowedCampuses,
    auditEvents,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const job = jobs.find((j) => j.id === jobId);

  const [preset, setPreset] = useState<BackgroundJobRecord['schedulePreset']>(
    job?.schedulePreset ?? 'Every day',
  );
  const [schedTime, setSchedTime] = useState(job?.scheduleTime ?? '02:00');
  const [showAdvancedCron, setShowAdvancedCron] = useState(false);

  // Run now dialog & live batch progress
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [runCampus, setRunCampus] = useState<CampusCode | 'TENANT'>('MAIN');
  const [runParamNote, setRunParamNote] = useState('dryRun=false');
  const [runningBatch, setRunningBatch] = useState<{
    campus: CampusCode | 'TENANT';
    progress: number;
    processed: number;
    total: number;
  } | null>(null);

  // Selected run detail drawer
  const [selectedRun, setSelectedRun] = useState<JobRunRecord | null>(null);

  useEffect(() => {
    if (!runningBatch || runningBatch.progress >= 100) return;
    const timer = window.setInterval(() => {
      setRunningBatch((prev) => {
        if (!prev || prev.progress >= 100) return prev;
        const nextProg = Math.min(100, prev.progress + 25);
        const nextProc = Math.round((nextProg / 100) * prev.total);
        return {...prev, progress: nextProg, processed: nextProc};
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [runningBatch?.progress]);

  useEffect(() => {
    if (!runningBatch || runningBatch.progress < 100 || !job) return;
    const completedRun: JobRunRecord = {
      id: `jr-manual-${Date.now()}`,
      startedLabel: 'Tikimt 5, 2019 · Just now',
      durationLabel: '3s',
      status: 'Active',
      processedCount: runningBatch.total,
      failedCount: 0,
      triggeredBy: 'Manual',
      campus: runningBatch.campus,
      errors: [],
    };
    setJobs((all) =>
      all.map((j) =>
        j.id === job.id
          ? {
              ...j,
              lastRunStatus: 'Healthy',
              lastRunDuration: '3s',
              lastRunAgoEn: 'Just now',
              lastRunAgoAm: 'አሁን',
              consecutiveFailures: 0,
              runs: [completedRun, ...j.runs],
            }
          : j,
      ),
    );
    logAuditEvent({
      module: 'Jobs',
      action: 'update',
      entityType: 'BackgroundJobRun',
      entityId: job.id,
      campus: runningBatch.campus,
      summaryEn: `Manual run of "${job.nameEn}" completed (${runningBatch.total} items)`,
      summaryAm: `የ"${job.nameAm}" በእጅ ማስኬድ ተጠናቋል`,
    });
    toast.add({severity: 'success', summary: t('cep.jobs.runCompletedToast')});
    setRunningBatch(null);
  }, [runningBatch, job, setJobs, logAuditEvent, toast, t]);

  const jobAudit = useMemo(
    () => auditEvents.filter((e) => e.module === 'Jobs' && e.entityId === job?.id),
    [auditEvents, job?.id],
  );

  if (!job) {
    return (
      <Card title={t('cep.jobs.notFound')}>
        <Button label={t('cep.jobs.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const hasAccess = hasPermission('cep.jobs.read');
  const canManage = hasPermission('cep.jobs.manage') && !isReadOnly && !isOffline;

  const handleSaveSchedule = () => {
    if (!canManage) return;
    const wordsEn = `${preset} ${schedTime}`;
    const cron =
      preset === 'Every 5 minutes'
        ? '*/5 * * * *'
        : preset === 'Every hour'
        ? `0 * * * *`
        : preset === 'Every Monday'
        ? `0 ${Number(schedTime.split(':')[0] || 8)} * * 1`
        : `0 ${Number(schedTime.split(':')[0] || 2)} * * *`;

    setJobs((prev) =>
      prev.map((j) =>
        j.id === job.id
          ? {
              ...j,
              schedulePreset: preset,
              scheduleTime: schedTime,
              scheduleWordsEn: wordsEn,
              scheduleWordsAm: wordsEn,
              cronExpression: cron,
            }
          : j,
      ),
    );
    logAuditEvent({
      module: 'Jobs',
      action: 'update',
      entityType: 'BackgroundJob',
      entityId: job.id,
      campus: 'TENANT',
      summaryEn: `Updated schedule for ${job.nameEn} to "${wordsEn}"`,
      summaryAm: `የ${job.nameAm} መርሐግብር ወደ "${wordsEn}" ተዘምኗል`,
      diffs: [{field: 'schedule', oldValue: job.scheduleWordsEn, newValue: wordsEn}],
    });
    toast.add({severity: 'success', summary: t('cep.jobs.scheduleSavedToast')});
  };

  const handleToggleCampus = (campus: CampusCode) => {
    if (!canManage) return;
    const exists = job.enabledCampuses.includes(campus);
    const next = exists
      ? job.enabledCampuses.filter((c) => c !== campus)
      : [...job.enabledCampuses, campus];
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? {...j, enabledCampuses: next} : j)),
    );
    logAuditEvent({
      module: 'Jobs',
      action: 'update',
      entityType: 'BackgroundJob',
      entityId: job.id,
      campus,
      summaryEn: `${exists ? 'Disabled' : 'Enabled'} job "${job.nameEn}" for ${campus}`,
      summaryAm: `ሥራ "${job.nameAm}" በ${campus} ${exists ? 'ተሰናክሏል' : 'ነቅቷል'}`,
    });
  };

  const handleStartManualRun = () => {
    setRunDialogOpen(false);
    setRunningBatch({
      campus: runCampus,
      progress: 25,
      processed: 12,
      total: 48,
    });
    toast.add({severity: 'info', summary: t('cep.jobs.runStartedToast')});
  };

  const handleDownloadErrors = (run: JobRunRecord) => {
    logAuditEvent({
      module: 'Jobs',
      action: 'export',
      entityType: 'JobRunErrors',
      entityId: job.id,
      campus: run.campus,
      summaryEn: `Downloaded ${run.errors.length} error rows for run ${run.id}`,
      summaryAm: `ለሥራ ${run.id} የስህተት ዝርዝር CSV ወርዷል`,
    });
    toast.add({
      severity: 'info',
      summary: t('cep.shared.exportRecordedToast', {format: 'CSV'}),
    });
  };

  return (
    <>
      <AdminDetailShell
        title={locale === 'am' ? job.nameAm : job.nameEn}
        subtitle={locale === 'am' ? job.descAm : job.descEn}
        code={job.ownerModule}
        status={job.lastRunStatus}
        backLabel={t('cep.jobs.backToList')}
        onBack={onBack}
        hasAccess={hasAccess}
        auditEvents={jobAudit}
        topBanner={
          job.consecutiveFailures >= 3 ? (
            <Message severity="danger" icon={<AlertTriangle className="h-4 w-4 shrink-0" />}>
              {t('cep.jobs.consecutiveFailBanner', {
                job: locale === 'am' ? job.nameAm : job.nameEn,
                count: job.consecutiveFailures,
              })}
            </Message>
          ) : undefined
        }
        facts={[
          {label: t('cep.jobs.cols.schedule'), value: locale === 'am' ? job.scheduleWordsAm : job.scheduleWordsEn},
          {label: t('cep.jobs.cols.lastRun'), value: `${job.lastRunDuration} (${job.lastRunAgoEn})`},
          {label: t('cep.jobs.cols.nextRun'), value: locale === 'am' ? job.nextRunAm : job.nextRunEn},
        ]}
        actions={
          canManage ? (
            <Button
              label={t('cep.jobs.runNowBtn')}
              icon={<Play className="h-4 w-4" />}
              disabled={Boolean(runningBatch)}
              onClick={() => setRunDialogOpen(true)}
            />
          ) : undefined
        }
        tabs={[
          {
            value: 'overview',
            label: t('cep.jobs.tabs.overview'),
            content: (
              <div className="space-y-5">
                {runningBatch && (
                  <div className="p-4 rounded-[var(--radius-md)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {t('cep.jobs.runningBatchTitle', {
                          campus: runningBatch.campus,
                          processed: runningBatch.processed,
                          total: runningBatch.total,
                        })}
                      </span>
                      <Button
                        label={t('common.cancel')}
                        size="sm"
                        severity="danger"
                        variant="outlined"
                        icon={<Square className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setRunningBatch(null);
                          toast.add({severity: 'warn', summary: t('cep.jobs.runCancelledToast')});
                        }}
                      />
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--surface-card)] overflow-hidden border border-[var(--surface-border)]">
                      <div
                        className="h-full bg-[var(--brand-primary)] transition-all"
                        style={{width: `${runningBatch.progress}%`}}
                      />
                    </div>
                  </div>
                )}

                {/* Schedule Editor */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t('cep.jobs.scheduleEditorTitle')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <Select<BackgroundJobRecord['schedulePreset']>
                      id="job-sched-preset"
                      label={t('cep.jobs.presetLabel')}
                      value={preset}
                      disabled={!canManage}
                      onChange={setPreset}
                      options={[
                        {label: 'Every 5 minutes', value: 'Every 5 minutes'},
                        {label: 'Every hour', value: 'Every hour'},
                        {label: 'Every day', value: 'Every day'},
                        {label: 'Every Monday', value: 'Every Monday'},
                        {label: 'Monthly 1st', value: 'Monthly 1st'},
                      ]}
                    />
                    <InputText
                      id="job-sched-time"
                      label={t('cep.jobs.timeLabel')}
                      value={schedTime}
                      disabled={!canManage}
                      onChange={setSchedTime}
                    />
                    {canManage && (
                      <Button label={t('cep.jobs.saveScheduleBtn')} onClick={handleSaveSchedule} />
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedCron((p) => !p)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {showAdvancedCron ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      <span>{t('cep.jobs.advancedCronLabel')}</span>
                    </button>
                    {showAdvancedCron && (
                      <p className="mt-1.5 font-mono text-xs px-3 py-2 rounded bg-[var(--surface-subtle)] border border-[var(--surface-border)] inline-block">
                        {job.cronExpression}
                      </p>
                    )}
                  </div>
                </div>

                {/* Enable/Disable per Campus */}
                <div className="space-y-2 pt-3 border-t border-[var(--surface-border)]">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t('cep.jobs.campusEnablementTitle')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {allowedCampuses.map((c) => {
                      const active = job.enabledCampuses.includes(c);
                      return (
                        <label
                          key={c}
                          className={`min-h-[42px] px-3 py-2 rounded-[var(--radius-md)] border text-xs font-medium inline-flex items-center gap-2 ${
                            canManage ? 'cursor-pointer' : 'cursor-default opacity-80'
                          } ${
                            active
                              ? 'bg-[var(--brand-primary-soft)] border-[var(--brand-primary-border)] text-[var(--brand-primary-text)]'
                              : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            disabled={!canManage}
                            onChange={() => handleToggleCampus(c)}
                            className="accent-[var(--brand-primary)] h-4 w-4"
                          />
                          <span>{c}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Parameters */}
                <div className="space-y-2 pt-3 border-t border-[var(--surface-border)]">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t('cep.jobs.parametersTitle')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Object.entries(job.parameters).map(([k, v]) => (
                      <div
                        key={k}
                        className="p-2.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] flex justify-between text-xs font-mono"
                      >
                        <span className="text-[var(--text-muted)]">{k}</span>
                        <span className="font-semibold text-[var(--text-primary)]">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ),
          },
          {
            value: 'runs',
            label: `${t('cep.jobs.tabs.runHistory')} (${job.runs.length})`,
            content:
              job.runs.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                  {t('cep.jobs.noRunsRecorded')}
                </p>
              ) : (
                <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  {job.runs.map((run) => (
                    <div
                      key={run.id}
                      onClick={() => setSelectedRun(run)}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm hover:bg-[var(--surface-subtle)]/50 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusTag status={run.status} />
                          <span className="font-medium text-[var(--text-primary)]">
                            {run.startedLabel}
                          </span>
                          <Tag value={run.triggeredBy} severity="secondary" />
                          <Tag value={run.campus} severity="info" />
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {t('cep.jobs.runCountsSummary', {
                            processed: run.processedCount,
                            failed: run.failedCount,
                            duration: run.durationLabel,
                          })}
                        </p>
                      </div>
                      <Button
                        label={t('cep.jobs.viewRunBtn')}
                        size="sm"
                        variant="text"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRun(run);
                        }}
                      />
                    </div>
                  ))}
                </div>
              ),
          },
        ]}
      />

      {/* Run Now Dialog */}
      <Dialog
        visible={runDialogOpen}
        onHide={() => setRunDialogOpen(false)}
        header={t('cep.jobs.runNowBtn')}
        footer={
          <>
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={() => setRunDialogOpen(false)}
            />
            <Button
              label={t('cep.jobs.startRunBtn')}
              icon={<Play className="h-4 w-4" />}
              onClick={handleStartManualRun}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Select<CampusCode | 'TENANT'>
            id="run-campus"
            label={t('campuses.label')}
            value={runCampus}
            onChange={setRunCampus}
            options={[
              {label: t('campuses.all'), value: 'TENANT'},
              ...allowedCampuses.map((c) => ({label: c, value: c})),
            ]}
          />
          <InputText
            id="run-params"
            label={t('cep.jobs.parametersTitle')}
            value={runParamNote}
            onChange={setRunParamNote}
          />
        </div>
      </Dialog>

      {/* Run Detail Drawer */}
      <Drawer
        visible={Boolean(selectedRun)}
        onHide={() => setSelectedRun(null)}
        position="right"
        closeLabel={t('common.close')}
        header={selectedRun ? `${t('cep.jobs.runDetailTitle')} · ${selectedRun.startedLabel}` : ''}
      >
        {selectedRun && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusTag status={selectedRun.status} />
              <Tag value={selectedRun.triggeredBy} severity="secondary" />
              <Tag value={selectedRun.campus} severity="info" />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>{t('cep.jobs.progressLabel')}</span>
                <span className="font-mono">
                  {selectedRun.processedCount} processed · {selectedRun.failedCount} failed
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className={`h-full ${
                    selectedRun.failedCount > 0
                      ? 'bg-[var(--status-danger-text)]'
                      : 'bg-[var(--status-success-text)]'
                  }`}
                  style={{width: '100%'}}
                />
              </div>
            </div>

            {selectedRun.errors.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[var(--status-danger-text)]">
                    {t('cep.jobs.itemErrorsTitle')} ({selectedRun.errors.length})
                  </h4>
                  <Button
                    label={t('cep.jobs.downloadErrorsBtn')}
                    size="sm"
                    variant="outlined"
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => handleDownloadErrors(selectedRun)}
                  />
                </div>
                <div className="divide-y divide-[var(--surface-border)] border border-[var(--status-danger-border)] rounded-[var(--radius-md)]">
                  {selectedRun.errors.map((err) => (
                    <div key={err.id} className="p-3 text-xs space-y-1">
                      <p className="font-mono font-semibold text-[var(--text-primary)]">
                        {err.recordRef}
                      </p>
                      <p className="text-[var(--status-danger-text)]">{err.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <Message severity="success">{t('cep.jobs.zeroErrorsMsg')}</Message>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
};
