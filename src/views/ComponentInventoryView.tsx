import React, {useState} from 'react';
import {
  CheckCircle2,
  Download,
  Filter,
  Search,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  Button,
  Card,
  ColumnDef,
  DataTable,
  DatePicker,
  Dialog,
  Drawer,
  EmptyState,
  ErrorState,
  EthDateDisplay,
  InputText,
  MaskedValue,
  Message,
  MoneyDisplay,
  NoPermissionState,
  Select,
  Skeleton,
  Stepper,
  Tabs,
  Tag,
  useToast,
} from '../components/prime';
import {useI18n} from '../i18n';
import {EthDate} from '../utils/ethiopianDate';
import {
  SAMPLE_INVENTORY_ROWS,
  SampleInventoryRow,
} from '../mock/shellData';
import {useAdminState} from '../context/AdminStateContext';

export const ComponentInventoryView: React.FC = () => {
  const {t, locale} = useI18n();
  const toast = useToast();
  const {hasPermission} = useAdminState();

  const [studentName, setStudentName] = useState('Selam Bekele');
  const [nameTouched, setNameTouched] = useState(false);
  const [grade, setGrade] = useState('8A');
  const [ethDate, setEthDate] = useState<EthDate>({year: 2019, month: 2, day: 3});
  const [activeTab, setActiveTab] = useState('overview');
  const [activeStep, setActiveStep] = useState(2);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statePreview, setStatePreview] = useState<'normal' | 'loading' | 'empty' | 'error' | 'noPerm'>('normal');
  const [pageFirst, setPageFirst] = useState(0);

  const canSeeClinic = hasPermission('cep.restricted.salaryClinic');
  const nameInvalid = nameTouched && studentName.trim().length === 0;

  const columns: ColumnDef<SampleInventoryRow>[] = [
    {
      field: 'studentNumber',
      header: t('inventoryPage.demo.tableHeaders.studentId'),
      render: (row) => <span className="font-mono text-xs text-[var(--text-secondary)]">{row.studentNumber}</span>,
    },
    {
      field: 'nameEn',
      header: t('inventoryPage.demo.tableHeaders.name'),
      render: (row) => (
        <span className="font-medium text-[var(--text-primary)]">
          {locale === 'am' ? row.nameAm : row.nameEn}
        </span>
      ),
    },
    {
      field: 'grade',
      header: t('inventoryPage.demo.tableHeaders.grade'),
    },
    {
      field: 'balance',
      header: t('inventoryPage.demo.tableHeaders.balance'),
      align: 'right',
      render: (row) => <MoneyDisplay amount={row.balance} />,
    },
    {
      field: 'clinicNoteEn',
      header: t('inventoryPage.demo.tableHeaders.clinicNote'),
      render: (row) => (
        <MaskedValue allowed={canSeeClinic}>
          <span className="text-xs text-[var(--text-secondary)]">
            {locale === 'am' ? row.clinicNoteAm : row.clinicNoteEn}
          </span>
        </MaskedValue>
      ),
    },
    {
      field: 'status',
      header: t('inventoryPage.demo.tableHeaders.status'),
      render: (row) => {
        if (row.status === 'active') {
          return <Tag value="Cleared" severity="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />;
        }
        if (row.status === 'pending') {
          return <Tag value="Pending" severity="warn" icon={<Clock className="h-3.5 w-3.5" />} />;
        }
        return <Tag value="Overdue" severity="danger" icon={<AlertCircle className="h-3.5 w-3.5" />} />;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {t('inventoryPage.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed max-w-3xl">
          {t('inventoryPage.subtitle')}
        </p>
      </div>

      {/* Buttons */}
      <Card title={t('inventoryPage.sections.actions')}>
        <div className="flex flex-wrap items-center gap-3">
          <Button label={t('inventoryPage.demo.primaryBtn')} />
          <Button
            label={t('inventoryPage.demo.secondaryBtn')}
            severity="secondary"
            icon={<Download className="h-4 w-4" />}
          />
          <Button
            label={t('inventoryPage.demo.outlinedBtn')}
            variant="outlined"
            icon={<Filter className="h-4 w-4" />}
          />
          <Button label={t('inventoryPage.demo.dangerBtn')} severity="danger" variant="outlined" />
          <Button label={t('inventoryPage.demo.loadingBtn')} loading />
        </div>
      </Card>

      {/* Inputs & Ethiopian Locale Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={t('inventoryPage.sections.inputs')}>
          <div className="space-y-4">
            <InputText
              id="demo-student-name"
              label={t('inventoryPage.demo.studentNameLabel')}
              value={studentName}
              onChange={(val) => {
                setNameTouched(true);
                setStudentName(val);
              }}
              placeholder={t('inventoryPage.demo.studentNamePlaceholder')}
              leadingIcon={<Search className="h-4 w-4" />}
              required
              invalid={nameInvalid}
              errorText={nameInvalid ? t('inventoryPage.demo.studentNameError') : undefined}
              helperText="Clear input to preview accessible aria-describedby error."
            />

            <Select
              id="demo-grade-select"
              label={t('inventoryPage.demo.gradeLabel')}
              value={grade}
              placeholder={t('inventoryPage.demo.gradePlaceholder')}
              onChange={setGrade}
              options={[
                {label: 'Grade 6C', value: '6C'},
                {label: 'Grade 8A', value: '8A'},
                {label: 'Grade 10B', value: '10B'},
                {label: 'Grade 12 (Archived)', value: '12', disabled: true},
              ]}
            />
          </div>
        </Card>

        <Card title={t('inventoryPage.sections.localeWidgets')}>
          <div className="space-y-4">
            <DatePicker
              id="demo-eth-date"
              label={t('inventoryPage.demo.datePickerLabel')}
              value={ethDate}
              onChange={setEthDate}
            />
            <div className="pt-3 border-t border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-3">
              <EthDateDisplay date={ethDate} inlineSecondary />
              <MoneyDisplay amount={1250} className="font-semibold text-[var(--text-primary)]" />
            </div>
          </div>
        </Card>
      </div>

      {/* Feedback & Navigation Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={t('inventoryPage.sections.feedback')}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Tag value="Confirmed" severity="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
              <Tag value="Pending" severity="warn" icon={<Clock className="h-3.5 w-3.5" />} />
              <Tag value="Failed" severity="danger" icon={<AlertCircle className="h-3.5 w-3.5" />} />
              <Tag value="Draft" severity="secondary" />
            </div>

            <Message severity="info">
              {t('states.offlineNotice')}
            </Message>

            <div className="flex flex-wrap gap-2">
              <Button
                label={t('inventoryPage.demo.triggerToast')}
                size="sm"
                variant="outlined"
                onClick={() =>
                  toast.add({
                    severity: 'success',
                    summary: t('inventoryPage.demo.toastSuccessSummary'),
                    detail: t('inventoryPage.demo.toastSuccessDetail'),
                  })
                }
              />
              <Button
                label={t('inventoryPage.demo.triggerWarnToast')}
                size="sm"
                severity="secondary"
                onClick={() =>
                  toast.add({
                    severity: 'warn',
                    summary: t('inventoryPage.demo.toastOfflineSummary'),
                    detail: t('inventoryPage.demo.toastOfflineDetail'),
                  })
                }
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
              <Skeleton width="60%" height="1rem" />
              <Skeleton width="100%" height="2.25rem" />
            </div>
          </div>
        </Card>

        <Card title={t('inventoryPage.sections.navigationWidgets')}>
          <div className="space-y-6">
            <Tabs
              value={activeTab}
              onChange={setActiveTab}
              tabs={[
                {value: 'overview', label: t('inventoryPage.demo.tabs.overview')},
                {value: 'guardians', label: t('inventoryPage.demo.tabs.guardians')},
                {value: 'fees', label: t('inventoryPage.demo.tabs.fees')},
              ]}
            >
              <p className="text-sm text-[var(--text-secondary)]">
                Active tab: <strong className="text-[var(--text-primary)]">{activeTab}</strong>
              </p>
            </Tabs>

            <div className="pt-4 border-t border-[var(--surface-border)]">
              <Stepper
                value={activeStep}
                onChange={setActiveStep}
                steps={[
                  {value: 1, label: t('inventoryPage.demo.steps.account')},
                  {value: 2, label: t('inventoryPage.demo.steps.mfa')},
                  {value: 3, label: t('inventoryPage.demo.steps.campus')},
                ]}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Overlays */}
      <Card title={t('inventoryPage.sections.overlays')}>
        <div className="flex flex-wrap gap-3">
          <Button
            label={t('inventoryPage.demo.openDialog')}
            onClick={() => setDialogOpen(true)}
          />
          <Button
            label={t('inventoryPage.demo.openDrawer')}
            variant="outlined"
            onClick={() => setDrawerOpen(true)}
          />
        </div>
      </Card>

      {/* DataTable & Screen States */}
      <Card title={t('inventoryPage.sections.uiStates')}>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['normal', t('inventoryPage.demo.stateTabNormal')],
                ['loading', t('inventoryPage.demo.stateTabLoading')],
                ['empty', t('inventoryPage.demo.stateTabEmpty')],
                ['error', t('inventoryPage.demo.stateTabError')],
                ['noPerm', t('inventoryPage.demo.stateTabNoPerm')],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                label={label}
                size="sm"
                severity={statePreview === key ? 'primary' : 'secondary'}
                variant={statePreview === key ? 'solid' : 'outlined'}
                onClick={() => setStatePreview(key)}
              />
            ))}
          </div>

          {statePreview === 'error' ? (
            <ErrorState onRetry={() => setStatePreview('normal')} />
          ) : statePreview === 'noPerm' ? (
            <NoPermissionState />
          ) : (
            <DataTable
              value={statePreview === 'empty' ? [] : SAMPLE_INVENTORY_ROWS}
              columns={columns}
              rowKey={(r) => r.id}
              loading={statePreview === 'loading'}
              paginator
              rows={3}
              first={pageFirst}
              totalRecords={statePreview === 'empty' ? 0 : 12}
              onPage={setPageFirst}
              emptyState={<EmptyState onAction={() => setStatePreview('normal')} />}
              mobileCardRender={(row) => (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {locale === 'am' ? row.nameAm : row.nameEn}
                      </p>
                      <p className="text-xs font-mono text-[var(--text-muted)]">
                        {row.studentNumber} · {row.grade}
                      </p>
                    </div>
                    <MoneyDisplay amount={row.balance} className="font-semibold text-sm" />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <MaskedValue allowed={canSeeClinic}>
                      <span className="text-[var(--text-secondary)]">
                        {locale === 'am' ? row.clinicNoteAm : row.clinicNoteEn}
                      </span>
                    </MaskedValue>
                  </div>
                </div>
              )}
            />
          )}
        </div>
      </Card>

      <Dialog
        visible={dialogOpen}
        onHide={() => setDialogOpen(false)}
        header={t('inventoryPage.demo.dialogTitle')}
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setDialogOpen(false)} />
            <Button
              label={t('common.confirm')}
              onClick={() => {
                setDialogOpen(false);
                toast.add({
                  severity: 'success',
                  summary: t('inventoryPage.demo.toastSuccessSummary'),
                });
              }}
            />
          </>
        }
      >
        <p>{t('inventoryPage.demo.dialogBody')}</p>
      </Dialog>

      <Drawer
        visible={drawerOpen}
        onHide={() => setDrawerOpen(false)}
        header={t('inventoryPage.demo.drawerTitle')}
        position="right"
        closeLabel={t('common.close')}
      >
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {t('inventoryPage.demo.drawerBody')}
        </p>
      </Drawer>
    </div>
  );
};
