import React, {useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Lock,
  Plus,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  DatePicker,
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
  PendingApprovalBanner,
  StatusTag,
} from '../../components/admin';
import {useAdminState} from '../../context/AdminStateContext';
import {useI18n} from '../../i18n';
import {
  AcademicYearRecord,
  CalendarEventEntry,
  CalendarHoliday,
  CampusCode,
  PendingApproval,
} from '../../types/admin';
import {
  ETH_MONTHS_AM,
  ETH_MONTHS_EN,
  EthDate,
  ethiopianToGregorian,
  formatGregorianShort,
  getEthiopianMonthDays,
  gregorianToEthiopian,
  isEthiopianLeapYear,
} from '../../utils/ethiopianDate';

const HOLIDAY_SUGGESTIONS: Array<{nameEn: string; nameAm: string; type: 'National' | 'Religious'}> = [
  {nameEn: 'Enkutatash (Ethiopian New Year)', nameAm: 'እንቁጣጣሽ', type: 'National'},
  {nameEn: 'Meskel (Finding of the True Cross)', nameAm: 'መስቀል', type: 'Religious'},
  {nameEn: 'Genna (Ethiopian Christmas)', nameAm: 'ገና', type: 'Religious'},
  {nameEn: 'Timket (Ethiopian Epiphany)', nameAm: 'ጥምቀት', type: 'Religious'},
  {nameEn: 'Adwa Victory Day', nameAm: 'የአድዋ ድል በዓል', type: 'National'},
  {nameEn: 'Fasika (Ethiopian Easter)', nameAm: 'ፋሲካ', type: 'Religious'},
  {nameEn: 'International Labour Day', nameAm: 'የሰራተኞች ቀን', type: 'National'},
  {nameEn: "Patriots' Victory Day", nameAm: 'የአርበኞች ድል ቀን', type: 'National'},
];

const GREGORIAN_MONTHS = [
  'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027',
  'Mar 2027', 'Apr 2027', 'May 2027', 'Jun 2027', 'Jul 2027', 'Aug 2027',
];

interface CalendarViewProps {
  onReviewApproval: (approval: PendingApproval) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({onReviewApproval}) => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {
    academicYears,
    holidays,
    setHolidays,
    calendarEvents,
    setCalendarEvents,
    approvals,
    setApprovals,
    allowedCampuses,
    activeRole,
    hasPermission,
    isReadOnly,
    isOffline,
    logAuditEvent,
  } = useAdminState();

  const [selectedCampus, setSelectedCampus] = useState<CampusCode>(allowedCampuses[0] ?? 'MAIN');
  const [gridMode, setGridMode] = useState<'ethiopian' | 'gregorian'>('ethiopian');
  const [selectedMonth, setSelectedMonth] = useState<number>(2); // Tikimt

  // Converter widget state (always visible)
  const [convEthYear, setConvEthYear] = useState('2019');
  const [convEthMonth, setConvEthMonth] = useState(13); // Pagume by default to showcase Pagume 5/6!
  const [convEthDay, setConvEthDay] = useState('6');
  const [convGregIso, setConvGregIso] = useState('2027-09-11');

  // Day Event Drawer
  const [dayDrawerOpen, setDayDrawerOpen] = useState(false);
  const [dayDate, setDayDate] = useState<EthDate>({year: 2019, month: 2, day: 5});
  const [dayTitleEn, setDayTitleEn] = useState('');
  const [dayTitleAm, setDayTitleAm] = useState('');
  const [dayCategory, setDayCategory] = useState<CalendarEventEntry['category']>('School');
  const [dayCampus, setDayCampus] = useState<CampusCode | 'ALL'>('ALL');

