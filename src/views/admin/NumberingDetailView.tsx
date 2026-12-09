import React, {useMemo, useState} from 'react';
import {AlertTriangle, Edit3, FastForward, Hash, Plus} from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  EthDateDisplay,
  InputText,
  Message,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminDetailShell,
  AdminFormDrawer,
  DiffViewer,
  VersionBadge,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {CampusCode} from '../../types/admin';
import {formatNumberSample} from './NumberingView';

interface NumberingDetailViewProps {
  seqId: string;
  onBack: () => void;
}

const TOKENS = ['{campus}', '{year}', '{fiscalYear}', '{month}', '{seq:6}'];

export const NumberingDetailView: React.FC<NumberingDetailViewProps> = ({
  seqId,
  onBack,
}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    numbering,
    setNumbering,
    activeRole,
    auditEvents,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const seq = numbering.find((s) => s.id === seqId);

  // Pattern editor drawer state
  const [patternOpen, setPatternOpen] = useState(false);
  const [draftPattern, setDraftPattern] = useState(seq?.pattern ?? '');
  const [draftCalendar, setDraftCalendar] = useState<'Ethiopian' | 'Gregorian'>(
    seq?.yearCalendar ?? 'Ethiopian',
  );

  // Jump forward dialog state
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpCampus, setJumpCampus] = useState<CampusCode | 'TENANT'>(
    seq?.counters[0]?.campus ?? 'MAIN',
  );
  const [jumpTargetNum, setJumpTargetNum] = useState('');
  const [jumpReason, setJumpReason] = useState('');
  const [jumpMfaCode, setJumpMfaCode] = useState('');
  const [jumpNumErr, setJumpNumErr] = useState('');
  const [jumpReasonErr, setJumpReasonErr] = useState('');
  const [jumpMfaErr, setJumpMfaErr] = useState('');

  const seqAudit = useMemo(
    () =>
      auditEvents.filter(
        (e) =>
          (e.entityType === 'NumberingSequence' || e.entityType === 'NumberingJump') &&
          e.entityId === seq?.key,
      ),
    [auditEvents, seq?.key],
  );

  const patternValidationErr = useMemo(() => {
    if (!seq) return '';
    if (!draftPattern.trim()) return t('cep.numbering.validationRequired');
    if (draftPattern.length > 30) return t('cep.numbering.validationMaxLen');
    if (!/\{seq(?::\d+)?\}/.test(draftPattern)) return t('cep.numbering.validationSeqRequired');
    if (seq.resets === 'Academic year' && !draftPattern.includes('{year}')) {
      return t('cep.numbering.validationYearRequired');
    }
    return '';
  }, [draftPattern, seq, t]);

  if (!seq) {
    return (
      <Card title={t('cep.numbering.notFound')}>
        <Button label={t('cep.numbering.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const hasAccess = hasPermission('cep.numbering.read');
  const canManage = hasPermission('cep.numbering.manage') && !isReadOnly && !isOffline;

  const openPatternDrawer = () => {
    setDraftPattern(seq.pattern);
    setDraftCalendar(seq.yearCalendar);
    setPatternOpen(true);
  };

  const handleSavePattern = () => {
    if (patternValidationErr) return;
    const nextVer = seq.version + 1;
    const oldPattern = seq.pattern;

    setNumbering((prev) =>
      prev.map((item) =>
        item.id === seq.id
          ? {
              ...item,
              pattern: draftPattern,
              yearCalendar: draftCalendar,
              version: nextVer,
              history: [
                {
                  id: `nh-${Date.now()}`,
                  version: nextVer,
                  oldPattern,
                  newPattern: draftPattern,
                  changedByEn: activeRole === 'principal' ? 'Dr. Dawit Tesfaye' : 'Bereket Tadesse',
                  changedByAm: activeRole === 'principal' ? 'ዶ/ር ዳዊት ተስፋዬ' : 'በረከት ታደሰ',
                  appliesFrom: {year: 2019, month: 2, day: 5},
                },
                ...item.history,
              ],
            }
          : item,
      ),
    );

    logAuditEvent({
      module: 'Numbering',
      action: 'update',
      entityType: 'NumberingSequence',
      entityId: seq.key,
      campus: 'TENANT',
      summaryEn: `Updated numbering pattern for ${seq.docTypeEn} to v${nextVer}: ${draftPattern}`,
      summaryAm: `የ${seq.docTypeAm} ቅርጸት ወደ v${nextVer} ተዘምኗል`,
      diffs: [
        {field: 'pattern', oldValue: oldPattern, newValue: draftPattern},
        {field: 'yearCalendar', oldValue: seq.yearCalendar, newValue: draftCalendar},
      ],
    });

    setPatternOpen(false);
    toast.add({severity: 'success', summary: t('cep.numbering.patternSavedToast', {version: nextVer})});
  };

  const selectedCounter =
    seq.counters.find((c) => c.campus === jumpCampus) ?? seq.counters[0];

  const openJumpDialog = (campus?: CampusCode | 'TENANT') => {
    const target = campus
      ? seq.counters.find((c) => c.campus === campus) ?? seq.counters[0]
      : seq.counters[0];
    setJumpCampus(target.campus);
    setJumpTargetNum(String(target.nextNumber + 10));
    setJumpReason('');
    setJumpMfaCode('');
    setJumpNumErr('');
    setJumpReasonErr('');
    setJumpMfaErr('');
    setJumpOpen(true);
  };

  const handleConfirmJump = () => {
    const parsed = Number(jumpTargetNum);
    let valid = true;
    if (Number.isNaN(parsed) || !Number.isInteger(parsed) || parsed <= selectedCounter.nextNumber) {
      setJumpNumErr(
        t('cep.numbering.jumpMinError', {current: selectedCounter.nextNumber}),
      );
      valid = false;
    }
    if (jumpReason.trim().length < 5) {
      setJumpReasonErr(t('cep.shared.deactivate.reasonRequired'));
      valid = false;
    }
    if (!/^\d{6}$/.test(jumpMfaCode.trim())) {
      setJumpMfaErr(t('cep.shared.mfa.invalidCode'));
      valid = false;
    }
    if (!valid) return;

    const fromNum = selectedCounter.nextNumber;
    setNumbering((prev) =>
      prev.map((item) =>
        item.id === seq.id
          ? {
              ...item,
              counters: item.counters.map((c) =>
                c.campus === selectedCounter.campus ? {...c, nextNumber: parsed} : c,
              ),
              jumpLogs: [
                {
                  id: `jmp-${Date.now()}`,
                  campus: selectedCounter.campus,
                  fromNumber: fromNum,
                  toNumber: parsed,
                  reason: jumpReason.trim(),
                  byEn: activeRole === 'principal' ? 'Dr. Dawit Tesfaye' : 'Bereket Tadesse',
                  byAm: activeRole === 'principal' ? 'ዶ/ር ዳዊት ተስፋዬ' : 'በረከት ታደሰ',
                  atEthDate: {year: 2019, month: 2, day: 5},
                },
                ...item.jumpLogs,
              ],
            }
          : item,
      ),
    );

    logAuditEvent({
      module: 'Numbering',
      action: 'update',
      entityType: 'NumberingJump',
      entityId: seq.key,
      campus: selectedCounter.campus,
      summaryEn: `Jumped ${seq.docTypeEn} (${selectedCounter.campus}) next number ${fromNum} → ${parsed}: ${jumpReason.trim()}`,
      summaryAm: `የ${seq.docTypeAm} ቀጣይ ቁጥር ከ${fromNum} ወደ ${parsed} ተሸጋግሯል`,
      diffs: [
        {field: 'nextNumber', oldValue: String(fromNum), newValue: String(parsed)},
        {field: 'reason', oldValue: '—', newValue: jumpReason.trim()},
      ],
    });

    setJumpOpen(false);
    toast.add({severity: 'success', summary: t('cep.numbering.jumpSavedToast')});
  };

  return (
    <>
      <AdminDetailShell
        title={locale === 'am' ? seq.docTypeAm : seq.docTypeEn}
        subtitle={seq.pattern}
        code={`${seq.key} · v${seq.version}`}
        status={seq.status}
        backLabel={t('cep.numbering.backToList')}
        onBack={onBack}
        hasAccess={hasAccess}
        auditEvents={seqAudit}
        facts={[
          {label: t('cep.numbering.cols.scope'), value: seq.scope},
          {label: t('cep.numbering.cols.resets'), value: seq.resets},
          {label: t('cep.numbering.cols.mode'), value: seq.mode},
          {label: t('cep.numbering.cols.version'), value: <VersionBadge version={seq.version} />},
        ]}
        actions={
          canManage ? (
            <>
              <Button
                label={`${t('cep.numbering.jumpForwardBtn')} 🔐`}
                variant="outlined"
                icon={<FastForward className="h-4 w-4" />}
                onClick={() => openJumpDialog()}
              />
              <Button
                label={t('cep.numbering.editPatternBtn')}
                icon={<Edit3 className="h-4 w-4" />}
                onClick={openPatternDrawer}
              />
            </>
          ) : undefined
        }
        tabs={[
          {
            value: 'counters',
            label: t('cep.numbering.tabs.counters'),
            content: (
              <div className="space-y-4">
                <Message severity="info">
                  {t('cep.numbering.existingUnchangedNotice')}
                </Message>
                <div className="space-y-3">
                  {seq.counters.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag value={c.campus === 'TENANT' ? 'Whole school' : c.campus} severity="info" />
                          <Tag value={c.periodLabel} severity="secondary" />
                          <span className="text-xs text-[var(--text-muted)]">
                            {t('cep.numbering.issuedByModule')}: <strong>{c.issuedByModule}</strong>
                          </span>
                        </div>
                        {canManage && (
                          <Button
                            label={`${t('cep.numbering.jumpForwardBtn')} 🔐`}
                            size="sm"
                            variant="outlined"
                            onClick={() => openJumpDialog(c.campus)}
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[var(--surface-subtle)]/70 p-3 rounded-[var(--radius-sm)]">
                        <div>
                          <span className="text-[var(--text-muted)] block">{t('cep.numbering.lastIssued')}</span>
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {c.lastIssuedFormatted}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">{t('cep.numbering.lastIssuedAt')}</span>
                          <span className="text-[var(--text-primary)]">{c.lastIssuedAt}</span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">{t('cep.numbering.nextSequence')}</span>
                          <span className="font-mono font-bold text-[var(--brand-primary-text)]">
                            #{c.nextNumber} ({formatNumberSample(seq.pattern, c.campus, c.nextNumber, seq.yearCalendar)})
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ),
          },
          {
            value: 'jumps',
            label: `${t('cep.numbering.tabs.jumpLogs')} (${seq.jumpLogs.length})`,
            content:
              seq.jumpLogs.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                  {t('cep.numbering.noJumpLogs')}
                </p>
              ) : (
                <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                  {seq.jumpLogs.map((j) => (
                    <div key={j.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag value={j.campus} severity="warn" />
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {j.fromNumber} → {j.toNumber}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">{j.reason}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {locale === 'am' ? j.byAm : j.byEn}
                        </p>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] shrink-0">
                        <EthDateDisplay date={j.atEthDate} inlineSecondary />
                      </div>
                    </div>
                  ))}
                </div>
              ),
          },
          {
            value: 'history',
            label: `${t('cep.numbering.tabs.patternHistory')} (${seq.history.length})`,
            content:
              seq.history.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                  {t('cep.settings.noHistory')}
                </p>
              ) : (
                <div className="space-y-3">
                  {seq.history.map((h) => (
                    <div key={h.id} className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                      <div className="flex items-center justify-between">
                        <VersionBadge version={h.version} />
                        <span className="text-xs text-[var(--text-muted)]">
                          {locale === 'am' ? h.changedByAm : h.changedByEn} · <EthDateDisplay date={h.appliesFrom} />
                        </span>
                      </div>
                      <DiffViewer
                        diffs={[{field: 'pattern', oldValue: h.oldPattern, newValue: h.newPattern}]}
                      />
                    </div>
                  ))}
                </div>
              ),
          },
        ]}
      />

      {/* Pattern Editor Drawer */}
      <AdminFormDrawer
        visible={patternOpen}
        onHide={() => setPatternOpen(false)}
        title={`${t('cep.numbering.patternEditorTitle')} · ${locale === 'am' ? seq.docTypeAm : seq.docTypeEn}`}
        isDirty={draftPattern !== seq.pattern || draftCalendar !== seq.yearCalendar}
        versionNumber={seq.version}
        submitLabel={t('cep.numbering.saveNewVersion')}
        submitDisabled={Boolean(patternValidationErr)}
        onSubmit={handleSavePattern}
      >
        <div className="space-y-4">
          <Message severity="info">{t('cep.numbering.existingUnchangedNotice')}</Message>

          {/* Token insertion chips */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)] block">
              {t('cep.numbering.insertTokenLabel')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TOKENS.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setDraftPattern((prev) => `${prev}${tok}`)}
                  className="min-h-[34px] px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] font-mono text-xs inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>{tok}</span>
                </button>
              ))}
            </div>
          </div>

          <InputText
            id="numbering-pattern-input"
            label={t('cep.numbering.cols.pattern')}
            value={draftPattern}
            onChange={setDraftPattern}
            invalid={Boolean(patternValidationErr)}
            errorText={patternValidationErr}
            helperText={`${draftPattern.length} / 30`}
            required
          />

          <Select<'Ethiopian' | 'Gregorian'>
            id="numbering-year-cal"
            label={t('cep.numbering.yearCalendarLabel')}
            value={draftCalendar}
            onChange={setDraftCalendar}
            options={[
              {label: t('cep.numbering.ethiopianYearOption'), value: 'Ethiopian'},
              {label: t('cep.numbering.gregorianYearOption'), value: 'Gregorian'},
            ]}
          />

          {/* Live Preview Next 3 Numbers Per Campus */}
          <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] space-y-3">
            <p className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <Hash className="h-3.5 w-3.5 text-[var(--brand-primary-text)]" />
              <span>{t('cep.numbering.livePreviewTitle')}</span>
            </p>
            {seq.counters.map((c) => (
              <div key={c.id} className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {c.campus === 'TENANT' ? 'Whole school' : c.campus}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 1, 2].map((offset) => (
                    <span
                      key={offset}
                      className="px-2 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--surface-border)] font-mono text-xs text-[var(--text-primary)]"
                    >
                      {formatNumberSample(draftPattern || '—', c.campus, c.nextNumber + offset, draftCalendar)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </AdminFormDrawer>

      {/* Jump Forward 🔐 Dialog */}
      <Dialog
        visible={jumpOpen}
        onHide={() => setJumpOpen(false)}
        header={
          <span className="inline-flex items-center gap-2 text-[var(--status-warning-text)]">
            <AlertTriangle className="h-5 w-5" />
            <span>{t('cep.numbering.jumpDialogTitle')} 🔐</span>
          </span>
        }
        footer={
          <>
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={() => setJumpOpen(false)}
            />
            <Button
              label={`${t('cep.numbering.confirmJumpBtn')} 🔐`}
              severity="warn"
              onClick={handleConfirmJump}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Message severity="warn">{t('cep.numbering.jumpWarning')}</Message>

          {seq.counters.length > 1 && (
            <Select<CampusCode | 'TENANT'>
              id="jump-campus-select"
              label={t('campuses.label')}
              value={jumpCampus}
              onChange={(val) => {
                setJumpCampus(val);
                const c = seq.counters.find((x) => x.campus === val);
                if (c) setJumpTargetNum(String(c.nextNumber + 10));
                setJumpNumErr('');
              }}
              options={seq.counters.map((c) => ({label: c.campus, value: c.campus}))}
            />
          )}

          <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-xs flex justify-between">
            <span className="text-[var(--text-muted)]">{t('cep.numbering.currentNextLabel')}</span>
            <span className="font-mono font-bold text-[var(--text-primary)]">
              #{selectedCounter.nextNumber}
            </span>
          </div>

          <InputText
            id="jump-target-number"
            label={t('cep.numbering.newNextLabel')}
            inputMode="numeric"
            value={jumpTargetNum}
            onChange={(v) => {
              setJumpTargetNum(v.replace(/\D/g, ''));
              if (jumpNumErr) setJumpNumErr('');
            }}
            invalid={Boolean(jumpNumErr)}
            errorText={jumpNumErr}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="jump-reason" className="text-sm font-medium text-[var(--text-primary)]">
              {t('cep.shared.deactivate.reasonLabel')}
              <span className="text-[var(--status-danger-text)] ml-1">*</span>
            </label>
            <textarea
              id="jump-reason"
              rows={2}
              value={jumpReason}
              onChange={(e) => {
                setJumpReason(e.target.value);
                if (jumpReasonErr) setJumpReasonErr('');
              }}
              placeholder={t('cep.numbering.jumpReasonPlaceholder')}
              className={`w-full rounded-[var(--radius-md)] border p-2.5 text-sm bg-[var(--surface-card)] ${
                jumpReasonErr ? 'border-[var(--status-danger-text)]' : 'border-[var(--surface-border-strong)]'
              }`}
            />
            {jumpReasonErr && (
              <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
                {jumpReasonErr}
              </p>
            )}
          </div>

          <InputText
            id="jump-mfa-code"
            label={t('cep.shared.mfa.codeLabel')}
            placeholder="482910"
            maxLength={6}
            inputMode="numeric"
            value={jumpMfaCode}
            onChange={(val) => {
              setJumpMfaCode(val.replace(/\D/g, '').slice(0, 6));
              if (jumpMfaErr) setJumpMfaErr('');
            }}
            invalid={Boolean(jumpMfaErr)}
            errorText={jumpMfaErr}
            helperText={t('cep.shared.mfa.demoHint')}
            required
          />
        </div>
      </Dialog>
    </>
  );
};
