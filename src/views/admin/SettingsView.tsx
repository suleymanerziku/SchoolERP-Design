import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  ExternalLink,
  FileCode2,
  FolderOpen,
  Globe,
  History,
  Landmark,
  Lock,
  Bell,
  Palette,
  RotateCcw,
  Search,
  Shield,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  DatePicker,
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
import {
  AdminFormDrawer,
  DiffViewer,
  ScopeBadge,
  StatusTag,
  StepUpMfaDialog,
  VersionBadge,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {
  CampusCode,
  SettingGroupId,
  SettingItem,
  SettingValue,
  SettingVersionEntry,
} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

const TODAY_ETH: EthDate = {year: 2019, month: 2, day: 5};

function isFutureEthDate(d: EthDate): boolean {
  if (d.year !== TODAY_ETH.year) return d.year > TODAY_ETH.year;
  if (d.month !== TODAY_ETH.month) return d.month > TODAY_ETH.month;
  return d.day > TODAY_ETH.day;
}

function formatSettingVal(val: SettingValue): string {
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'boolean') return val ? 'Enabled' : 'Disabled';
  return String(val);
}

const GROUP_META: Array<{id: SettingGroupId; labelKey: string; icon: React.ReactNode; sensitive?: boolean}> = [
  {id: 'security', labelKey: 'cep.settings.groups.security', icon: <Shield className="h-4 w-4" />, sensitive: true},
  {id: 'localisation', labelKey: 'cep.settings.groups.localisation', icon: <Globe className="h-4 w-4" />},
  {id: 'files', labelKey: 'cep.settings.groups.files', icon: <FolderOpen className="h-4 w-4" />},
  {id: 'notifications', labelKey: 'cep.settings.groups.notifications', icon: <Bell className="h-4 w-4" />},
  {id: 'branding', labelKey: 'cep.settings.groups.branding', icon: <Palette className="h-4 w-4" />},
  {id: 'finance', labelKey: 'cep.settings.groups.finance', icon: <Landmark className="h-4 w-4" />},
];