  // Add Holiday Drawer
  const [holDrawerOpen, setHolDrawerOpen] = useState(false);
  const [holDate, setHolDate] = useState<EthDate>({year: 2019, month: 1, day: 1});
  const [holNameEn, setHolNameEn] = useState('');
  const [holNameAm, setHolNameAm] = useState('');
  const [holType, setHolType] = useState<CalendarHoliday['type']>('National');
  const [holCampus, setHolCampus] = useState<CampusCode | 'ALL'>('ALL');

  // Close Academic Year Drawer 🔐 👥
  const [closeYearTarget, setCloseYearTarget] = useState<AcademicYearRecord | null>(null);
  const [closeReason, setCloseReason] = useState('');
  const [closeMfa, setCloseMfa] = useState('');
  const [closeErr, setCloseErr] = useState('');

  const hasAccess = hasPermission('cep.calendar.read') || hasPermission('cep.calendar.manage');
  const canManage = hasPermission('cep.calendar.manage') && !isReadOnly && !isOffline;

  const campusYears = useMemo(
    () => academicYears.filter((y) => y.campus === selectedCampus),
    [academicYears, selectedCampus],
  );

  const pendingYearApprovals = useMemo(
    () => approvals.filter((a) => a.status === 'Pending approval' && a.type === 'AcademicYearClose'),
    [approvals],
  );

  // Converter validation
  const convValidation = useMemo(() => {
    const yr = Number(convEthYear);
    const dy = Number(convEthDay);
    if (Number.isNaN(yr) || yr < 1990 || yr > 2050) {
      return {valid: false, err: t('cep.calendar.invalidYearError'), greg: null};
    }
    const maxDays = getEthiopianMonthDays(yr, convEthMonth);
    if (Number.isNaN(dy) || dy < 1 || dy > maxDays) {
      return {
        valid: false,
        err:
          convEthMonth === 13
            ? t('cep.calendar.pagumeDaysError', {
                year: yr,
                days: maxDays,
                leapNote: isEthiopianLeapYear(yr) ? '6' : '5',
              })
            : t('cep.calendar.dayRangeError', {max: maxDays}),
        greg: null,
      };
    }
    const g = ethiopianToGregorian({year: yr, month: convEthMonth, day: dy});
    return {valid: true, err: '', greg: g.iso};
  }, [convEthYear, convEthMonth, convEthDay, t]);

  if (!hasAccess) {
    return <NoPermissionState />;
  }

