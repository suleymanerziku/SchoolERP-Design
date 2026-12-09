/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useState} from 'react';
import {I18nProvider, useI18n} from './i18n';
import {ToastProvider, useToast} from './components/prime';
import {AdminStateProvider, useAdminState} from './context/AdminStateContext';
import {AppShell, TenantRouteId} from './components/shell/AppShell';
import {OperatorRoute, OperatorShell} from './components/shell/OperatorShell';
import {ApprovalReviewDrawer} from './components/admin';
import {TenantsListView} from './views/operator/TenantsListView';
import {NewTenantWizardView} from './views/operator/NewTenantWizardView';
import {TenantDetailView} from './views/operator/TenantDetailView';
import {CampusesView} from './views/admin/CampusesView';
import {CampusDetailView} from './views/admin/CampusDetailView';
import {UsersView} from './views/admin/UsersView';
import {UserDetailView} from './views/admin/UserDetailView';
import {RolesView} from './views/admin/RolesView';
import {RoleDetailView} from './views/admin/RoleDetailView';
import {AuditViewerView} from './views/admin/AuditViewerView';
import {AuthFlowsView} from './views/admin/AuthFlowsView';
import {MyProfileView} from './views/admin/MyProfileView';
import {SettingsView} from './views/admin/SettingsView';
import {ModulesView} from './views/admin/ModulesView';
import {NumberingView} from './views/admin/NumberingView';
import {NumberingDetailView} from './views/admin/NumberingDetailView';
import {LanguagesView} from './views/admin/LanguagesView';
import {CalendarView} from './views/admin/CalendarView';
import {ReferenceDataView} from './views/admin/ReferenceDataView';
import {JobsView} from './views/admin/JobsView';
import {JobDetailView} from './views/admin/JobDetailView';
import {IntegrationMonitorView} from './views/admin/IntegrationMonitorView';
import {
  BRAND_PRESETS,
  BrandPresetId,
  DesignTokensView,
} from './views/DesignTokensView';
import {ComponentInventoryView} from './views/ComponentInventoryView';
import {PendingApproval} from './types/admin';

