import React, {useMemo, useState} from 'react';
import {Edit3, Lock, Palette, Settings, Users} from 'lucide-react';
import {Button, Card, InputText, Message, Select, Tag, useToast} from '../../components/prime';
import {
  AdminDetailShell,
  AdminFormDrawer,
  ConfirmDeactivateDialog,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {EthDate} from '../../utils/ethiopianDate';

interface CampusDetailViewProps {
  campusId: string;
  onBack: () => void;
}

export const CampusDetailView: React.FC<CampusDetailViewProps> = ({campusId, onBack}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {campuses, setCampuses, users, auditEvents, hasPermission, isReadOnly, logAuditEvent} =
    useAdminState();

  const campus = campuses.find((c) => c.id === campusId);

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editNameEn, setEditNameEn] = useState(campus?.nameEn ?? '');
  const [editNameAm, setEditNameAm] = useState(campus?.nameAm ?? '');
  const [editPhone, setEditPhone] = useState(campus?.phone ?? '');
  const [effectiveFrom, setEffectiveFrom] = useState<EthDate>({year: 2019, month: 2, day: 6});

  const [brandColor, setBrandColor] = useState(campus?.brandColor ?? '#0f766e');
  const [calendarPref, setCalendarPref] = useState<'Ethiopian' | 'Gregorian' | 'Both'>(
    campus?.calendarPref ?? 'Both',
  );
  const [logoName, setLogoName] = useState(campus?.brandLogoLabel ?? 'SA-LOGO');

  const campusUsers = useMemo(
    () => (campus ? users.filter((u) => u.campuses.includes(campus.code)) : []),
    [users, campus],
  );

  const campusAudit = useMemo(
    () =>
      auditEvents.filter(
        (ev) =>
          (ev.entityType === 'Campus' && (ev.entityId === campus?.code || ev.entityId === campus?.id)) ||
          ev.campus === campus?.code,
      ),
    [auditEvents, campus],
  );

  if (!campus) {
    return (
      <Card title={t('cep.campuses.notFound')}>
        <Button label={t('cep.campuses.backToList')} onClick={onBack} />
      </Card>
    );
  }

  const canManage = hasPermission('cep.campuses.manage') && !isReadOnly;

  const handleDeactivate = (reason: string) => {
    setCampuses((prev) =>
      prev.map((c) =>
        c.id === campus.id ? {...c, status: 'Inactive', deactivatedReason: reason} : c,
      ),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'deactivate',
      entityType: 'Campus',
      entityId: campus.code,
      campus: campus.code,
      summaryEn: `Deactivated campus ${campus.nameEn}: ${reason}`,
      summaryAm: `ካምፓስ ${campus.nameAm} ቦዝኗል፡ ${reason}`,
      diffs: [
        {field: 'status', oldValue: 'Active', newValue: 'Inactive'},
        {field: 'reason', oldValue: '—', newValue: reason},
      ],
    });
    setDeactivateOpen(false);
    toast.add({severity: 'warn', summary: t('cep.campuses.deactivatedToast')});
  };

  const handleSaveEdit = () => {
    setCampuses((prev) =>
      prev.map((c) =>
        c.id === campus.id
          ? {...c, nameEn: editNameEn.trim() || c.nameEn, nameAm: editNameAm.trim() || c.nameAm, phone: editPhone}
          : c,
      ),
    );
    logAuditEvent({
      module: 'Administration',
      action: 'update',
      entityType: 'Campus',
      entityId: campus.code,
      campus: campus.code,
      summaryEn: `Updated campus profile for ${campus.code}`,
      summaryAm: `የካምፓስ ${campus.code} መገለጫ ተዘምኗል`,
      diffs: [
        {field: 'nameEn', oldValue: campus.nameEn, newValue: editNameEn},
        {field: 'phone', oldValue: campus.phone, newValue: editPhone},
      ],
    });
    setEditOpen(false);
    toast.add({severity: 'success', summary: t('cep.campuses.updatedToast')});
  };

  return (
    <>
      <AdminDetailShell
        title={locale === 'am' ? campus.nameAm : campus.nameEn}
        subtitle={locale === 'am' ? campus.nameEn : campus.nameAm}
        code={campus.code}
        status={campus.status}
        backLabel={t('cep.campuses.backToList')}
        onBack={onBack}
        hasAccess={hasPermission('cep.campuses.read')}
        auditEvents={campusAudit}
        facts={[
          {label: t('cep.campuses.cols.levels'), value: campus.levelsOffered.join(' · ')},
          {label: t('cep.campuses.fields.timezone'), value: campus.timezone},
          {label: t('cep.campuses.fields.usersCount'), value: String(campusUsers.length)},
        ]}
        topBanner={
          campus.status === 'Inactive' ? (
            <Message severity="warn">
              {t('cep.campuses.inactiveNotice')} {campus.deactivatedReason}
            </Message>
          ) : undefined
        }
        actions={
          canManage ? (
            <>
              <Button
                label={t('cep.campuses.editBtn')}
                variant="outlined"
                icon={<Edit3 className="h-4 w-4" />}
                onClick={() => {
                  setEditNameEn(campus.nameEn);
                  setEditNameAm(campus.nameAm);
                  setEditPhone(campus.phone);
                  setEditOpen(true);
                }}
              />
              {campus.status === 'Active' && (
                <Button
                  label={`${t('cep.campuses.deactivateBtn')} 🔐`}
                  severity="danger"
                  variant="outlined"
                  icon={<Lock className="h-4 w-4" />}
                  onClick={() => setDeactivateOpen(true)}
                />
              )}
            </>
          ) : undefined
        }
        tabs={[
          {
            value: 'overview',
            label: t('cep.campuses.detailTabs.overview'),
            content: (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                  <h3 className="font-semibold text-[var(--text-primary)]">{t('cep.campuses.cols.address')}</h3>
                  <p className="text-[var(--text-secondary)]">
                    {locale === 'am' ? campus.regionAm : campus.regionEn}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {locale === 'am' ? campus.subCityWoredaAm : campus.subCityWoredaEn}
                  </p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-2">
                  <h3 className="font-semibold text-[var(--text-primary)]">{t('cep.campuses.fields.contacts')}</h3>
                  <p className="font-mono text-xs text-[var(--text-secondary)]">{campus.phone}</p>
                  <p className="font-mono text-xs text-[var(--text-secondary)]">{campus.email}</p>
                </div>
              </div>
            ),
          },
          {
            value: 'settings',
            label: t('cep.campuses.detailTabs.settings'),
            icon: <Settings className="h-4 w-4" />,
            content: (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <Select<'Ethiopian' | 'Gregorian' | 'Both'>
                    id="campus-calendar-pref"
                    label={t('cep.profile.calendarPref')}
                    value={calendarPref}
                    disabled={!canManage}
                    onChange={setCalendarPref}
                    options={[
                      {label: t('cep.profile.calendarOptions.ethiopian'), value: 'Ethiopian'},
                      {label: t('cep.profile.calendarOptions.gregorian'), value: 'Gregorian'},
                      {label: t('cep.profile.calendarOptions.both'), value: 'Both'},
                    ]}
                  />
                  <InputText
                    id="campus-numbering-prefix"
                    label={t('cep.campuses.fields.numberingPrefix')}
                    value={campus.numberingPrefix}
                    onChange={() => {}}
                    disabled
                  />
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {t('cep.campuses.fields.brandingTitle')}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                        <span>{t('cep.campuses.fields.primaryColor')}</span>
                        <input
                          type="color"
                          value={brandColor}
                          disabled={!canManage}
                          onChange={(e) => setBrandColor(e.target.value)}
                          className="h-9 w-12 rounded border border-[var(--surface-border-strong)] cursor-pointer"
                        />
                      </label>
                      <label className="min-h-[38px] px-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] text-xs cursor-pointer hover:bg-[var(--surface-subtle)]">
                        <Palette className="h-3.5 w-3.5" />
                        <span>{t('cep.campuses.fields.uploadLogo')}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={!canManage}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setLogoName(f.name.slice(0, 12));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Live Branding Preview */}
                <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-subtle)]/40 space-y-3">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    {t('cep.campuses.fields.livePreview')}
                  </p>
                  <div className="rounded-[var(--radius-md)] bg-white border border-[var(--surface-border)] overflow-hidden">
                    <div className="px-4 py-3 text-white flex items-center justify-between" style={{backgroundColor: brandColor}}>
                      <div className="flex items-center gap-2">
                        <span className="h-7 px-2 rounded bg-white/20 text-xs font-bold flex items-center">
                          {logoName}
                        </span>
                        <span className="font-semibold text-sm">
                          {locale === 'am' ? campus.nameAm : campus.nameEn}
                        </span>
                      </div>
                      <span className="text-xs opacity-90">{calendarPref}</span>
                    </div>
                    <div className="p-4 text-xs text-[var(--text-secondary)]">
                      {t('cep.campuses.fields.previewBody')}
                    </div>
                  </div>
                </div>
              </div>
            ),
          },
          {
            value: 'modules',
            label: t('cep.campuses.detailTabs.modules'),
            content: (
              <div className="space-y-3">
                <p className="text-sm text-[var(--text-secondary)]">
                  {t('cep.campuses.modulesNote')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {campus.activeModules.map((m) => (
                    <Tag key={m} value={m} severity="success" />
                  ))}
                </div>
              </div>
            ),
          },
          {
            value: 'users',
            label: t('cep.campuses.detailTabs.users'),
            icon: <Users className="h-4 w-4" />,
            content: (
              <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
                {campusUsers.slice(0, 12).map((u) => (
                  <div key={u.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-medium text-[var(--text-primary)]">
                        {locale === 'am' ? u.nameAm : u.nameEn}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] ml-2 font-mono">{u.username}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {u.defaultCampus === campus.code && <Tag value={t('cep.campuses.defaultLabel')} severity="info" />}
                      <StatusTag status={u.status} />
                    </div>
                  </div>
                ))}
              </div>
            ),
          },
        ]}
      />

      <ConfirmDeactivateDialog
        visible={deactivateOpen}
        onHide={() => setDeactivateOpen(false)}
        title={`${t('cep.campuses.deactivateBtn')} (${campus.code})`}
        warningText={t('cep.campuses.deactivateWarning')}
        confirmLabel={`${t('cep.campuses.deactivateBtn')} 🔐`}
        onConfirm={handleDeactivate}
      />

      <AdminFormDrawer
        visible={editOpen}
        onHide={() => setEditOpen(false)}
        title={t('cep.campuses.editBtn')}
        isDirty={editNameEn !== campus.nameEn || editNameAm !== campus.nameAm || editPhone !== campus.phone}
        effectiveDate={effectiveFrom}
        onEffectiveDateChange={setEffectiveFrom}
        onSubmit={handleSaveEdit}
      >
        <div className="space-y-4">
          <InputText id="edit-camp-en" label={t('cep.campuses.fields.nameEn')} value={editNameEn} onChange={setEditNameEn} required />
          <InputText id="edit-camp-am" label={t('cep.campuses.fields.nameAm')} value={editNameAm} onChange={setEditNameAm} required />
          <InputText id="edit-camp-phone" label={t('cep.campuses.fields.phone')} value={editPhone} onChange={setEditPhone} />
        </div>
      </AdminFormDrawer>
    </>
  );
};
