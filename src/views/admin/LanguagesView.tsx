import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Download,
  Languages,
  Search,
  Upload,
  WifiOff,
} from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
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
import {TranslationRow} from '../../types/admin';

export const LanguagesView: React.FC = () => {
  const {t} = useI18n();
  const toast = useToast();
  const {
    languages,
    setLanguages,
    translations,
    setTranslations,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [missingOnly, setMissingOnly] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);

  // Import CSV dialog
  const [importOpen, setImportOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState(
    'fam.invoice.waiverPending,የክፍያ ቅናሽ የርዕሰ መምህር ማጽደቅ ይጠብቃል,\nfam.receipt.issuedSummary,ደረሰኝ በብር (ETB) ወጥቷል,',
  );

  const hasAccess = hasPermission('cep.localization.read') || hasPermission('cep.localization.manage');
  const canManage = hasPermission('cep.localization.manage') && !isReadOnly && !isOffline;

  const filteredRows = useMemo(() => {
    return translations.filter((row) => {
      if (moduleFilter !== 'all' && row.module !== moduleFilter) return false;
      if (missingOnly && row.am.trim() !== '') return false;
      if (recentOnly && !row.changedRecently) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${row.key} ${row.module} ${row.en} ${row.am} ${row.om}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [translations, moduleFilter, missingOnly, recentOnly, search]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const handleToggleLanguage = (code: 'en' | 'am' | 'om') => {
    if (!canManage || code === 'en') return;
    setLanguages((prev) =>
      prev.map((l) => (l.code === code ? {...l, enabled: !l.enabled} : l)),
    );
    logAuditEvent({
      module: 'Localization',
      action: 'update',
      entityType: 'LanguagePack',
      entityId: code,
      campus: 'TENANT',
      summaryEn: `Toggled language pack "${code}" availability`,
      summaryAm: `የ"${code}" ቋንቋ ጥቅል ሁኔታ ተቀይሯል`,
    });
    toast.add({severity: 'success', summary: t('cep.languages.langToggledToast')});
  };

  const handleInlineEdit = (rowId: string, field: 'am' | 'om', value: string) => {
    if (!canManage) return;
    setTranslations((prev) =>
      prev.map((r) => (r.id === rowId ? {...r, [field]: value, changedRecently: true} : r)),
    );
  };

  const handleExportCsv = () => {
    logAuditEvent({
      module: 'Localization',
      action: 'export',
      entityType: 'Translations',
      entityId: `EXP-TR-${Date.now()}`,
      campus: 'TENANT',
      summaryEn: `Exported ${filteredRows.length} translation keys as CSV`,
      summaryAm: `${filteredRows.length} የትርጉም ቁልፎች በCSV ወጥተዋል`,
    });
    toast.add({
      severity: 'info',
      summary: t('cep.shared.exportRecordedToast', {format: 'CSV'}),
    });
  };

  const handleImportCsv = () => {
    const lines = importCsvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    let updated = 0;
    const updates = new Map<string, {am?: string; om?: string}>();
    for (const line of lines) {
      const [key, am, om] = line.split(',').map((s) => s.trim());
      if (key) {
        updates.set(key, {am, om});
      }
    }
    setTranslations((prev) =>
      prev.map((r) => {
        const hit = updates.get(r.key);
        if (!hit) return r;
        updated += 1;
        return {
          ...r,
          am: hit.am !== undefined && hit.am !== '' ? hit.am : r.am,
          om: hit.om !== undefined && hit.om !== '' ? hit.om : r.om,
          changedRecently: true,
        };
      }),
    );
    logAuditEvent({
      module: 'Localization',
      action: 'update',
      entityType: 'TranslationsImport',
      entityId: `IMP-TR-${Date.now()}`,
      campus: 'TENANT',
      summaryEn: `Imported CSV translation updates (${updated} keys matched)`,
      summaryAm: `የCSV ትርጉም ማሻሻያ ገብቷል (${updated} ቁልፎች)`,
    });
    setImportOpen(false);
    toast.add({
      severity: 'success',
      summary: t('cep.languages.importSuccessToast', {count: updated}),
    });
  };

  const isOverLength = (src: string, target: string) =>
    target.trim().length > 0 && target.trim().length > Math.ceil(src.length * 1.4);

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {t('cep.languages.title')}
            </h1>
            <Tag value={String(languages.length)} severity="secondary" rounded />
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.languages.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            label={t('cep.languages.exportCsvBtn')}
            size="sm"
            variant="outlined"
            severity="secondary"
            icon={<Download className="h-4 w-4" />}
            onClick={handleExportCsv}
          />
          {canManage && (
            <Button
              label={t('cep.languages.importCsvBtn')}
              size="sm"
              icon={<Upload className="h-4 w-4" />}
              onClick={() => setImportOpen(true)}
            />
          )}
        </div>
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {/* Language Pack Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {languages.map((lang) => (
          <Card key={lang.code}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      {lang.nameEn}
                    </h2>
                    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                      {lang.code}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{lang.nameNative}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {lang.isDefault && <Tag value={t('cep.languages.defaultFlag')} severity="info" />}
                  {lang.isSource && <Tag value={t('cep.languages.sourceFlag')} severity="secondary" />}
                  <StatusTag status={lang.enabled ? 'Active' : 'Inactive'} />
                </div>
              </div>

              {/* Overall Progress */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{t('cep.languages.overallCoverage')}</span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    {lang.overallCoverage}% · {lang.missingCount} {t('cep.languages.missingSuffix')}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--brand-primary)] transition-all"
                    style={{width: `${lang.overallCoverage}%`}}
                  />
                </div>
              </div>

              {/* Per-Module Coverage */}
              <div className="space-y-1.5 pt-2 border-t border-[var(--surface-border)]">
                {lang.moduleCoverage.map((mc) => (
                  <div key={mc.module} className="space-y-0.5">
                    <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                      <span>{mc.module}</span>
                      <span className="font-mono">{mc.percent}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className={`h-full ${
                          mc.percent >= 90
                            ? 'bg-[var(--status-success-text)]'
                            : mc.percent >= 70
                            ? 'bg-[var(--status-warning-text)]'
                            : 'bg-[var(--status-danger-text)]'
                        }`}
                        style={{width: `${mc.percent}%`}}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {!lang.isSource && canManage && (
                <div className="pt-2 border-t border-[var(--surface-border)] flex justify-end">
                  <Button
                    label={lang.enabled ? t('cep.languages.disableLangBtn') : t('cep.languages.enableLangBtn')}
                    size="sm"
                    variant="outlined"
                    severity={lang.enabled ? 'secondary' : 'success'}
                    onClick={() => handleToggleLanguage(lang.code)}
                  />
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Translation Editor */}
      <Card title={t('cep.languages.editorTitle')}>
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <InputText
                id="tr-search"
                size="sm"
                value={search}
                onChange={setSearch}
                placeholder={t('cep.languages.searchPlaceholder')}
                leadingIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <div className="w-full sm:w-44">
              <Select<string>
                id="tr-module-filter"
                ariaLabel={t('cep.languages.moduleCol')}
                size="sm"
                value={moduleFilter}
                onChange={setModuleFilter}
                options={[
                  {label: t('cep.audit.allModules'), value: 'all'},
                  {label: 'Platform', value: 'Platform'},
                  {label: 'Students', value: 'Students'},
                  {label: 'Finance', value: 'Finance'},
                  {label: 'HR & Payroll', value: 'HR & Payroll'},
                ]}
              />
            </div>

            <label className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={missingOnly}
                onChange={(e) => setMissingOnly(e.target.checked)}
                className="accent-[var(--brand-primary)] h-4 w-4"
              />
              <span>{t('cep.languages.missingOnly')}</span>
            </label>

            <label className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={recentOnly}
                onChange={(e) => setRecentOnly(e.target.checked)}
                className="accent-[var(--brand-primary)] h-4 w-4"
              />
              <span>{t('cep.languages.changedRecently')}</span>
            </label>
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            {t('cep.shared.exportAuditNote')} · {t('cep.languages.noMachineTranslationNote')}
          </p>

          {filteredRows.length === 0 ? (
            <EmptyState
              onAction={() => {
                setSearch('');
                setModuleFilter('all');
                setMissingOnly(false);
                setRecentOnly(false);
              }}
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-xs text-[var(--text-secondary)]">
                      <th className="px-3.5 py-3">{t('cep.languages.keyCol')}</th>
                      <th className="px-3.5 py-3">{t('cep.languages.moduleCol')}</th>
                      <th className="px-3.5 py-3">{t('cep.languages.englishCol')}</th>
                      <th className="px-3.5 py-3">{t('cep.languages.amharicCol')}</th>
                      <th className="px-3.5 py-3">{t('cep.languages.oromoCol')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--surface-border)]">
                    {filteredRows.map((row: TranslationRow) => {
                      const amTooLong = isOverLength(row.en, row.am);
                      const omTooLong = isOverLength(row.en, row.om);
                      return (
                        <tr key={row.id} className="align-top">
                          <td className="px-3.5 py-3 font-mono text-xs text-[var(--text-primary)]">
                            {row.key}
                          </td>
                          <td className="px-3.5 py-3">
                            <Tag value={row.module} severity="secondary" />
                          </td>
                          <td className="px-3.5 py-3 text-xs text-[var(--text-primary)] max-w-[220px]">
                            {row.en}
                          </td>
                          <td className="px-3.5 py-3 min-w-[220px] space-y-1">
                            {canManage ? (
                              <input
                                type="text"
                                aria-label={`${row.key} Amharic`}
                                value={row.am}
                                onChange={(e) => handleInlineEdit(row.id, 'am', e.target.value)}
                                placeholder={t('cep.languages.missingInputPlaceholder')}
                                className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] border text-xs bg-[var(--surface-card)] ${
                                  !row.am.trim()
                                    ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]/30'
                                    : 'border-[var(--surface-border-strong)]'
                                }`}
                              />
                            ) : (
                              <span className="text-xs text-[var(--text-primary)]">
                                {row.am || '—'}
                              </span>
                            )}
                            {amTooLong && (
                              <p className="text-[11px] text-[var(--status-warning-text)] inline-flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span>{t('cep.languages.lengthWarning')}</span>
                              </p>
                            )}
                          </td>
                          <td className="px-3.5 py-3 min-w-[200px] space-y-1">
                            {canManage ? (
                              <input
                                type="text"
                                aria-label={`${row.key} Afaan Oromo`}
                                value={row.om}
                                onChange={(e) => handleInlineEdit(row.id, 'om', e.target.value)}
                                placeholder={t('cep.languages.missingInputPlaceholder')}
                                className="w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--surface-border-strong)] text-xs bg-[var(--surface-card)]"
                              />
                            ) : (
                              <span className="text-xs text-[var(--text-muted)]">
                                {row.om || '—'}
                              </span>
                            )}
                            {omTooLong && (
                              <p className="text-[11px] text-[var(--status-warning-text)] inline-flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span>{t('cep.languages.lengthWarning')}</span>
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile 360px Cards */}
              <div className="md:hidden space-y-3">
                {filteredRows.map((row) => (
                  <div
                    key={row.id}
                    className="p-3 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                        {row.key}
                      </span>
                      <Tag value={row.module} severity="secondary" />
                    </div>
                    <p className="text-[var(--text-secondary)]">{row.en}</p>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-[var(--text-muted)] block">
                        {t('cep.languages.amharicCol')}
                      </label>
                      {canManage ? (
                        <input
                          type="text"
                          value={row.am}
                          onChange={(e) => handleInlineEdit(row.id, 'am', e.target.value)}
                          placeholder={t('cep.languages.missingInputPlaceholder')}
                          className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] border border-[var(--surface-border-strong)] text-xs"
                        />
                      ) : (
                        <p>{row.am || '—'}</p>
                      )}
                      {isOverLength(row.en, row.am) && (
                        <p className="text-[11px] text-[var(--status-warning-text)]">
                          {t('cep.languages.lengthWarning')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Import CSV Dialog */}
      <Dialog
        visible={importOpen}
        onHide={() => setImportOpen(false)}
        header={
          <span className="inline-flex items-center gap-2">
            <Languages className="h-5 w-5 text-[var(--brand-primary-text)]" />
            <span>{t('cep.languages.importCsvBtn')}</span>
          </span>
        }
        footer={
          <>
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={() => setImportOpen(false)}
            />
            <Button label={t('cep.languages.applyImportBtn')} onClick={handleImportCsv} />
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">{t('cep.languages.importHelp')}</p>
          <textarea
            rows={5}
            value={importCsvText}
            onChange={(e) => setImportCsvText(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] p-2.5 font-mono text-xs"
          />
        </div>
      </Dialog>
    </div>
  );
};