const PrototypeAppContent: React.FC = () => {
  const {t} = useI18n();
  const toast = useToast();
  const {
    isOperator,
    setApprovals,
    setUsers,
    setRoles,
    setModules,
    setAcademicYears,
    logAuditEvent,
    activeRole,
  } = useAdminState();

  // Operator routes
  const [operatorRoute, setOperatorRoute] = useState<OperatorRoute>('list');
  const [selectedTenantId, setSelectedTenantId] = useState<string>('ten-selam');
  const [openProvisioningModal, setOpenProvisioningModal] = useState(false);

  // Tenant routes
  const [tenantRoute, setTenantRoute] = useState<TenantRouteId>('adminCampuses');
  const [selectedCampusId, setSelectedCampusId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [selectedNumberingId, setSelectedNumberingId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Shared Approval Review Drawer
  const [reviewApproval, setReviewApproval] = useState<PendingApproval | null>(null);

  const [brandPreset, setBrandPreset] = useState<BrandPresetId>('teal');

  useEffect(() => {
    const preset = BRAND_PRESETS[brandPreset];
    const root = document.documentElement.style;
    root.setProperty('--brand-primary', preset.primary);
    root.setProperty('--brand-primary-hover', preset.hover);
    root.setProperty('--brand-primary-active', preset.active);
    root.setProperty('--brand-primary-soft', preset.soft);
    root.setProperty('--brand-primary-border', preset.border);
    root.setProperty('--brand-primary-text', preset.text);
    root.setProperty('--brand-ring', preset.ring);
  }, [brandPreset]);

  // Clear detail sub-views if role loses access
  useEffect(() => {
    if (activeRole === 'registrar' && (tenantRoute === 'adminRoles' || tenantRoute === 'adminAudit')) {
      setTenantRoute('adminCampuses');
      setSelectedCampusId(null);
      setSelectedUserId(null);
      setSelectedRoleId(null);
    }
  }, [activeRole, tenantRoute]);

  const handleTenantNavigate = (route: TenantRouteId) => {
    setTenantRoute(route);
    setSelectedCampusId(null);
    setSelectedUserId(null);
    setSelectedRoleId(null);
    setSelectedNumberingId(null);
    setSelectedJobId(null);
  };

  const handleApprovalDecision = (
    approvalId: string,
    decision: 'Approved' | 'Rejected',
    comment: string,
  ) => {
    const target = reviewApproval;
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === approvalId
          ? {...a, status: decision, decisionComment: comment, decidedBy: activeRole}
          : a,
      ),
    );
    if (decision === 'Approved' && target) {
      if (target.type === 'MfaReset') {
        setUsers((prev) =>
          prev.map((u) => (u.id === target.targetEntityId ? {...u, mfaEnabled: false} : u)),
        );
      }
      if (target.type === 'PrivilegedRoleAssignment') {
        const ids = target.targetEntityIds && target.targetEntityIds.length > 0
          ? target.targetEntityIds
          : [target.targetEntityId];
        const roleLabel = target.roleNameToAssign ?? 'Finance Approver 🔐';
        const cleanRoleName = roleLabel.replace(/\s*🔐$/, '');
        setUsers((prev) =>
          prev.map((u) =>
            ids.includes(u.id)
              ? {
                  ...u,
                  hasPrivilegedRole: true,
                  roles: u.roles.some((r) => r.toLowerCase().includes(cleanRoleName.toLowerCase()))
                    ? u.roles
                    : [...u.roles, roleLabel],
                  campuses:
                    target.campus !== 'TENANT' && !u.campuses.includes(target.campus)
                      ? [...u.campuses, target.campus]
                      : u.campuses,
                }
              : u,
          ),
        );
        setRoles((prev) =>
          prev.map((r) =>
            r.id === target.targetEntityId || r.nameEn.toLowerCase() === cleanRoleName.toLowerCase()
              ? {...r, usersCount: r.usersCount + ids.length}
              : r,
          ),
        );
      }
      if (target.type === 'ModuleEnablement' && target.moduleMeta) {
        const {moduleId, campus, targetStatus, effectiveFrom} = target.moduleMeta;
        setModules((prev) =>
          prev.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  campusStates: {
                    ...m.campusStates,
                    [campus]: {
                      status: targetStatus,
                      dateEth: targetStatus === 'Inactive' ? undefined : effectiveFrom,
                      version: m.campusStates[campus].version + 1,
                    },
                  },
                }
              : m,
          ),
        );
      }
      if (target.type === 'AcademicYearClose' && target.yearCloseMeta) {
        setAcademicYears((prev) =>
          prev.map((y) =>
            y.id === target.yearCloseMeta!.yearId ? {...y, status: 'Closed'} : y,
          ),
        );
      }
    } else if (decision === 'Rejected' && target?.type === 'ModuleEnablement' && target.moduleMeta) {
      const {moduleId, campus, targetStatus} = target.moduleMeta;
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? {
                ...m,
                campusStates: {
                  ...m.campusStates,
                  [campus]: {
                    ...m.campusStates[campus],
                    status: targetStatus === 'Inactive' ? 'Active' : 'Inactive',
                  },
                },
              }
            : m,
        ),
      );
    }

    logAuditEvent({
      module: 'Administration',
      action: 'approve',
      entityType: target?.type ?? 'Approval',
      entityId: approvalId,
      campus: target?.campus === 'TENANT' ? 'TENANT' : target?.campus ?? 'TENANT',
      summaryEn: `${decision} request "${target?.titleEn ?? approvalId}": ${comment}`,
      summaryAm: `ጥያቄው ${decision === 'Approved' ? 'ጸድቋል' : 'ውድቅ ተደርጓል'}፡ ${comment}`,
      diffs: [
        {field: 'status', oldValue: 'Pending approval', newValue: decision},
        {field: 'comment', oldValue: '—', newValue: comment},
      ],
    });
    setReviewApproval(null);
    toast.add({
      severity: decision === 'Approved' ? 'success' : 'warn',
      summary: t(
        decision === 'Approved'
          ? 'cep.shared.pendingApproval.approvedToast'
          : 'cep.shared.pendingApproval.rejectedToast',
      ),
    });
  };

  if (isOperator) {
    return (
      <OperatorShell
        activeRoute={operatorRoute}
        onNavigate={(route, tenantId) => {
          setOperatorRoute(route);
          if (tenantId) setSelectedTenantId(tenantId);
          setOpenProvisioningModal(false);
        }}
      >
        {operatorRoute === 'list' && (
          <TenantsListView
            onOpenNew={() => setOperatorRoute('new')}
            onOpenDetail={(tid, openProv) => {
              setSelectedTenantId(tid);
              setOpenProvisioningModal(Boolean(openProv));
              setOperatorRoute('detail');
            }}
          />
        )}
        {operatorRoute === 'new' && (
          <NewTenantWizardView
            onBack={() => setOperatorRoute('list')}
            onCreated={(tid) => {
              setSelectedTenantId(tid);
              setOpenProvisioningModal(false);
              setOperatorRoute('detail');
            }}
          />
        )}
        {operatorRoute === 'detail' && (
          <TenantDetailView
            tenantId={selectedTenantId}
            initialProvisioningOpen={openProvisioningModal}
            onBack={() => setOperatorRoute('list')}
          />
        )}
      </OperatorShell>
    );
  }

  return (
    <AppShell activeRoute={tenantRoute} onNavigate={handleTenantNavigate}>
      {tenantRoute === 'adminCampuses' &&
        (selectedCampusId ? (
          <CampusDetailView
            campusId={selectedCampusId}
            onBack={() => setSelectedCampusId(null)}
          />
        ) : (
          <CampusesView onOpenDetail={setSelectedCampusId} />
        ))}

      {tenantRoute === 'adminUsers' &&
        (selectedUserId ? (
          <UserDetailView
            userId={selectedUserId}
            onBack={() => setSelectedUserId(null)}
            onReviewApproval={setReviewApproval}
          />
        ) : (
          <UsersView onOpenDetail={setSelectedUserId} />
        ))}

      {tenantRoute === 'adminRoles' &&
        (selectedRoleId ? (
          <RoleDetailView
            roleId={selectedRoleId}
            onBack={() => setSelectedRoleId(null)}
            onReviewApproval={setReviewApproval}
          />
        ) : (
          <RolesView
            onOpenDetail={setSelectedRoleId}
            onReviewApproval={setReviewApproval}
          />
        ))}

      {tenantRoute === 'adminSettings' && <SettingsView />}
      {tenantRoute === 'adminModules' && (
        <ModulesView onReviewApproval={setReviewApproval} />
      )}
      {tenantRoute === 'adminNumbering' &&
        (selectedNumberingId ? (
          <NumberingDetailView
            seqId={selectedNumberingId}
            onBack={() => setSelectedNumberingId(null)}
          />
        ) : (
          <NumberingView onOpenDetail={setSelectedNumberingId} />
        ))}
      {tenantRoute === 'adminLanguages' && <LanguagesView />}
      {tenantRoute === 'adminCalendar' && (
        <CalendarView onReviewApproval={setReviewApproval} />
      )}
      {tenantRoute === 'adminReferenceData' && <ReferenceDataView />}
      {tenantRoute === 'adminJobs' &&
        (selectedJobId ? (
          <JobDetailView
            jobId={selectedJobId}
            onBack={() => setSelectedJobId(null)}
          />
        ) : (
          <JobsView onOpenDetail={setSelectedJobId} />
        ))}
      {tenantRoute === 'adminIntegration' && <IntegrationMonitorView />}

      {tenantRoute === 'adminAudit' && <AuditViewerView />}
      {tenantRoute === 'adminAuthFlows' && <AuthFlowsView />}
      {tenantRoute === 'adminProfile' && (
        <MyProfileView onOpenAuthFlows={() => handleTenantNavigate('adminAuthFlows')} />
      )}

      {tenantRoute === 'designTokens' && (
        <DesignTokensView
          brandPreset={brandPreset}
          onChangeBrandPreset={setBrandPreset}
        />
      )}
      {tenantRoute === 'componentInventory' && (
        <ComponentInventoryView />
      )}

      <ApprovalReviewDrawer
        approval={reviewApproval}
        onHide={() => setReviewApproval(null)}
        onDecide={handleApprovalDecision}
      />
    </AppShell>
  );
};

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AdminStateProvider>
          <PrototypeAppContent />
        </AdminStateProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