export const SettingsView: React.FC = () => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    settings,
    setSettings,
    allowedCampuses,
    activeRole,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [selectedGroup, setSelectedGroup] = useState<SettingGroupId>('security');
  const [scopeCampus, setScopeCampus] = useState<'TENANT' | CampusCode>('TENANT');
  const [search, setSearch] = useState('');

  // Inline simple edit state
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineValue, setInlineValue] = useState<string | boolean>('');
  const [inlineDate, setInlineDate] = useState<EthDate>(TODAY_ETH);
  const [inlineErr, setInlineErr] = useState('');

  // Complex drawer edit state
  const [drawerItem, setDrawerItem] = useState<SettingItem | null>(null);
  const [drawerValue, setDrawerValue] = useState<SettingValue>('');
  const [drawerChipInput, setDrawerChipInput] = useState('');
  const [drawerQuietFrom, setDrawerQuietFrom] = useState('21:00');
  const [drawerQuietTo, setDrawerQuietTo] = useState('06:00');
  const [drawerDate, setDrawerDate] = useState<EthDate>(TODAY_ETH);
  const [drawerErr, setDrawerErr] = useState('');

  // History drawer state
  const [historyItem, setHistoryItem] = useState<SettingItem | null>(null);

  // Step-up MFA pending action
  const [mfaAction, setMfaAction] = useState<{label: string; run: () => void} | null>(null);

  const hasAccess = hasPermission('cep.settings.read');
  const canManage = hasPermission('cep.settings.manage') && !isReadOnly && !isOffline;

  const filteredSettings = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return settings.filter((item) => {
        const hay = `${item.key} ${item.labelEn} ${item.labelAm} ${item.helpEn} ${item.helpAm}`.toLowerCase();
        return hay.includes(q);
      });
    }
    return settings.filter((item) => item.group === selectedGroup);
  }, [settings, search, selectedGroup]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const resolveEffective = (item: SettingItem) => {
    if (scopeCampus !== 'TENANT' && item.campusOverrides[scopeCampus]) {
      const ov = item.campusOverrides[scopeCampus]!;
      return {
        value: ov.value,
        scope: scopeCampus as 'TENANT' | CampusCode,
        appliesFrom: ov.appliesFrom,
        version: ov.version,
        isOverride: true,
      };
    }
    return {
      value: item.tenantDefault,
      scope: 'TENANT' as const,
      appliesFrom: item.tenantAppliesFrom,
      version: item.tenantVersion,
      isOverride: false,
    };
  };

  const commitSettingUpdate = (
    item: SettingItem,
    nextVal: SettingValue,
    appliesFrom: EthDate,
  ) => {
    const targetScope: 'TENANT' | CampusCode =
      scopeCampus !== 'TENANT' && item.campusOverrideAllowed ? scopeCampus : 'TENANT';
    const currentEffective = resolveEffective(item);
    const future = isFutureEthDate(appliesFrom);
    const nextVersion = currentEffective.version + 1;

    const newHistoryEntry: SettingVersionEntry = {
      id: `sh-${Date.now()}`,
      version: nextVersion,
      scope: targetScope,
      oldValue: currentEffective.value,
      newValue: nextVal,
      changedByEn: activeRole === 'principal' ? 'Dr. Dawit Tesfaye' : 'Bereket Tadesse',
      changedByAm: activeRole === 'principal' ? 'ዶ/ር ዳዊት ተስፋዬ' : 'በረከት ታደሰ',
      changedAtLabel: 'Tikimt 5, 2019',
      appliesFrom,
      status: future ? 'Scheduled' : 'Active',
    };

    setSettings((prev) =>
      prev.map((s) => {
        if (s.id !== item.id) return s;
        if (future) {
          return {
            ...s,
            scheduledChange: {scope: targetScope, value: nextVal, appliesFrom, version: nextVersion},
            history: [newHistoryEntry, ...s.history],
          };
        }
        if (targetScope === 'TENANT') {
          return {
            ...s,
            tenantDefault: nextVal,
            tenantAppliesFrom: appliesFrom,
            tenantVersion: nextVersion,
            history: [newHistoryEntry, ...s.history.map((h) => (h.status === 'Active' ? {...h, status: 'Retired' as const} : h))],
          };
        }
        return {
          ...s,
          campusOverrides: {
            ...s.campusOverrides,
            [targetScope]: {value: nextVal, appliesFrom, version: nextVersion},
          },
          history: [newHistoryEntry, ...s.history],
        };
      }),
    );

    logAuditEvent({
      module: 'Settings',
      action: 'update',
      entityType: 'Setting',
      entityId: item.key,
      campus: targetScope,
      summaryEn: future
        ? `Scheduled ${item.key} → ${formatSettingVal(nextVal)} from ${appliesFrom.month}/${appliesFrom.day}/${appliesFrom.year}`
        : `Updated ${item.key} (${targetScope}) to ${formatSettingVal(nextVal)}`,
      summaryAm: future
        ? `የቅንብር ለውጥ ${item.labelAm} ታቅዷል`
        : `ቅንብር ${item.labelAm} ተዘምኗል`,
      diffs: [
        {
          field: item.key,
          oldValue: formatSettingVal(currentEffective.value),
          newValue: formatSettingVal(nextVal),
        },
      ],
    });

    setInlineEditId(null);
    setDrawerItem(null);
    toast.add({
      severity: future ? 'info' : 'success',
      summary: future ? t('cep.settings.scheduledToast') : t('cep.settings.savedToast'),
    });
  };

  const handleOpenEdit = (item: SettingItem) => {
    if (!canManage || item.control === 'readonlyLink') return;
    const eff = resolveEffective(item);
    const isComplex =
      item.control === 'multiselect' ||
      item.control === 'chips' ||
      item.control === 'quietHours' ||
      item.control === 'channelsOrder' ||
      item.control === 'logo';

    if (isComplex) {
      setInlineEditId(null);
      setDrawerItem(item);
      setDrawerValue(Array.isArray(eff.value) ? [...eff.value] : eff.value);
      setDrawerDate(TODAY_ETH);
      setDrawerErr('');
      setDrawerChipInput('');
      if (item.control === 'quietHours' && typeof eff.value === 'string') {
        const [f, tVal] = eff.value.split('–');
        setDrawerQuietFrom(f || '21:00');
        setDrawerQuietTo(tVal || '06:00');
      }
      return;
    }

    setDrawerItem(null);
    setInlineEditId(item.id);
    setInlineValue(typeof eff.value === 'boolean' ? eff.value : String(eff.value));
    setInlineDate(TODAY_ETH);
    setInlineErr('');
  };

  const handleSaveInline = (item: SettingItem) => {
    let finalVal: SettingValue = inlineValue;
    if (item.control === 'number') {
      const parsed = Number(inlineValue);
      if (
        Number.isNaN(parsed) ||
        !Number.isInteger(parsed) ||
        (item.min !== undefined && parsed < item.min) ||
        (item.max !== undefined && parsed > item.max)
      ) {
        setInlineErr(
          t('cep.settings.numberRangeError', {
            min: item.min ?? 0,
            max: item.max ?? 9999,
          }),
        );
        return;
      }
      finalVal = parsed;
    } else if (item.control === 'text') {
      const txt = String(inlineValue).trim();
      if (!txt) {
        setInlineErr(t('cep.settings.requiredError'));
        return;
      }
      if (item.maxLength && txt.length > item.maxLength) {
        setInlineErr(t('cep.settings.maxLengthError', {max: item.maxLength}));
        return;
      }
      finalVal = txt;
    } else if (item.control === 'color') {
      const hex = String(inlineValue).trim();
      if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
        setInlineErr(t('cep.settings.invalidColorError'));
        return;
      }
      finalVal = hex;
    }

    setInlineErr('');
    if (item.sensitive) {
      setMfaAction({
        label: locale === 'am' ? item.labelAm : item.labelEn,
        run: () => commitSettingUpdate(item, finalVal, inlineDate),
      });
    } else {
      commitSettingUpdate(item, finalVal, inlineDate);
    }
  };

  const handleSaveDrawer = () => {
    if (!drawerItem) return;
    let finalVal: SettingValue = drawerValue;
    if (drawerItem.control === 'quietHours') {
      finalVal = `${drawerQuietFrom}–${drawerQuietTo}`;
    } else if (drawerItem.control === 'multiselect' || drawerItem.control === 'chips') {
      if (!Array.isArray(drawerValue) || drawerValue.length === 0) {
        setDrawerErr(t('cep.settings.selectOneError'));
        return;
      }
      finalVal = drawerValue;
    }
    setDrawerErr('');
    if (drawerItem.sensitive) {
      const target = drawerItem;
      setMfaAction({
        label: locale === 'am' ? target.labelAm : target.labelEn,
        run: () => commitSettingUpdate(target, finalVal, drawerDate),
      });
    } else {
      commitSettingUpdate(drawerItem, finalVal, drawerDate);
    }
  };

  const handleResetOverride = (item: SettingItem) => {
    if (!canManage || scopeCampus === 'TENANT') return;
    const prevOverride = item.campusOverrides[scopeCampus];
    if (!prevOverride) return;

    const runReset = () => {
      setSettings((prev) =>
        prev.map((s) => {
          if (s.id !== item.id) return s;
          const nextOverrides = {...s.campusOverrides};
          delete nextOverrides[scopeCampus];
          return {...s, campusOverrides: nextOverrides};
        }),
      );
      logAuditEvent({
        module: 'Settings',
        action: 'update',
        entityType: 'Setting',
        entityId: item.key,
        campus: scopeCampus,
        summaryEn: `Reset ${item.key} override at ${scopeCampus} to tenant default`,
        summaryAm: `የ${item.labelAm} የካምፓስ ለውጥ ወደ ነባሪ ተመልሷል`,
        diffs: [
          {
            field: item.key,
            oldValue: formatSettingVal(prevOverride.value),
            newValue: formatSettingVal(item.tenantDefault),
          },
        ],
      });
      toast.add({severity: 'info', summary: t('cep.settings.resetToast')});
    };

    if (item.sensitive) {
      setMfaAction({
        label: `${t('cep.settings.resetToDefault')} (${item.key})`,
        run: runReset,
      });
    } else {
      runReset();
    }
  };

  const handleCancelScheduled = (item: SettingItem) => {
    if (!canManage || !item.scheduledChange) return;
    const sched = item.scheduledChange;
    const runCancel = () => {
      setSettings((prev) =>
        prev.map((s) =>
          s.id === item.id
            ? {
                ...s,
                scheduledChange: undefined,
                history: s.history.map((h) =>
                  h.version === sched.version && h.status === 'Scheduled'
                    ? {...h, status: 'Retired' as const}
                    : h,
                ),
              }
            : s,
        ),
      );
      setHistoryItem((prev) =>
        prev && prev.id === item.id
          ? {
              ...prev,
              scheduledChange: undefined,
              history: prev.history.map((h) =>
                h.version === sched.version && h.status === 'Scheduled'
                  ? {...h, status: 'Retired' as const}
                  : h,
              ),
            }
          : prev,
      );
      logAuditEvent({
        module: 'Settings',
        action: 'deactivate',
        entityType: 'SettingSchedule',
        entityId: item.key,
        campus: sched.scope,
        summaryEn: `Cancelled scheduled change for ${item.key}`,
        summaryAm: `ለ${item.labelAm} የታቀደ ለውጥ ተሰርዟል`,
      });
      toast.add({severity: 'warn', summary: t('cep.settings.scheduleCancelledToast')});
    };

    if (item.sensitive) {
      setMfaAction({
        label: t('cep.settings.cancelScheduled'),
        run: runCancel,
      });
    } else {
      runCancel();
    }
  };

  const scopeOptions: Array<{label: string; value: 'TENANT' | CampusCode}> = [
    {label: t('cep.shared.scope.tenantDefaultsOption'), value: 'TENANT'},
    ...allowedCampuses.map((c) => ({
      label: c === 'MAIN' ? t('campuses.main') : c === 'BOLE' ? t('campuses.bole') : c,
      value: c,
    })),
  ];

  const activeGroupMeta = GROUP_META.find((g) => g.id === selectedGroup)!;

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {t('cep.settings.title')}
            </h1>
            <Tag value={String(settings.length)} severity="secondary" rounded />
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.settings.subtitle')}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <div className="w-full sm:w-52">
            <Select<'TENANT' | CampusCode>
              id="settings-scope-select"
              ariaLabel={t('cep.settings.scopeLabel')}
              size="sm"
              value={scopeCampus}
              options={scopeOptions}
              onChange={(val) => {
                setScopeCampus(val);
                setInlineEditId(null);
              }}
            />
          </div>
          <div className="w-full sm:w-64">
            <InputText
              id="settings-search"
              size="sm"
              value={search}
              onChange={setSearch}
              placeholder={t('cep.settings.searchPlaceholder')}
              leadingIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Group Navigation */}
        <div className="lg:col-span-3">
          <Card>
            <nav aria-label={t('cep.settings.groupsNav')} className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {GROUP_META.map((grp) => {
                const count = settings.filter((s) => s.group === grp.id).length;
                const active = !search.trim() && selectedGroup === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedGroup(grp.id);
                      setInlineEditId(null);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer shrink-0 lg:shrink lg:w-full ${
                      active
                        ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] font-semibold border border-[var(--brand-primary-border)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      {grp.icon}
                      <span>{t(grp.labelKey)}</span>
                      {grp.sensitive && <span aria-hidden="true">🔐</span>}
                    </span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">{count}</span>
                  </button>
                );
              })}
            </nav>
          </Card>
        </div>

        {/* Right: Settings Panel */}
        <div className="lg:col-span-9 min-w-0">
          <Card
            title={
              search.trim()
                ? t('cep.settings.searchResultsTitle', {count: filteredSettings.length})
                : t(activeGroupMeta.labelKey)
            }
          >
            {scopeCampus !== 'TENANT' && (
              <div className="mb-4">
                <Message severity="info" icon={<Building2 className="h-4 w-4 shrink-0" />}>
                  {t('cep.settings.campusScopeNotice', {
                    campus: scopeCampus === 'MAIN' ? t('campuses.main') : scopeCampus === 'BOLE' ? t('campuses.bole') : scopeCampus,
                  })}
                </Message>
              </div>
            )}

            {filteredSettings.length === 0 ? (
              <EmptyState onAction={() => setSearch('')} />
            ) : (
              <div className="divide-y divide-[var(--surface-border)]">
                {filteredSettings.map((item) => {
                  const eff = resolveEffective(item);
                  const isEditing = inlineEditId === item.id;
                  const canOverrideThis = scopeCampus === 'TENANT' || item.campusOverrideAllowed;

                  return (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--text-primary)]">
                              {locale === 'am' ? item.labelAm : item.labelEn}
                            </span>
                            {item.sensitive && (
                              <Tag value="🔐" severity="warn" />
                            )}
                            <ScopeBadge scope={eff.scope} />
                            <VersionBadge version={eff.version} />
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {locale === 'am' ? item.helpAm : item.helpEn}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--text-muted)]">{item.key}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {item.control === 'readonlyLink' ? (
                            <Button
                              label={t('cep.settings.managedInFinance')}
                              size="sm"
                              variant="outlined"
                              severity="secondary"
                              icon={<ExternalLink className="h-3.5 w-3.5" />}
                              onClick={() =>
                                toast.add({
                                  severity: 'info',
                                  summary: t('cep.settings.financeManagedToast'),
                                })
                              }
                            />
                          ) : (
                            <>
                              {canManage && canOverrideThis && !isEditing && (
                                <Button
                                  label={t('cep.settings.editBtn')}
                                  size="sm"
                                  variant="outlined"
                                  onClick={() => handleOpenEdit(item)}
                                />
                              )}
                              {canManage && eff.isOverride && (
                                <Button
                                  label={t('cep.settings.resetToDefault')}
                                  size="sm"
                                  variant="text"
                                  severity="secondary"
                                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                                  onClick={() => handleResetOverride(item)}
                                />
                              )}
                            </>
                          )}
                          <Button
                            label={t('cep.settings.historyBtn')}
                            size="sm"
                            variant="text"
                            severity="secondary"
                            icon={<History className="h-3.5 w-3.5" />}
                            onClick={() => setHistoryItem(item)}
                          />
                        </div>
                      </div>

                      {/* Current Value Display + Previews */}
                      {!isEditing && (
                        <div className="bg-[var(--surface-subtle)]/70 border border-[var(--surface-border)] rounded-[var(--radius-md)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-1.5 min-w-0">
                            {item.control === 'color' ? (
                              <div className="flex flex-wrap items-center gap-3">
                                <span
                                  className="h-6 w-6 rounded-[var(--radius-sm)] border border-[var(--surface-border-strong)] shrink-0"
                                  style={{backgroundColor: String(eff.value)}}
                                />
                                <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                                  {String(eff.value)}
                                </span>
                                {/* Live preview of buttons, tags, sidebar */}
                                <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-[var(--surface-border)]">
                                  <span
                                    className="px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium text-white"
                                    style={{backgroundColor: String(eff.value)}}
                                  >
                                    {t('cep.settings.previewButton')}
                                  </span>
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                                    style={{
                                      color: String(eff.value),
                                      borderColor: String(eff.value),
                                    }}
                                  >
                                    {t('cep.settings.previewTag')}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--surface-border)] text-[11px]">
                                    <span
                                      className="h-2.5 w-1 rounded-full"
                                      style={{backgroundColor: String(eff.value)}}
                                    />
                                    <span>{t('cep.settings.previewSidebar')}</span>
                                  </span>
                                </div>
                              </div>
                            ) : item.control === 'logo' ? (
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="px-2.5 py-1.5 rounded bg-white border border-[var(--surface-border)] text-xs font-bold text-slate-900">
                                  {String(eff.value)} · Light
                                </div>
                                <div className="px-2.5 py-1.5 rounded bg-slate-900 text-xs font-bold text-white">
                                  {String(eff.value)} · Dark
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm font-medium text-[var(--text-primary)] break-words">
                                {formatSettingVal(eff.value)}
                              </p>
                            )}
                          </div>

                          <div className="text-xs text-[var(--text-muted)] shrink-0">
                            {t('cep.settings.appliesFrom')}: <EthDateDisplay date={eff.appliesFrom} />
                          </div>
                        </div>
                      )}

                      {/* Future Scheduled Change Indicator */}
                      {item.scheduledChange && (
                        <Message
                          severity="info"
                          action={
                            canManage ? (
                              <Button
                                label={t('cep.settings.cancelScheduled')}
                                size="sm"
                                variant="outlined"
                                onClick={() => handleCancelScheduled(item)}
                              />
                            ) : undefined
                          }
                        >
                          {t('cep.settings.scheduledBanner', {
                            value: formatSettingVal(item.scheduledChange.value),
                            date: `${item.scheduledChange.appliesFrom.month}/${item.scheduledChange.appliesFrom.day}/${item.scheduledChange.appliesFrom.year}`,
                          })}
                        </Message>
                      )}

                      {/* Scope override disabled note */}
                      {scopeCampus !== 'TENANT' && !item.campusOverrideAllowed && (
                        <p className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" />
                          <span>{t('cep.settings.tenantWideOnly')}</span>
                        </p>
                      )}

                      {/* Inline Simple Editor */}
                      {isEditing && (
                        <div className="p-3.5 rounded-[var(--radius-md)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/30 space-y-3">
                          {item.sensitive && item.impactNoteEn && (
                            <Message severity="warn">
                              {locale === 'am' ? item.impactNoteAm : item.impactNoteEn}
                            </Message>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              {item.control === 'toggle' ? (
                                <label className="min-h-[44px] flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(inlineValue)}
                                    onChange={(e) => setInlineValue(e.target.checked)}
                                    className="accent-[var(--brand-primary)] h-4 w-4"
                                  />
                                  <span>{locale === 'am' ? item.labelAm : item.labelEn}</span>
                                </label>
                              ) : item.control === 'select' && item.options ? (
                                <Select<string>
                                  id={`edit-${item.id}`}
                                  label={locale === 'am' ? item.labelAm : item.labelEn}
                                  value={String(inlineValue)}
                                  onChange={(v) => setInlineValue(v)}
                                  options={item.options.map((o) => ({
                                    value: o.value,
                                    label: locale === 'am' ? o.labelAm : o.labelEn,
                                  }))}
                                />
                              ) : item.control === 'color' ? (
                                <div className="space-y-1.5">
                                  <label htmlFor={`edit-${item.id}`} className="text-sm font-medium text-[var(--text-primary)] block">
                                    {locale === 'am' ? item.labelAm : item.labelEn}
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="color"
                                      value={/^#[0-9a-fA-F]{6}$/.test(String(inlineValue)) ? String(inlineValue) : '#0f766e'}
                                      onChange={(e) => {
                                        setInlineValue(e.target.value);
                                        setInlineErr('');
                                      }}
                                      className="h-11 w-14 rounded border border-[var(--surface-border-strong)] cursor-pointer bg-white"
                                    />
                                    <div className="flex-1">
                                      <InputText
                                        id={`edit-${item.id}`}
                                        value={String(inlineValue)}
                                        onChange={(v) => {
                                          setInlineValue(v);
                                          setInlineErr('');
                                        }}
                                        invalid={Boolean(inlineErr)}
                                        errorText={inlineErr}
                                      />
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <InputText
                                  id={`edit-${item.id}`}
                                  label={locale === 'am' ? item.labelAm : item.labelEn}
                                  inputMode={item.control === 'number' ? 'numeric' : undefined}
                                  value={String(inlineValue)}
                                  onChange={(v) => {
                                    setInlineValue(v);
                                    setInlineErr('');
                                  }}
                                  invalid={Boolean(inlineErr)}
                                  errorText={inlineErr}
                                />
                              )}
                            </div>

                            <DatePicker
                              id={`edit-date-${item.id}`}
                              label={t('cep.shared.form.changesApplyFrom')}
                              value={inlineDate}
                              onChange={setInlineDate}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Button
                              label={t('common.cancel')}
                              size="sm"
                              variant="outlined"
                              severity="secondary"
                              onClick={() => {
                                setInlineEditId(null);
                                setInlineErr('');
                              }}
                            />
                            <Button
                              label={item.sensitive ? `${t('common.save')} 🔐` : t('common.save')}
                              size="sm"
                              icon={<Check className="h-4 w-4" />}
                              onClick={() => handleSaveInline(item)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Complex Setting Edit Drawer */}
      <AdminFormDrawer
        visible={Boolean(drawerItem)}
        onHide={() => setDrawerItem(null)}
        title={drawerItem ? (locale === 'am' ? drawerItem.labelAm : drawerItem.labelEn) : ''}
        isDirty
        effectiveDate={drawerDate}
        onEffectiveDateChange={setDrawerDate}
        submitLabel={drawerItem?.sensitive ? `${t('common.save')} 🔐` : t('common.save')}
        onSubmit={handleSaveDrawer}
      >
        {drawerItem && (
          <div className="space-y-4">
            {drawerItem.sensitive && drawerItem.impactNoteEn && (
              <Message severity="warn">
                {locale === 'am' ? drawerItem.impactNoteAm : drawerItem.impactNoteEn}
              </Message>
            )}

            {drawerErr && <Message severity="danger">{drawerErr}</Message>}

            {drawerItem.control === 'multiselect' && drawerItem.options && (
              <div className="space-y-2">
                {drawerItem.options.map((opt) => {
                  const arr = Array.isArray(drawerValue) ? drawerValue : [];
                  const checked = arr.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex items-center gap-2.5 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setDrawerErr('');
                          setDrawerValue(
                            checked ? arr.filter((v) => v !== opt.value) : [...arr, opt.value],
                          );
                        }}
                        className="accent-[var(--brand-primary)] h-4 w-4"
                      />
                      <span>{locale === 'am' ? opt.labelAm : opt.labelEn}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {drawerItem.control === 'chips' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {(Array.isArray(drawerValue) ? drawerValue : []).map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--surface-border)] text-xs font-mono"
                    >
                      <span>{chip}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDrawerValue((drawerValue as string[]).filter((c) => c !== chip))
                        }
                        aria-label={`Remove ${chip}`}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger-text)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <InputText
                      id="chip-add-input"
                      label={t('cep.settings.addExtensionLabel')}
                      value={drawerChipInput}
                      onChange={setDrawerChipInput}
                      placeholder="e.g. webp"
                    />
                  </div>
                  <Button
                    label={t('cep.settings.addBtn')}
                    size="sm"
                    onClick={() => {
                      const clean = drawerChipInput.trim().toLowerCase().replace(/^\./, '');
                      if (!clean) return;
                      const arr = Array.isArray(drawerValue) ? drawerValue : [];
                      if (!arr.includes(clean)) setDrawerValue([...arr, clean]);
                      setDrawerChipInput('');
                    }}
                  />
                </div>
              </div>
            )}

            {drawerItem.control === 'quietHours' && (
              <div className="grid grid-cols-2 gap-3">
                <InputText
                  id="quiet-from"
                  label={t('cep.settings.quietFrom')}
                  value={drawerQuietFrom}
                  onChange={setDrawerQuietFrom}
                />
                <InputText
                  id="quiet-to"
                  label={t('cep.settings.quietTo')}
                  value={drawerQuietTo}
                  onChange={setDrawerQuietTo}
                />
              </div>
            )}

            {drawerItem.control === 'channelsOrder' && (
              <div className="space-y-2">
                {(Array.isArray(drawerValue) ? drawerValue : []).map((ch, idx, list) => (
                  <div
                    key={ch}
                    className="p-2.5 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-medium">
                      {idx + 1}. {ch}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        label=""
                        aria-label="Move up"
                        size="sm"
                        variant="text"
                        disabled={idx === 0}
                        icon={<ArrowUp className="h-4 w-4" />}
                        onClick={() => {
                          const next = [...list];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setDrawerValue(next);
                        }}
                      />
                      <Button
                        label=""
                        aria-label="Move down"
                        size="sm"
                        variant="text"
                        disabled={idx === list.length - 1}
                        icon={<ArrowDown className="h-4 w-4" />}
                        onClick={() => {
                          const next = [...list];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          setDrawerValue(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {drawerItem.control === 'logo' && (
              <div className="space-y-4">
                <InputText
                  id="logo-name-input"
                  label={t('cep.settings.logoAssetLabel')}
                  value={String(drawerValue)}
                  onChange={setDrawerValue}
                  leadingIcon={<FileCode2 className="h-4 w-4" />}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    label="Selam Crest (SVG)"
                    size="sm"
                    variant="outlined"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => setDrawerValue('Selam Crest (SVG)')}
                  />
                  <Button
                    label="Bole Campus Emblem (PNG)"
                    size="sm"
                    variant="outlined"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => setDrawerValue('Bole Campus Emblem (PNG)')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-[var(--radius-md)] bg-white border border-[var(--surface-border)] text-center">
                    <p className="text-[11px] text-slate-500 mb-1">Light Surface</p>
                    <p className="text-sm font-bold text-slate-900">{String(drawerValue)}</p>
                  </div>
                  <div className="p-4 rounded-[var(--radius-md)] bg-slate-900 text-center">
                    <p className="text-[11px] text-slate-400 mb-1">Dark Surface</p>
                    <p className="text-sm font-bold text-white">{String(drawerValue)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </AdminFormDrawer>

      {/* Version History Drawer */}
      <Drawer
        visible={Boolean(historyItem)}
        onHide={() => setHistoryItem(null)}
        position="right"
        closeLabel={t('common.close')}
        header={
          historyItem
            ? `${t('cep.settings.historyTitle')} · ${locale === 'am' ? historyItem.labelAm : historyItem.labelEn}`
            : ''
        }
      >
        {historyItem && (
          <div className="space-y-4">
            <p className="text-xs font-mono text-[var(--text-muted)]">{historyItem.key}</p>
            {historyItem.history.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                {t('cep.settings.noHistory')}
              </p>
            ) : (
              <div className="space-y-3">
                {historyItem.history.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <VersionBadge version={h.version} />
                        <ScopeBadge scope={h.scope} />
                        <StatusTag status={h.status === 'Scheduled' ? 'Pending' : h.status} />
                      </div>
                      {h.status === 'Scheduled' && canManage && (
                        <Button
                          label={t('cep.settings.cancelScheduled')}
                          size="sm"
                          variant="outlined"
                          severity="danger"
                          onClick={() => handleCancelScheduled(historyItem)}
                        />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {locale === 'am' ? h.changedByAm : h.changedByEn} · {h.changedAtLabel} ·{' '}
                      {t('cep.settings.appliesFrom')}: <EthDateDisplay date={h.appliesFrom} />
                    </p>
                    <DiffViewer
                      diffs={[
                        {
                          field: historyItem.key,
                          oldValue: formatSettingVal(h.oldValue),
                          newValue: formatSettingVal(h.newValue),
                        },
                      ]}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Step-up MFA Dialog */}
      <StepUpMfaDialog
        visible={Boolean(mfaAction)}
        onHide={() => setMfaAction(null)}
        actionLabel={mfaAction?.label ?? ''}
        onVerified={() => {
          const fn = mfaAction?.run;
          setMfaAction(null);
          fn?.();
        }}
      />
    </div>
  );
};