  const syncFromGreg = (iso: string) => {
    setConvGregIso(iso);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      const eth = gregorianToEthiopian(iso);
      setConvEthYear(String(eth.year));
      setConvEthMonth(eth.month);
      setConvEthDay(String(eth.day));
    }
  };

  const monthDaysCount = getEthiopianMonthDays(2019, selectedMonth);

  const getDayVisual = (month: number, day: number) => {
    const hol = holidays.find(
      (h) => h.dateEth.month === month && h.dateEth.day === day && (h.campus === 'ALL' || h.campus === selectedCampus),
    );
    if (hol) return {kind: 'Holiday' as const, label: locale === 'am' ? hol.nameAm : hol.nameEn};
    const ev = calendarEvents.find(
      (e) => e.dateEth.month === month && e.dateEth.day === day && (e.campus === 'ALL' || e.campus === selectedCampus),
    );
    if (ev) return {kind: ev.category, label: locale === 'am' ? ev.titleAm : ev.titleEn};
    const isCurrentWeek = month === 2 && day >= 5 && day <= 9;
    return {kind: isCurrentWeek ? ('CurrentWeek' as const) : ('School' as const), label: ''};
  };

  const handleSaveDayEvent = () => {
    if (!dayTitleEn.trim()) return;
    const entry: CalendarEventEntry = {
      id: `cev-${Date.now()}`,
      dateEth: dayDate,
      titleEn: dayTitleEn.trim(),
      titleAm: dayTitleAm.trim() || dayTitleEn.trim(),
      category: dayCategory,
      campus: dayCampus,
    };
    setCalendarEvents((prev) => [...prev, entry]);
    if (dayCategory === 'Holiday') {
      setHolidays((prev) => [
        ...prev,
        {
          id: `hol-${Date.now()}`,
          dateEth: dayDate,
          nameEn: entry.titleEn,
          nameAm: entry.titleAm,
          type: 'School',
          campus: dayCampus,
        },
      ]);
    }
    logAuditEvent({
      module: 'Calendar',
      action: 'create',
      entityType: 'CalendarEvent',
      entityId: entry.id,
      campus: dayCampus === 'ALL' ? 'TENANT' : dayCampus,
      summaryEn: `Added ${dayCategory} event "${entry.titleEn}" on ${dayDate.month}/${dayDate.day}/${dayDate.year}`,
      summaryAm: `የቀን መቁጠሪያ ክስተት "${entry.titleAm}" ታክሏል`,
    });
    setDayDrawerOpen(false);
    setDayTitleEn('');
    setDayTitleAm('');
    toast.add({severity: 'success', summary: t('cep.calendar.eventSavedToast')});
  };

  const handleAddHoliday = () => {
    if (!holNameEn.trim()) return;
    const entry: CalendarHoliday = {
      id: `hol-${Date.now()}`,
      dateEth: holDate,
      nameEn: holNameEn.trim(),
      nameAm: holNameAm.trim() || holNameEn.trim(),
      type: holType,
      campus: holCampus,
    };
    setHolidays((prev) => [...prev, entry]);
    logAuditEvent({
      module: 'Calendar',
      action: 'create',
      entityType: 'Holiday',
      entityId: entry.id,
      campus: holCampus === 'ALL' ? 'TENANT' : holCampus,
      summaryEn: `Added holiday "${entry.nameEn}" (${holDate.month}/${holDate.day}/${holDate.year})`,
      summaryAm: `በዓል "${entry.nameAm}" ታክሏል`,
    });
    setHolDrawerOpen(false);
    setHolNameEn('');
    setHolNameAm('');
    toast.add({severity: 'success', summary: t('cep.calendar.holidayAddedToast')});
  };

  const handleSubmitCloseYear = () => {
    if (!closeYearTarget) return;
    if (closeReason.trim().length < 5) {
      setCloseErr(t('cep.shared.deactivate.reasonRequired'));
      return;
    }
    if (!/^\d{6}$/.test(closeMfa.trim())) {
      setCloseErr(t('cep.shared.mfa.invalidCode'));
      return;
    }

    const req: PendingApproval = {
      id: `apr-yr-${Date.now()}`,
      type: 'AcademicYearClose',
      titleEn: `Close ${closeYearTarget.nameEn} (${closeYearTarget.campus})`,
      titleAm: `${closeYearTarget.nameAm} (${closeYearTarget.campus}) ዝጋ`,
      requesterName: `${activeRole} (Current Session)`,
      requesterRole: activeRole,
      requiredApproverRole: 'Principal',
      campus: closeYearTarget.campus,
      createdAtLabel: 'Tikimt 5, 2019 · Just now',
      status: 'Pending approval',
      targetEntityId: closeYearTarget.id,
      yearCloseMeta: {yearId: closeYearTarget.id, campus: closeYearTarget.campus},
      diffs: [
        {field: 'academicYearStatus', oldValue: 'Current', newValue: 'Closed'},
        {field: 'reason', oldValue: '—', newValue: closeReason.trim()},
      ],
    };

    setApprovals((prev) => [req, ...prev]);
    logAuditEvent({
      module: 'Calendar',
      action: 'create',
      entityType: 'AcademicYearClose',
      entityId: closeYearTarget.id,
      campus: closeYearTarget.campus,
      summaryEn: `Requested closing ${closeYearTarget.nameEn} (${closeYearTarget.campus}) — pending Principal approval`,
      summaryAm: `የ${closeYearTarget.nameAm} መዝጊያ ጥያቄ ቀርቧል`,
    });
    setCloseYearTarget(null);
    setCloseReason('');
    setCloseMfa('');
    setCloseErr('');
    toast.add({severity: 'info', summary: t('cep.calendar.closeRequestSubmittedToast')});
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('cep.calendar.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t('cep.calendar.subtitle')}</p>
        </div>

        <div className="w-full sm:w-48">
          <Select<CampusCode>
            id="cal-campus-select"
            ariaLabel={t('campuses.label')}
            size="sm"
            value={selectedCampus}
            onChange={setSelectedCampus}
            options={allowedCampuses.map((c) => ({
              label: c === 'MAIN' ? t('campuses.main') : c === 'BOLE' ? t('campuses.bole') : c,
              value: c,
            }))}
          />
        </div>
      </div>

      {isOffline && (
        <Message severity="warn" icon={<WifiOff className="h-4 w-4 shrink-0" />}>
          {t('cep.shared.list.offlineReadOnly')}
        </Message>
      )}

      {pendingYearApprovals.map((apr) => (
        <PendingApprovalBanner key={apr.id} approval={apr} onReview={onReviewApproval} />
      ))}

      {/* Always-Visible Ethiopian <-> Gregorian Converter Widget */}
      <Card title={t('cep.calendar.converterTitle')}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6 grid grid-cols-3 gap-2">
            <InputText
              id="conv-eth-day"
              label={t('calendar.day')}
              size="sm"
              inputMode="numeric"
              value={convEthDay}
              onChange={(v) => setConvEthDay(v.replace(/\D/g, ''))}
              invalid={!convValidation.valid}
            />
            <Select<number>
              id="conv-eth-month"
              label={t('calendar.month')}
              size="sm"
              value={convEthMonth}
              onChange={setConvEthMonth}
              options={(locale === 'am' ? ETH_MONTHS_AM : ETH_MONTHS_EN).map((m, i) => ({
                label: `${i + 1}. ${m}`,
                value: i + 1,
              }))}
            />
            <InputText
              id="conv-eth-year"
              label={t('calendar.year')}
              size="sm"
              inputMode="numeric"
              value={convEthYear}
              onChange={(v) => setConvEthYear(v.replace(/\D/g, ''))}
            />
          </div>

          <div className="lg:col-span-1 flex justify-center pb-2 text-[var(--brand-primary-text)]">
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label htmlFor="conv-greg-iso" className="text-sm font-medium text-[var(--text-primary)] block">
              {t('cep.calendar.gregorianDateLabel')}
            </label>
            <input
              id="conv-greg-iso"
              type="date"
              value={convValidation.valid && convValidation.greg ? convValidation.greg : convGregIso}
              onChange={(e) => syncFromGreg(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-sm font-mono"
            />
          </div>
        </div>
        {!convValidation.valid ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)] mt-2">
            {convValidation.err}
          </p>
        ) : (
          <p className="text-xs text-[var(--text-muted)] mt-2">
            {isEthiopianLeapYear(Number(convEthYear))
              ? t('cep.calendar.leapYearPagume6', {year: convEthYear})
              : t('cep.calendar.regularYearPagume5', {year: convEthYear})}
          </p>
        )}
      </Card>

      {/* Academic Years & Terms */}
      <Card title={t('cep.calendar.academicYearsTitle')}>
        <div className="space-y-3">
          {campusYears.map((yr) => (
            <div
              key={yr.id}
              className="p-4 rounded-[var(--radius-md)] border border-[var(--surface-border)] space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {locale === 'am' ? yr.nameAm : yr.nameEn}
                    </h3>
                    <StatusTag
                      status={yr.status === 'Current' ? 'Active' : yr.status === 'Planned' ? 'Pending' : 'Retired'}
                    />
                    <Tag value={yr.campus} severity="secondary" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <EthDateDisplay date={yr.startEth} inlineSecondary /> —{' '}
                    <EthDateDisplay date={yr.endEth} inlineSecondary />
                  </p>
                </div>

                {canManage && yr.status === 'Current' && (
                  <Button
                    label={`${t('cep.calendar.closeYearBtn')} 🔐 👥`}
                    size="sm"
                    variant="outlined"
                    severity="warn"
                    icon={<Lock className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setCloseReason('');
                      setCloseMfa('');
                      setCloseErr('');
                      setCloseYearTarget(yr);
                    }}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {yr.terms.map((tm) => (
                  <div
                    key={tm.id}
                    className="p-2.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/70 border border-[var(--surface-border)] text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">
                      {locale === 'am' ? tm.nameAm : tm.nameEn}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      <EthDateDisplay date={tm.startEth} /> – <EthDateDisplay date={tm.endEth} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 13-Month Ethiopian / Gregorian Year View Grid */}
      <Card>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base md:text-lg font-semibold text-[var(--text-primary)] leading-snug">
              {t('cep.calendar.yearViewTitle')}
            </h3>
            <div className="flex items-center gap-1.5">
              <Button
                label={t('cep.calendar.ethiopian13Btn')}
                size="sm"
                variant={gridMode === 'ethiopian' ? 'solid' : 'outlined'}
                onClick={() => setGridMode('ethiopian')}
              />
              <Button
                label={t('cep.calendar.gregorian12Btn')}
                size="sm"
                variant={gridMode === 'gregorian' ? 'solid' : 'outlined'}
                onClick={() => setGridMode('gregorian')}
              />
            </div>
          </div>
          {/* Month Strip */}
          {gridMode === 'ethiopian' ? (
            <div className="flex flex-wrap gap-1.5">
              {(locale === 'am' ? ETH_MONTHS_AM : ETH_MONTHS_EN).map((mName, idx) => {
                const mNum = idx + 1;
                const active = selectedMonth === mNum;
                return (
                  <button
                    key={mNum}
                    type="button"
                    onClick={() => setSelectedMonth(mNum)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer border ${
                      active
                        ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                        : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {mNum}. {mName}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {GREGORIAN_MONTHS.map((gm, idx) => (
                <button
                  key={gm}
                  type="button"
                  onClick={() => setSelectedMonth(idx + 1)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer border ${
                    selectedMonth === idx + 1
                      ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                      : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--surface-border)]'
                  }`}
                >
                  {gm}
                </button>
              ))}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[var(--brand-primary-soft)] border border-[var(--brand-primary)]" />
              <span>{t('cep.calendar.legendCurrentWeek')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)]" />
              <span>{t('cep.calendar.legendHoliday')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)]" />
              <span>{t('cep.calendar.legendExam')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[var(--status-info-bg)] border border-[var(--status-info-border)]" />
              <span>{t('cep.calendar.legendBreak')}</span>
            </span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
            {Array.from({length: monthDaysCount}, (_, i) => i + 1).map((dayNum) => {
              const info = getDayVisual(selectedMonth, dayNum);
              const gregStr = formatGregorianShort({year: 2019, month: selectedMonth, day: dayNum});
              let styleCls =
                'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-primary)]';
              if (info.kind === 'Holiday') {
                styleCls =
                  'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]';
              } else if (info.kind === 'Exam') {
                styleCls =
                  'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-text)]';
              } else if (info.kind === 'Break') {
                styleCls =
                  'bg-[var(--status-info-bg)] border-[var(--status-info-border)] text-[var(--status-info-text)]';
              } else if (info.kind === 'CurrentWeek') {
                styleCls =
                  'bg-[var(--brand-primary-soft)] border-[var(--brand-primary)] text-[var(--brand-primary-text)]';
              }

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => {
                    if (!canManage) return;
                    setDayDate({year: 2019, month: selectedMonth, day: dayNum});
                    setDayTitleEn('');
                    setDayTitleAm('');
                    setDayDrawerOpen(true);
                  }}
                  className={`min-h-[60px] p-2 rounded-[var(--radius-md)] border text-left flex flex-col justify-between transition-colors ${styleCls} ${
                    canManage ? 'hover:ring-2 hover:ring-[var(--brand-ring)] cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold">{dayNum}</span>
                    {dayNum === 5 && selectedMonth === 2 && (
                      <span className="text-[10px] font-semibold uppercase">Today</span>
                    )}
                  </div>
                  <span className="text-[10px] opacity-80 truncate">
                    {info.label || (gridMode === 'gregorian' ? gregStr : gregStr.split(' ').slice(0, 2).join(' '))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Holidays List */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <h3 className="text-base md:text-lg font-semibold text-[var(--text-primary)] leading-snug">
            {t('cep.calendar.holidaysTitle')}
          </h3>
          {canManage && (
            <Button
              label={t('cep.calendar.addHolidayBtn')}
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setHolDrawerOpen(true)}
            />
          )}
        </div>
        <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-[var(--radius-md)]">
          {holidays.map((hol) => (
            <div key={hol.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-[var(--brand-primary-text)] shrink-0" />
                  <span className="font-semibold text-[var(--text-primary)]">
                    {locale === 'am' ? hol.nameAm : hol.nameEn}
                  </span>
                  <Tag value={hol.type} severity="secondary" />
                  <Tag value={hol.campus} severity="info" />
                </div>
              </div>
              <div className="text-xs text-[var(--text-muted)] shrink-0">
                <EthDateDisplay date={hol.dateEth} inlineSecondary />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Click-Day Event Drawer */}
      <AdminFormDrawer
        visible={dayDrawerOpen}
        onHide={() => setDayDrawerOpen(false)}
        title={t('cep.calendar.dayEventDrawerTitle')}
        isDirty={Boolean(dayTitleEn)}
        onSubmit={handleSaveDayEvent}
      >
        <div className="space-y-4">
          <DatePicker id="day-ev-date" label={t('common.date')} value={dayDate} onChange={setDayDate} />
          <Select<CalendarEventEntry['category']>
            id="day-ev-cat"
            label={t('cep.calendar.categoryLabel')}
            value={dayCategory}
            onChange={setDayCategory}
            options={[
              {label: 'School Event', value: 'School'},
              {label: 'Exam Week', value: 'Exam'},
              {label: 'Term Break', value: 'Break'},
              {label: 'Holiday', value: 'Holiday'},
            ]}
          />
          <InputText
            id="day-ev-en"
            label={t('cep.calendar.eventNameEn')}
            value={dayTitleEn}
            onChange={setDayTitleEn}
            required
          />
          <InputText
            id="day-ev-am"
            label={t('cep.calendar.eventNameAm')}
            value={dayTitleAm}
            onChange={setDayTitleAm}
          />
          <Select<CampusCode | 'ALL'>
            id="day-ev-campus"
            label={t('campuses.label')}
            value={dayCampus}
            onChange={setDayCampus}
            options={[
              {label: t('campuses.all'), value: 'ALL'},
              ...allowedCampuses.map((c) => ({label: c, value: c})),
            ]}
          />
        </div>
      </AdminFormDrawer>

      {/* Add Holiday Drawer (Suggestions + School-Entered Date) */}
      <AdminFormDrawer
        visible={holDrawerOpen}
        onHide={() => setHolDrawerOpen(false)}
        title={t('cep.calendar.addHolidayBtn')}
        isDirty={Boolean(holNameEn)}
        onSubmit={handleAddHoliday}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)] block">
              {t('cep.calendar.holidaySuggestionsLabel')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {HOLIDAY_SUGGESTIONS.map((sug) => (
                <button
                  key={sug.nameEn}
                  type="button"
                  onClick={() => {
                    setHolNameEn(sug.nameEn);
                    setHolNameAm(sug.nameAm);
                    setHolType(sug.type);
                  }}
                  className="px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--surface-border-strong)] text-xs hover:bg-[var(--brand-primary-soft)] cursor-pointer"
                >
                  {locale === 'am' ? sug.nameAm : sug.nameEn}
                </button>
              ))}
            </div>
          </div>

          <Message severity="info">{t('cep.calendar.manualDateNotice')}</Message>

          <DatePicker id="hol-date" label={t('common.date')} value={holDate} onChange={setHolDate} />
          <InputText
            id="hol-name-en"
            label={t('cep.calendar.eventNameEn')}
            value={holNameEn}
            onChange={setHolNameEn}
            required
          />
          <InputText
            id="hol-name-am"
            label={t('cep.calendar.eventNameAm')}
            value={holNameAm}
            onChange={setHolNameAm}
          />
          <Select<CalendarHoliday['type']>
            id="hol-type"
            label={t('cep.calendar.holidayTypeLabel')}
            value={holType}
            onChange={setHolType}
            options={[
              {label: 'National', value: 'National'},
              {label: 'Religious', value: 'Religious'},
              {label: 'School', value: 'School'},
            ]}
          />
          <Select<CampusCode | 'ALL'>
            id="hol-campus"
            label={t('campuses.label')}
            value={holCampus}
            onChange={setHolCampus}
            options={[
              {label: t('campuses.all'), value: 'ALL'},
              ...allowedCampuses.map((c) => ({label: c, value: c})),
            ]}
          />
        </div>
      </AdminFormDrawer>

      {/* Close Academic Year Drawer 🔐 👥 */}
      <AdminFormDrawer
        visible={Boolean(closeYearTarget)}
        onHide={() => setCloseYearTarget(null)}
        title={`${t('cep.calendar.closeYearBtn')} 🔐 👥`}
        isDirty={Boolean(closeReason)}
        submitLabel={`${t('cep.calendar.submitCloseYearBtn')} 👥`}
        onSubmit={handleSubmitCloseYear}
      >
        {closeYearTarget && (
          <div className="space-y-4">
            <Message severity="warn">{t('cep.calendar.closeYearWarning')}</Message>

            {/* Read-only readiness checklist */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('cep.calendar.readinessChecklist')}
              </p>
              {[
                {label: t('cep.calendar.checkResults'), ok: closeYearTarget.closeChecklist.resultsPublished},
                {label: t('cep.calendar.checkPromotion'), ok: closeYearTarget.closeChecklist.promotionDone},
                {label: t('cep.calendar.checkFees'), ok: closeYearTarget.closeChecklist.feesReconciled},
              ].map((chk) => (
                <div
                  key={chk.label}
                  className="p-2.5 rounded-[var(--radius-sm)] border border-[var(--surface-border)] flex items-center justify-between text-xs"
                >
                  <span>{chk.label}</span>
                  {chk.ok ? (
                    <span className="inline-flex items-center gap-1 text-[var(--status-success-text)] font-semibold">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>OK</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--status-warning-text)] font-semibold">
                      <XCircle className="h-4 w-4" />
                      <span>Pending</span>
                    </span>
                  )}
                </div>
              ))}
            </div>

            <InputText
              id="close-year-reason"
              label={t('cep.shared.deactivate.reasonLabel')}
              value={closeReason}
              onChange={(v) => {
                setCloseReason(v);
                setCloseErr('');
              }}
              required
            />
            <InputText
              id="close-year-mfa"
              label={t('cep.shared.mfa.codeLabel')}
              placeholder="482910"
              maxLength={6}
              inputMode="numeric"
              value={closeMfa}
              onChange={(v) => {
                setCloseMfa(v.replace(/\D/g, '').slice(0, 6));
                setCloseErr('');
              }}
              helperText={t('cep.shared.mfa.demoHint')}
              invalid={Boolean(closeErr)}
              errorText={closeErr}
              required
            />
          </div>
        )}
      </AdminFormDrawer>
    </div>
  );
};
