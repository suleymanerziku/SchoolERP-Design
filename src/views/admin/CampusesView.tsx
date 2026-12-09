import React, {useMemo, useState} from 'react';
import {Building2, ChevronDown, ChevronRight, FolderTree, Lock, Plus} from 'lucide-react';
import {Button, Card, ColumnDef, InputText, Message, Tabs, Tag, useToast} from '../../components/prime';
import {AdminFormDrawer, AdminListShell, AdminStatusFilter, StatusTag} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {CampusCode, CampusRecord} from '../../types/admin';
import {EthDate} from '../../utils/ethiopianDate';

interface CampusesViewProps {
  onOpenDetail: (campusId: string) => void;
}

export const CampusesView: React.FC<CampusesViewProps> = ({onOpenDetail}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    campuses,
    setCampuses,
    users,
    setUsers,
    allowedCampuses,
    activeCampus,
    hasPermission,
    isReadOnly,
    logAuditEvent,
  } = useAdminState();

  const [tab, setTab] = useState('tree');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('active');
  const [showInactive, setShowInactive] = useState(false);
  const [expandedDivs, setExpandedDivs] = useState<string[]>(['div-k12', 'div-primary']);

  // Add Campus Drawer
  const [addOpen, setAddOpen] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameAm, setNewNameAm] = useState('');
  const [newSubCity, setNewSubCity] = useState('');
  const [newPhone, setNewPhone] = useState('+251 116 ');
  const [newLevels, setNewLevels] = useState<string[]>(['KG', 'Primary 1–8']);
  const [effectiveFrom, setEffectiveFrom] = useState<EthDate>({year: 2019, month: 2, day: 6});
  const [formErr, setFormErr] = useState('');

  const scopedCampuses = useMemo(() => {
    return campuses.filter((c) => {
      // Users only see campuses they are assigned to (unless inactive Kazanchis preview for admins)
      const inAllowed = allowedCampuses.includes(c.code) || (c.status === 'Inactive' && allowedCampuses.length > 1);
      if (!inAllowed) return false;
      if (activeCampus !== 'all' && c.status === 'Active' && c.code !== activeCampus) return false;
      if (!showInactive && c.status === 'Inactive') return false;
      if (statusFilter === 'active' && c.status !== 'Active') return false;
      if (statusFilter === 'inactive' && c.status !== 'Inactive') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.code} ${c.nameEn} ${c.nameAm} ${c.subCityWoredaEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [campuses, allowedCampuses, activeCampus, showInactive, statusFilter, search]);

  const divisions = useMemo(() => {
    const map = new Map<string, {id: string; nameEn: string; nameAm: string; items: CampusRecord[]}>();
    for (const c of campuses) {
      if (!allowedCampuses.includes(c.code) && !(c.status === 'Inactive' && allowedCampuses.length > 1)) continue;
      if (!showInactive && c.status === 'Inactive') continue;
      const existing = map.get(c.divisionId) ?? {
        id: c.divisionId,
        nameEn: c.divisionNameEn,
        nameAm: c.divisionNameAm,
        items: [],
      };
      existing.items.push(c);
      map.set(c.divisionId, existing);
    }
    return Array.from(map.values());
  }, [campuses, allowedCampuses, showInactive]);

  const canManage = hasPermission('cep.campuses.manage') && !isReadOnly;

  const handleCreateCampus = () => {
    if (!newCode.trim() || !newNameEn.trim() || !newNameAm.trim()) {
      setFormErr(t('cep.campuses.formRequiredError'));
      return;
    }
    const cleanCode = newCode.trim().toUpperCase().slice(0, 6) as CampusCode;
    const created: CampusRecord = {
      id: `camp-${Date.now()}`,
      code: cleanCode,
      divisionId: 'div-primary',
      divisionNameEn: 'Early Years & Primary Division',
      divisionNameAm: 'የቅድመ መደበኛ እና የመጀመሪያ ደረጃ ክፍል',
      nameEn: newNameEn.trim(),
      nameAm: newNameAm.trim(),
      levelsOffered: newLevels,
      regionEn: 'Addis Ababa',
      regionAm: 'አዲስ አበባ',
      subCityWoredaEn: newSubCity.trim() || 'Addis Ketema · Woreda 02',
      subCityWoredaAm: newSubCity.trim() || 'አዲስ ከተማ · ወረዳ 02',
      phone: newPhone.trim(),
      email: `${cleanCode.toLowerCase()}@selam.edu.et`,
      timezone: 'Africa/Addis_Ababa (EAT)',
      status: 'Active',
      calendarPref: 'Both',
      numberingPrefix: cleanCode,
      enabledLanguages: ['en', 'am'],
      brandColor: '#0f766e',
      brandLogoLabel: `SA-${cleanCode}`,
      activeModules: ['Platform Core', 'Academics'],
    };
    setCampuses((prev) => [...prev, created]);
    logAuditEvent({
      module: 'Administration',
      action: 'create',
      entityType: 'Campus',
      entityId: cleanCode,
      campus: cleanCode,
      summaryEn: `Created campus ${created.nameEn} (${cleanCode})`,
      summaryAm: `ካምፓስ ${created.nameAm} (${cleanCode}) ተፈጥሯል`,
      diffs: [{field: 'status', oldValue: '—', newValue: 'Active'}],
    });
    setAddOpen(false);
    setNewCode('');
    setNewNameEn('');
    setNewNameAm('');
    setFormErr('');
    toast.add({severity: 'success', summary: t('cep.campuses.createdToast')});
  };

  const columns: ColumnDef<CampusRecord>[] = [
    {
      field: 'code',
      header: t('cep.campuses.cols.code'),
      render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      field: 'nameEn',
      header: t('cep.campuses.cols.name'),
      render: (r) => (
        <div className={r.status === 'Inactive' ? 'opacity-55' : ''}>
          <p className="font-medium text-[var(--text-primary)]">{locale === 'am' ? r.nameAm : r.nameEn}</p>
          <p className="text-xs text-[var(--text-muted)]">{locale === 'am' ? r.nameEn : r.nameAm}</p>
        </div>
      ),
    },
    {
      field: 'levelsOffered',
      header: t('cep.campuses.cols.levels'),
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">{r.levelsOffered.join(' · ')}</span>
      ),
    },
    {
      field: 'subCityWoredaEn',
      header: t('cep.campuses.cols.address'),
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {locale === 'am' ? r.regionAm : r.regionEn} · {locale === 'am' ? r.subCityWoredaAm : r.subCityWoredaEn}
        </span>
      ),
    },
    {
      field: 'status',
      header: t('common.status'),
      render: (r) => <StatusTag status={r.status} />,
    },
  ];

  const matrixUsers = useMemo(
    () => users.filter((u) => u.personType === 'Employee' && u.status === 'Active').slice(0, 10),
    [users],
  );
  const matrixCampuses = campuses.filter((c) => c.status === 'Active' && allowedCampuses.includes(c.code));

  const toggleUserCampus = (userId: string, code: CampusCode) => {
    if (!canManage) return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const has = u.campuses.includes(code);
        const nextCampuses = has ? u.campuses.filter((c) => c !== code) : [...u.campuses, code];
        if (nextCampuses.length === 0) return u;
        const nextDefault = nextCampuses.includes(u.defaultCampus) ? u.defaultCampus : nextCampuses[0];
        return {...u, campuses: nextCampuses, defaultCampus: nextDefault};
      }),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('cep.campuses.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t('cep.campuses.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-[var(--brand-primary)] h-4 w-4"
            />
            <span>{t('cep.shared.list.showInactive')}</span>
          </label>
          {canManage && (
            <Button
              label={t('cep.campuses.addCampusBtn')}
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setAddOpen(true)}
            />
          )}
        </div>
      </div>

      <Card>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            {value: 'tree', label: t('cep.campuses.tabs.orgTree'), icon: <FolderTree className="h-4 w-4" />},
            {value: 'list', label: t('cep.campuses.tabs.list'), icon: <Building2 className="h-4 w-4" />},
            {value: 'matrix', label: t('cep.campuses.tabs.matrix')},
          ]}
        >
          {tab === 'tree' && (
            <div className="space-y-4">
              <Message severity="info" icon={<Lock className="h-4 w-4 shrink-0" />}>
                {t('cep.campuses.treeReadOnlyNote')}
              </Message>

              <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--surface-border)]">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[var(--brand-primary-text)]" />
                    <span className="font-bold text-[var(--text-primary)]">{t('app.brandName')}</span>
                    <Tag value="TENANT" severity="info" />
                  </div>
                </div>

                <div className="pl-3 md:pl-6 space-y-3">
                  {divisions.map((div) => {
                    const expanded = expandedDivs.includes(div.id);
                    return (
                      <div key={div.id} className="space-y-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDivs((prev) =>
                              prev.includes(div.id) ? prev.filter((x) => x !== div.id) : [...prev, div.id],
                            )
                          }
                          className="min-h-[40px] flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                        >
                          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          <span>{locale === 'am' ? div.nameAm : div.nameEn}</span>
                          <Tag value={String(div.items.length)} severity="secondary" rounded />
                        </button>

                        {expanded && (
                          <div className="pl-6 space-y-2">
                            {div.items.map((c) => (
                              <div
                                key={c.id}
                                onClick={() => onOpenDetail(c.id)}
                                className={`p-3 rounded-[var(--radius-md)] border border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-[var(--surface-subtle)]/50 ${
                                  c.status === 'Inactive' ? 'opacity-55 bg-[var(--surface-subtle)]/40' : ''
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                                      {c.code}
                                    </span>
                                    <span className="font-semibold text-sm text-[var(--text-primary)]">
                                      {locale === 'am' ? c.nameAm : c.nameEn}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                    {c.levelsOffered.join(' · ')} · {locale === 'am' ? c.subCityWoredaAm : c.subCityWoredaEn}
                                  </p>
                                </div>
                                <StatusTag status={c.status} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'list' && (
            <AdminListShell
              title={t('cep.campuses.tabs.list')}
              totalCount={campuses.length}
              filteredCount={scopedCampuses.length}
              searchValue={search}
              onSearchChange={setSearch}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              showInactive={showInactive}
              onToggleShowInactive={setShowInactive}
              hasAccess={hasPermission('cep.campuses.read')}
              canExport={hasPermission('cep.audit.export')}
              onExport={(fmt) => {
                logAuditEvent({
                  module: 'Administration',
                  action: 'export',
                  entityType: 'CampusList',
                  entityId: fmt,
                  summaryEn: `Exported campus list (${fmt})`,
                  summaryAm: `የካምፓሶች ዝርዝር በ${fmt} ወጥቷል`,
                });
                toast.add({severity: 'info', summary: t('cep.shared.exportRecordedToast', {format: fmt})});
              }}
              onResetFilters={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              columns={columns}
              rows={scopedCampuses}
              rowKey={(r) => r.id}
              onRowClick={(r) => onOpenDetail(r.id)}
              mobileCardRender={(row) => (
                <div className={`space-y-1.5 ${row.status === 'Inactive' ? 'opacity-55' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {locale === 'am' ? row.nameAm : row.nameEn}
                      </p>
                      <p className="text-xs font-mono text-[var(--text-muted)]">{row.code}</p>
                    </div>
                    <StatusTag status={row.status} />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{row.levelsOffered.join(' · ')}</p>
                </div>
              )}
            />
          )}

          {tab === 'matrix' && (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                {t('cep.campuses.matrixDesc')}
              </p>
              <div className="overflow-x-auto border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-xs text-[var(--text-secondary)]">
                      <th className="px-4 py-3">{t('cep.users.cols.name')}</th>
                      {matrixCampuses.map((c) => (
                        <th key={c.id} className="px-4 py-3 text-center">
                          {locale === 'am' ? c.nameAm : c.nameEn} ({c.code})
                        </th>
                      ))}
                      <th className="px-4 py-3">{t('cep.campuses.effectiveDates')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--surface-border)]">
                    {matrixUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {locale === 'am' ? u.nameAm : u.nameEn}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">{u.roles.join(', ')}</p>
                        </td>
                        {matrixCampuses.map((c) => {
                          const assigned = u.campuses.includes(c.code);
                          const isDefault = u.defaultCampus === c.code;
                          return (
                            <td key={c.id} className="px-4 py-3 text-center">
                              <div className="inline-flex items-center gap-3">
                                <label className="inline-flex items-center gap-1 text-xs cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={assigned}
                                    disabled={!canManage}
                                    onChange={() => toggleUserCampus(u.id, c.code)}
                                    className="accent-[var(--brand-primary)] h-4 w-4"
                                  />
                                  <span>{t('cep.campuses.assigned')}</span>
                                </label>
                                {assigned && (
                                  <label className="inline-flex items-center gap-1 text-xs cursor-pointer">
                                    <input
                                      type="radio"
                                      name={`default-${u.id}`}
                                      checked={isDefault}
                                      disabled={!canManage}
                                      onChange={() =>
                                        setUsers((prev) =>
                                          prev.map((x) => (x.id === u.id ? {...x, defaultCampus: c.code} : x)),
                                        )
                                      }
                                      className="accent-[var(--brand-primary)] h-4 w-4"
                                    />
                                    <span>{t('cep.campuses.defaultLabel')}</span>
                                  </label>
                                )}
                              </div>
                            </td>
                          );
                        })}
                        <td className="px-4 py-3 text-xs font-mono text-[var(--text-muted)]">
                          {u.campusValidFrom ?? '2026-09-12'} → {u.campusValidTo ?? 'Ongoing'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Tabs>
      </Card>

      <AdminFormDrawer
        visible={addOpen}
        onHide={() => setAddOpen(false)}
        title={t('cep.campuses.addCampusBtn')}
        isDirty={Boolean(newCode || newNameEn || newNameAm)}
        effectiveDate={effectiveFrom}
        onEffectiveDateChange={setEffectiveFrom}
        onSubmit={handleCreateCampus}
      >
        <div className="space-y-4">
          {formErr && <Message severity="danger">{formErr}</Message>}
          <InputText
            id="new-campus-code"
            label={t('cep.campuses.cols.code')}
            value={newCode}
            onChange={(v) => setNewCode(v.toUpperCase())}
            placeholder="e.g. PIASSA"
            required
          />
          <InputText
            id="new-campus-en"
            label={t('cep.campuses.fields.nameEn')}
            value={newNameEn}
            onChange={setNewNameEn}
            placeholder="e.g. Piassa Campus"
            required
          />
          <InputText
            id="new-campus-am"
            label={t('cep.campuses.fields.nameAm')}
            value={newNameAm}
            onChange={setNewNameAm}
            placeholder="ለምሳሌ ፒያሳ ካምፓስ"
            required
          />
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-[var(--text-primary)]">{t('cep.campuses.cols.levels')}</p>
            <div className="flex flex-wrap gap-2">
              {['KG', 'Primary 1–8', 'Secondary 9–12'].map((lvl) => (
                <label key={lvl} className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 border border-[var(--surface-border)] rounded-[var(--radius-md)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newLevels.includes(lvl)}
                    onChange={() =>
                      setNewLevels((prev) =>
                        prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl],
                      )
                    }
                    className="accent-[var(--brand-primary)]"
                  />
                  <span>{lvl}</span>
                </label>
              ))}
            </div>
          </div>
          <InputText
            id="new-campus-subcity"
            label={t('cep.campuses.cols.address')}
            value={newSubCity}
            onChange={setNewSubCity}
            placeholder="Arada Sub-City · Woreda 01"
          />
          <InputText
            id="new-campus-phone"
            label={t('cep.campuses.fields.phone')}
            value={newPhone}
            onChange={setNewPhone}
          />
        </div>
      </AdminFormDrawer>
    </div>
  );
};
