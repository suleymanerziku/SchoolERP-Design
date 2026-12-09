import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Lock,
  Plus,
  Search,
  WifiOff,
} from 'lucide-react';
import {
  Button,
  Card,
  DatePicker,
  EmptyState,
  EthDateDisplay,
  InputText,
  Message,
  NoPermissionState,
  Tag,
  useToast,
} from '../../components/prime';
import {
  AdminFormDrawer,
  ConfirmDeactivateDialog,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {LookupListType, LookupValueItem} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

export const ReferenceDataView: React.FC = () => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    lookups,
    setLookups,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [selectedListId, setSelectedListId] = useState(lookups[0]?.id ?? 'lk-rel');
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [dragId, setDragId] = useState<string | null>(null);

  // Add / Edit value drawer
  const [valDrawerOpen, setValDrawerOpen] = useState(false);
  const [editingVal, setEditingVal] = useState<LookupValueItem | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formLabelEn, setFormLabelEn] = useState('');
  const [formLabelAm, setFormLabelAm] = useState('');
  const [formValidFrom, setFormValidFrom] = useState<EthDate>({year: 2019, month: 2, day: 5});
  const [formErr, setFormErr] = useState('');

  // Deactivate confirm
  const [deactivateTarget, setDeactivateTarget] = useState<LookupValueItem | null>(null);

  const hasAccess = hasPermission('cep.lookups.read') || hasPermission('cep.lookups.manage');
  const canManage = hasPermission('cep.lookups.manage') && !isReadOnly && !isOffline;

  const groupedLists = useMemo(() => {
    const groups = new Map<LookupListType['module'], LookupListType[]>();
    for (const l of lookups) {
      const arr = groups.get(l.module) ?? [];
      arr.push(l);
      groups.set(l.module, arr);
    }
    return Array.from(groups.entries());
  }, [lookups]);

  const activeList = lookups.find((l) => l.id === selectedListId) ?? lookups[0];

  const visibleValues = useMemo(() => {
    if (!activeList) return [];
    return [...activeList.values]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((v) => {
        if (!showInactive && !v.active) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (!`${v.code} ${v.labelEn} ${v.labelAm}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
  }, [activeList, showInactive, search]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const moveItem = (itemId: string, dir: -1 | 1) => {
    if (!canManage || !activeList) return;
    const sorted = [...activeList.values].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((v) => v.id === itemId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
    const reindexed = sorted.map((v, i) => ({...v, sortOrder: i + 1}));

    setLookups((prev) =>
      prev.map((l) => (l.id === activeList.id ? {...l, values: reindexed} : l)),
    );
  };

  const handleDropReorder = (targetId: string) => {
    if (!canManage || !dragId || dragId === targetId || !activeList) return;
    const sorted = [...activeList.values].sort((a, b) => a.sortOrder - b.sortOrder);
    const fromIdx = sorted.findIndex((v) => v.id === dragId);
    const toIdx = sorted.findIndex((v) => v.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = sorted.splice(fromIdx, 1);
    sorted.splice(toIdx, 0, moved);
    const reindexed = sorted.map((v, i) => ({...v, sortOrder: i + 1}));
    setLookups((prev) =>
      prev.map((l) => (l.id === activeList.id ? {...l, values: reindexed} : l)),
    );
    setDragId(null);
  };

  const openAddDrawer = () => {
    setEditingVal(null);
    setFormCode('');
    setFormLabelEn('');
    setFormLabelAm('');
    setFormValidFrom({year: 2019, month: 2, day: 5});
    setFormErr('');
    setValDrawerOpen(true);
  };

  const openEditDrawer = (v: LookupValueItem) => {
    setEditingVal(v);
    setFormCode(v.code);
    setFormLabelEn(v.labelEn);
    setFormLabelAm(v.labelAm);
    setFormValidFrom(v.validFrom);
    setFormErr('');
    setValDrawerOpen(true);
  };

  const handleSaveValue = () => {
    const cleanCode = formCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!cleanCode || !formLabelEn.trim() || !formLabelAm.trim()) {
      setFormErr(t('cep.lookups.requiredError'));
      return;
    }

    if (editingVal) {
      setLookups((prev) =>
        prev.map((l) =>
          l.id === activeList.id
            ? {
                ...l,
                values: l.values.map((v) =>
                  v.id === editingVal.id
                    ? {
                        ...v,
                        code: activeList.isSystem ? v.code : cleanCode,
                        labelEn: formLabelEn.trim(),
                        labelAm: formLabelAm.trim(),
                        validFrom: formValidFrom,
                      }
                    : v,
                ),
              }
            : l,
        ),
      );
      logAuditEvent({
        module: 'ReferenceData',
        action: 'update',
        entityType: 'LookupValue',
        entityId: editingVal.code,
        campus: 'TENANT',
        summaryEn: `Updated lookup value ${editingVal.code} in ${activeList.nameEn}`,
        summaryAm: `የማጣቀሻ እሴት ${editingVal.code} ተዘምኗል`,
      });
    } else {
      const newVal: LookupValueItem = {
        id: `lv-${Date.now()}`,
        code: cleanCode,
        labelEn: formLabelEn.trim(),
        labelAm: formLabelAm.trim(),
        sortOrder: activeList.values.length + 1,
        active: true,
        validFrom: formValidFrom,
        usedByCount: 0,
      };
      setLookups((prev) =>
        prev.map((l) => (l.id === activeList.id ? {...l, values: [...l.values, newVal]} : l)),
      );
      logAuditEvent({
        module: 'ReferenceData',
        action: 'create',
        entityType: 'LookupValue',
        entityId: newVal.code,
        campus: 'TENANT',
        summaryEn: `Added lookup value ${newVal.code} to ${activeList.nameEn}`,
        summaryAm: `አዲስ የማጣቀሻ እሴት ${newVal.code} ታክሏል`,
      });
    }

    setValDrawerOpen(false);
    toast.add({severity: 'success', summary: t('cep.lookups.savedToast')});
  };

  const handleDeactivate = (reason: string) => {
    if (!deactivateTarget) return;
    setLookups((prev) =>
      prev.map((l) =>
        l.id === activeList.id
          ? {
              ...l,
              values: l.values.map((v) =>
                v.id === deactivateTarget.id
                  ? {...v, active: false, deactivatedReason: reason}
                  : v,
              ),
            }
          : l,
      ),
    );
    logAuditEvent({
      module: 'ReferenceData',
      action: 'deactivate',
      entityType: 'LookupValue',
      entityId: deactivateTarget.code,
      campus: 'TENANT',
      summaryEn: `Deactivated lookup value ${deactivateTarget.code} (retained on ${deactivateTarget.usedByCount} records): ${reason}`,
      summaryAm: `የማጣቀሻ እሴት ${deactivateTarget.code} ቦዝኗል`,
    });
    setDeactivateTarget(null);
    toast.add({severity: 'warn', summary: t('cep.lookups.deactivatedToast')});
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('cep.lookups.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.lookups.subtitle')}</p>
        </div>

        {canManage && (
          <Button
            label={t('cep.lookups.addValueBtn')}
            icon={<Plus className="h-4 w-4" />}
            onClick={openAddDrawer}
          />
        )}
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Grouped List Types */}
        <div className="lg:col-span-4 min-w-0">
          <Card title={t('cep.lookups.listsTitle')}>
            <div className="space-y-4">
              {groupedLists.map(([modName, listItems]) => (
                <div key={modName} className="space-y-1">
                  <p className="px-2 text-xs font-semibold text-[var(--text-muted)]">{modName}</p>
                  {listItems.map((l) => {
                    const selected = l.id === activeList.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setSelectedListId(l.id)}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] font-semibold border border-[var(--brand-primary-border)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] border border-transparent'
                        }`}
                      >
                        <span className="truncate">{locale === 'am' ? l.nameAm : l.nameEn}</span>
                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          {l.isSystem && <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
                          <span className="text-xs font-mono text-[var(--text-muted)]">
                            {l.values.length}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Values Table */}
        <div className="lg:col-span-8 min-w-0">
          <Card>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base md:text-lg font-semibold text-[var(--text-primary)] leading-snug">
                  {locale === 'am' ? activeList.nameAm : activeList.nameEn}
                </h3>
                {activeList.isSystem && (
                  <Tag value={t('cep.lookups.systemListBadge')} severity="info" icon={<Lock className="h-3 w-3" />} />
                )}
              </div>
              {activeList.isSystem && (
                <Message severity="info">{t('cep.lookups.systemListNotice')}</Message>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="flex-1 min-w-0">
                  <InputText
                    id="lookup-search"
                    size="sm"
                    value={search}
                    onChange={setSearch}
                    placeholder={t('common.search')}
                    leadingIcon={<Search className="h-4 w-4" />}
                  />
                </div>
                <label className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInactive}
                    onChange={(e) => setShowInactive(e.target.checked)}
                    className="accent-[var(--brand-primary)] h-4 w-4"
                  />
                  <span>{t('cep.shared.list.showInactive')}</span>
                </label>
              </div>

              {visibleValues.length === 0 ? (
                <EmptyState onAction={() => setSearch('')} />
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-xs text-[var(--text-secondary)]">
                          <th className="px-3 py-3">{t('cep.lookups.cols.order')}</th>
                          <th className="px-3 py-3">{t('cep.lookups.cols.code')}</th>
                          <th className="px-3 py-3">{t('cep.lookups.cols.labelEn')}</th>
                          <th className="px-3 py-3">{t('cep.lookups.cols.labelAm')}</th>
                          <th className="px-3 py-3">{t('cep.lookups.cols.usedBy')}</th>
                          <th className="px-3 py-3">{t('common.status')}</th>
                          <th className="px-3 py-3 text-right">{t('common.actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--surface-border)]">
                        {visibleValues.map((v, idx) => (
                          <tr
                            key={v.id}
                            draggable={canManage}
                            onDragStart={() => setDragId(v.id)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropReorder(v.id)}
                            className={!v.active ? 'opacity-60 bg-[var(--surface-subtle)]/40' : undefined}
                          >
                            <td className="px-3 py-2.5">
                              <div className="inline-flex items-center gap-1">
                                <GripVertical className="h-4 w-4 text-[var(--text-muted)] cursor-grab" />
                                <span className="font-mono text-xs">{v.sortOrder}</span>
                                {canManage && (
                                  <div className="inline-flex">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => moveItem(v.id, -1)}
                                      aria-label="Move up"
                                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === visibleValues.length - 1}
                                      onClick={() => moveItem(v.id, 1)}
                                      aria-label="Move down"
                                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                              {v.code}
                            </td>
                            <td className="px-3 py-2.5 text-sm">{v.labelEn}</td>
                            <td className="px-3 py-2.5 text-sm">{v.labelAm}</td>
                            <td className="px-3 py-2.5 font-mono text-xs text-[var(--text-secondary)]">
                              {v.usedByCount}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusTag status={v.active ? 'Active' : 'Inactive'} />
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {canManage && (
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    label={t('cep.settings.editBtn')}
                                    size="sm"
                                    variant="text"
                                    onClick={() => openEditDrawer(v)}
                                  />
                                  {v.active && (
                                    <Button
                                      label={t('cep.lookups.deactivateBtn')}
                                      size="sm"
                                      variant="text"
                                      severity="danger"
                                      onClick={() => setDeactivateTarget(v)}
                                    />
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile 360px Cards */}
                  <div className="md:hidden space-y-2.5">
                    {visibleValues.map((v) => (
                      <div
                        key={v.id}
                        className={`p-3 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2 ${
                          !v.active ? 'opacity-60 bg-[var(--surface-subtle)]/40' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-[var(--text-primary)]">
                              {locale === 'am' ? v.labelAm : v.labelEn}
                            </p>
                            <p className="font-mono text-xs text-[var(--text-muted)]">
                              {v.code} · #{v.sortOrder} · Used by {v.usedByCount}
                            </p>
                          </div>
                          <StatusTag status={v.active ? 'Active' : 'Inactive'} />
                        </div>
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                          <span>
                            From: <EthDateDisplay date={v.validFrom} />
                          </span>
                          {canManage && (
                            <div className="flex items-center gap-1">
                              <Button
                                label={t('cep.settings.editBtn')}
                                size="sm"
                                variant="text"
                                onClick={() => openEditDrawer(v)}
                              />
                              {v.active && (
                                <Button
                                  label={t('cep.lookups.deactivateBtn')}
                                  size="sm"
                                  variant="text"
                                  severity="danger"
                                  onClick={() => setDeactivateTarget(v)}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Add / Edit Value Drawer */}
      <AdminFormDrawer
        visible={valDrawerOpen}
        onHide={() => setValDrawerOpen(false)}
        title={editingVal ? t('cep.lookups.editValueTitle') : t('cep.lookups.addValueBtn')}
        isDirty
        onSubmit={handleSaveValue}
      >
        <div className="space-y-4">
          {formErr && <Message severity="danger">{formErr}</Message>}
          <InputText
            id="lv-code"
            label={t('cep.lookups.cols.code')}
            value={formCode}
            onChange={setFormCode}
            disabled={Boolean(editingVal && activeList.isSystem)}
            helperText={
              editingVal && activeList.isSystem ? t('cep.lookups.codeLockedNote') : undefined
            }
            required
          />
          <InputText
            id="lv-en"
            label={t('cep.lookups.cols.labelEn')}
            value={formLabelEn}
            onChange={setFormLabelEn}
            required
          />
          <InputText
            id="lv-am"
            label={t('cep.lookups.cols.labelAm')}
            value={formLabelAm}
            onChange={setFormLabelAm}
            required
          />
          <DatePicker
            id="lv-valid-from"
            label={t('cep.roles.validFrom')}
            value={formValidFrom}
            onChange={setFormValidFrom}
          />
        </div>
      </AdminFormDrawer>

      {/* Deactivate Confirmation Dialog (never delete!) */}
      <ConfirmDeactivateDialog
        visible={Boolean(deactivateTarget)}
        onHide={() => setDeactivateTarget(null)}
        title={`${t('cep.lookups.deactivateBtn')}: ${deactivateTarget?.code ?? ''}`}
        warningText={t('cep.lookups.usedByWarning', {
          count: deactivateTarget?.usedByCount ?? 0,
        })}
        confirmLabel={t('cep.lookups.deactivateBtn')}
        requiresStepUp={false}
        onConfirm={handleDeactivate}
      />
    </div>
  );
};
