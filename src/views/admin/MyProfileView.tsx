import React, {useState} from 'react';
import {CheckCircle2, KeyRound, Laptop, LogOut, Mail, Phone, ShieldCheck} from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  InputText,
  Select,
  Tag,
  useToast,
} from '../../components/prime';
import {StepUpMfaDialog} from '../../components/admin';
import {PasswordPolicyChecklist} from './AuthFlowsView';
import {Locale, useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';
import {DEMO_ROLE_META} from '../../mock/adminData';

export const MyProfileView: React.FC<{onOpenAuthFlows?: () => void}> = ({onOpenAuthFlows}) => {
  const {t, locale, setLocale} = useI18n();
  const toast = useToast();
  const {activeRole, sessions, setSessions, logAuditEvent} = useAdminState();
  const profile = DEMO_ROLE_META[activeRole];

  const [calendarPref, setCalendarPref] = useState<'Ethiopian' | 'Gregorian' | 'Both'>('Both');
  const [emailVerified, setEmailVerified] = useState(true);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verifyDialogChannel, setVerifyDialogChannel] = useState<'email' | 'phone' | null>(null);
  const [verifyCode, setVerifyCode] = useState('');

  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [signOutAllOpen, setSignOutAllOpen] = useState(false);

  const handleVerifyContact = () => {
    if (!/^\d{6}$/.test(verifyCode)) return;
    if (verifyDialogChannel === 'email') setEmailVerified(true);
    if (verifyDialogChannel === 'phone') setPhoneVerified(true);
    setVerifyCode('');
    setVerifyDialogChannel(null);
    toast.add({severity: 'success', summary: t('cep.profile.contactVerifiedToast')});
  };

  const handleSignOutSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    logAuditEvent({
      module: 'Authentication',
      action: 'update',
      entityType: 'Session',
      entityId: sessionId,
      summaryEn: `Signed out session ${sessionId}`,
      summaryAm: `ክፍለ-ጊዜ ${sessionId} ተዘግቷል`,
    });
    toast.add({severity: 'info', summary: t('cep.profile.sessionEndedToast')});
  };

  const handleSignOutEverywhere = () => {
    setSessions((prev) => prev.filter((s) => s.current));
    setSignOutAllOpen(false);
    logAuditEvent({
      module: 'Authentication',
      action: 'update',
      entityType: 'Session',
      entityId: 'ALL',
      summaryEn: 'Signed out all other active sessions across devices',
      summaryAm: 'በሁሉም ሌሎች መሣሪያዎች ላይ የነበሩ ክፍለ-ጊዜዎች ተዘግተዋል',
    });
    toast.add({severity: 'success', summary: t('cep.profile.signedOutEverywhereToast')});
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {t('cep.profile.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {t('cep.profile.subtitle')}
        </p>
      </div>

      {/* Identity & Preferences */}
      <Card title={t('cep.profile.preferencesTitle')}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-[var(--text-muted)] block">{t('cep.profile.fullName')}</span>
            <p className="text-sm font-semibold text-[var(--text-primary)] mt-1">
              {profile.actorNameEn} · {profile.actorNameAm}
            </p>
          </div>
          <div>
            <span className="text-xs text-[var(--text-muted)] block">{t('app.roleLabel')}</span>
            <p className="text-sm font-semibold text-[var(--text-primary)] mt-1">
              {locale === 'am' ? profile.nameAm : profile.nameEn}
            </p>
          </div>

          <Select<Locale>
            id="profile-lang"
            label={t('cep.profile.languagePref')}
            value={locale}
            onChange={setLocale}
            options={[
              {label: 'English', value: 'en'},
              {label: 'አማርኛ', value: 'am'},
            ]}
          />

          <Select<'Ethiopian' | 'Gregorian' | 'Both'>
            id="profile-calendar"
            label={t('cep.profile.calendarPref')}
            value={calendarPref}
            onChange={setCalendarPref}
            options={[
              {label: t('cep.profile.calendarOptions.ethiopian'), value: 'Ethiopian'},
              {label: t('cep.profile.calendarOptions.gregorian'), value: 'Gregorian'},
              {label: t('cep.profile.calendarOptions.both'), value: 'Both'},
            ]}
          />
        </div>
      </Card>

      {/* Verified Contacts */}
      <Card title={t('cep.profile.contactsTitle')}>
        <div className="divide-y divide-[var(--surface-border)]">
          <div className="py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[var(--text-muted)]" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{profile.email}</p>
                <p className="text-xs text-[var(--text-muted)]">Email</p>
              </div>
            </div>
            {emailVerified ? (
              <Tag value={t('cep.profile.verified')} severity="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
            ) : (
              <Button label={t('cep.profile.verifyBtn')} size="sm" variant="outlined" onClick={() => setVerifyDialogChannel('email')} />
            )}
          </div>

          <div className="py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[var(--text-muted)]" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{profile.phone}</p>
                <p className="text-xs text-[var(--text-muted)]">SMS / Phone</p>
              </div>
            </div>
            {phoneVerified ? (
              <Tag value={t('cep.profile.verified')} severity="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
            ) : (
              <Button label={t('cep.profile.verifyBtn')} size="sm" variant="outlined" onClick={() => setVerifyDialogChannel('phone')} />
            )}
          </div>
        </div>
      </Card>

      {/* Security & MFA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title={t('cep.profile.changePasswordTitle')}>
          <div className="space-y-3">
            <InputText
              id="prof-new-pwd"
              type="password"
              label={t('common.newPassword')}
              value={newPwd}
              onChange={setNewPwd}
            />
            <PasswordPolicyChecklist password={newPwd} />
            <InputText
              id="prof-confirm-pwd"
              type="password"
              label={t('common.confirmPassword')}
              value={confirmPwd}
              onChange={setConfirmPwd}
            />
            <Button
              label={t('common.save')}
              icon={<KeyRound className="h-4 w-4" />}
              disabled={newPwd.length < 12 || newPwd !== confirmPwd}
              onClick={() => {
                setNewPwd('');
                setConfirmPwd('');
                toast.add({severity: 'success', summary: t('shell.passwordUpdatedToast')});
              }}
            />
          </div>
        </Card>

        <Card title={t('cep.profile.mfaStatusTitle')}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-[var(--text-secondary)]">{t('cep.profile.authenticatorApp')}</span>
              <Tag value={t('cep.auth.enrolledBadge')} severity="success" icon={<ShieldCheck className="h-3.5 w-3.5" />} />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {t('cep.profile.mfaBackupNote')}
            </p>
            {onOpenAuthFlows && (
              <Button
                label={t('cep.profile.manageMfaBtn')}
                variant="outlined"
                onClick={onOpenAuthFlows}
              />
            )}
          </div>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card
        title={t('cep.profile.sessionsTitle')}
        footer={
          <div className="flex justify-end">
            <Button
              label={`${t('cep.profile.signOutEverywhere')} 🔐`}
              severity="danger"
              variant="outlined"
              size="sm"
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => setSignOutAllOpen(true)}
            />
          </div>
        }
      >
        <div className="divide-y divide-[var(--surface-border)]">
          {sessions.map((sess) => (
            <div key={sess.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <Laptop className="h-4 w-4 text-[var(--text-muted)] mt-1 shrink-0" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{sess.device}</span>
                    {sess.current && <Tag value={t('cep.profile.currentSession')} severity="info" />}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {sess.browser} · {sess.location} · <span className="font-mono">{sess.ip}</span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{sess.lastSeen}</p>
                </div>
              </div>
              {!sess.current && (
                <Button
                  label={t('cep.profile.signOutSession')}
                  size="sm"
                  variant="outlined"
                  severity="secondary"
                  onClick={() => handleSignOutSession(sess.id)}
                />
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Verify Contact Dialog */}
      <Dialog
        visible={Boolean(verifyDialogChannel)}
        onHide={() => setVerifyDialogChannel(null)}
        header={t('cep.profile.verifyDialogTitle')}
        footer={
          <>
            <Button label={t('common.cancel')} variant="outlined" severity="secondary" onClick={() => setVerifyDialogChannel(null)} />
            <Button label={t('common.confirm')} onClick={handleVerifyContact} />
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">{t('cep.profile.verifyDialogDesc')}</p>
          <InputText
            id="verify-contact-code"
            label={t('cep.shared.mfa.codeLabel')}
            value={verifyCode}
            onChange={(v) => setVerifyCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            maxLength={6}
            inputMode="numeric"
          />
        </div>
      </Dialog>

      <StepUpMfaDialog
        visible={signOutAllOpen}
        onHide={() => setSignOutAllOpen(false)}
        actionLabel={t('cep.profile.signOutEverywhere')}
        onVerified={handleSignOutEverywhere}
      />
    </div>
  );
};
