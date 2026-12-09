import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Lock,
  Mail,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {Button, Card, InputText, Message, Tabs, Tag, useToast} from '../../components/prime';
import {useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';

const RECOVERY_CODES = [
  'SLM-9482-K1',
  'SLM-3019-P4',
  'SLM-7721-M8',
  'SLM-1560-R2',
  'SLM-6204-V7',
  'SLM-8835-C9',
  'SLM-4190-T3',
  'SLM-2746-N5',
  'SLM-5318-H6',
  'SLM-0693-B2',
];

export const PasswordPolicyChecklist: React.FC<{password: string; username?: string}> = ({
  password,
  username = 'dawit.tesfaye',
}) => {
  const {t} = useI18n();
  const checks = [
    {ok: password.length >= 12, label: t('cep.auth.policy.minLength')},
    {ok: /[A-Z]/.test(password), label: t('cep.auth.policy.uppercase')},
    {ok: /[a-z]/.test(password), label: t('cep.auth.policy.lowercase')},
    {ok: /\d/.test(password), label: t('cep.auth.policy.digit')},
    {ok: /[^A-Za-z0-9]/.test(password), label: t('cep.auth.policy.symbol')},
    {
      ok: password.length > 0 && !password.toLowerCase().includes(username.toLowerCase().split('.')[0]),
      label: t('cep.auth.policy.noUsername'),
    },
  ];

  return (
    <ul className="space-y-1.5 text-xs border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 bg-[var(--surface-subtle)]/40">
      {checks.map((c, idx) => (
        <li
          key={idx}
          className={`flex items-center gap-2 ${
            c.ok ? 'text-[var(--status-success-text)] font-medium' : 'text-[var(--text-muted)]'
          }`}
        >
          {c.ok ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{c.label}</span>
        </li>
      ))}
    </ul>
  );
};

export const AuthFlowsView: React.FC = () => {
  const {t} = useI18n();
  const toast = useToast();
  const {logAuditEvent} = useAdminState();

  const [mode, setMode] = useState('signin');

  // Sign-in state
  const [username, setUsername] = useState('dawit.tesfaye@selam.edu.et');
  const [password, setPassword] = useState('Selam@2019EC!');
  const [showNewDeviceNotice, setShowNewDeviceNotice] = useState(true);
  const [showUnavailablePreview, setShowUnavailablePreview] = useState(false);

  // MFA challenge state
  const [useRecoveryMode, setUseRecoveryMode] = useState(false);
  const [challengeCode, setChallengeCode] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');

  // MFA enrolment state
  const [enrollCode, setEnrollCode] = useState('');
  const [enrollVerified, setEnrollVerified] = useState(false);

  // Forgot password state
  const [forgotInput, setForgotInput] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  // Set new password state
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  // Invite acceptance state
  const [inviteOtp, setInviteOtp] = useState('');
  const [invitePwd, setInvitePwd] = useState('');
  const [inviteAccepted, setInviteAccepted] = useState(false);

  const policyValid = useMemo(
    () =>
      newPwd.length >= 12 &&
      /[A-Z]/.test(newPwd) &&
      /[a-z]/.test(newPwd) &&
      /\d/.test(newPwd) &&
      /[^A-Za-z0-9]/.test(newPwd),
    [newPwd],
  );

  const handleDownloadRecoveryCodes = () => {
    const blob = new Blob(
      [`Selam Academy ERP — MFA Recovery Codes\nGenerated: 2019 EC\n\n${RECOVERY_CODES.join('\n')}\n`],
      {type: 'text/plain;charset=utf-8'},
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selam-erp-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.add({severity: 'success', summary: t('cep.auth.recoveryDownloaded')});
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {t('cep.auth.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {t('cep.auth.subtitle')}
        </p>
      </div>

      <Card>
        <Tabs
          value={mode}
          onChange={setMode}
          tabs={[
            {value: 'signin', label: t('cep.auth.tabs.signIn')},
            {value: 'challenge', label: t('cep.auth.tabs.mfaChallenge')},
            {value: 'enroll', label: t('cep.auth.tabs.mfaEnroll')},
            {value: 'forgot', label: t('cep.auth.tabs.forgotPassword')},
            {value: 'setpwd', label: t('cep.auth.tabs.setPassword')},
            {value: 'invite', label: t('cep.auth.tabs.inviteAccept')},
          ]}
        >
          {mode === 'signin' && (
            <div className="max-w-md mx-auto py-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Tag value="selam.ethioschool.et" severity="info" />
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnavailablePreview}
                    onChange={(e) => setShowUnavailablePreview(e.target.checked)}
                    className="accent-[var(--brand-primary)]"
                  />
                  <span>{t('cep.auth.previewSuspendedTenant')}</span>
                </label>
              </div>

              {showUnavailablePreview ? (
                <div className="p-6 rounded-[var(--radius-lg)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/40 text-center space-y-2">
                  <AlertTriangle className="h-8 w-8 mx-auto text-[var(--status-danger-text)]" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {t('cep.auth.temporarilyUnavailableTitle')}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {t('cep.auth.temporarilyUnavailableDesc')}
                  </p>
                </div>
              ) : (
                <>
                  {showNewDeviceNotice && (
                    <Message
                      severity="info"
                      closable
                      onClose={() => setShowNewDeviceNotice(false)}
                    >
                      <div>
                        <p className="font-semibold text-xs">{t('cep.auth.newDeviceTitle')}</p>
                        <p className="text-xs">{t('cep.auth.newDeviceBody')}</p>
                      </div>
                    </Message>
                  )}

                  <InputText
                    id="signin-user"
                    label={t('cep.auth.usernameOrEmail')}
                    value={username}
                    onChange={setUsername}
                    required
                  />
                  <InputText
                    id="signin-pwd"
                    type="password"
                    label={t('cep.auth.password')}
                    value={password}
                    onChange={setPassword}
                    required
                  />
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-[var(--brand-primary-text)] hover:underline cursor-pointer"
                    >
                      {t('cep.auth.forgotLink')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('invite')}
                      className="text-[var(--text-secondary)] hover:underline cursor-pointer"
                    >
                      {t('cep.auth.haveInvite')}
                    </button>
                  </div>
                  <Button
                    label={t('cep.auth.signInBtn')}
                    fluid
                    onClick={() => {
                      logAuditEvent({
                        module: 'Authentication',
                        action: 'sign-in',
                        entityType: 'Session',
                        entityId: 'sess-preview',
                        summaryEn: `Password verified for ${username}; MFA challenge initiated`,
                        summaryAm: `ለ${username} የይለፍ ቃል ተረጋግጧል፤ የMFA ኮድ ተጠይቋል`,
                      });
                      setMode('challenge');
                    }}
                  />
                </>
              )}
            </div>
          )}

          {mode === 'challenge' && (
            <div className="max-w-md mx-auto py-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-full bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)] flex items-center justify-center">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {useRecoveryMode ? t('cep.auth.recoveryChallengeTitle') : t('cep.auth.mfaChallengeTitle')}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {useRecoveryMode ? t('cep.auth.recoveryChallengeDesc') : t('cep.auth.mfaChallengeDesc')}
                  </p>
                </div>
              </div>

              {useRecoveryMode ? (
                <InputText
                  id="mfa-recovery-input"
                  label={t('cep.auth.recoveryCodeLabel')}
                  value={recoveryInput}
                  onChange={setRecoveryInput}
                  placeholder="SLM-9482-K1"
                  required
                />
              ) : (
                <InputText
                  id="mfa-totp-input"
                  label={t('cep.shared.mfa.codeLabel')}
                  value={challengeCode}
                  onChange={(v) => setChallengeCode(v.replace(/\D/g, '').slice(0, 6))}
                  placeholder="482910"
                  maxLength={6}
                  inputMode="numeric"
                  required
                />
              )}

              <Button
                label={t('cep.auth.verifySignInBtn')}
                fluid
                onClick={() => {
                  if (useRecoveryMode ? recoveryInput.trim().length >= 8 : /^\d{6}$/.test(challengeCode)) {
                    toast.add({severity: 'success', summary: t('cep.auth.mfaSuccessToast')});
                  } else {
                    toast.add({severity: 'error', summary: t('cep.shared.mfa.invalidCode')});
                  }
                }}
              />

              <button
                type="button"
                onClick={() => setUseRecoveryMode((p) => !p)}
                className="text-xs text-[var(--brand-primary-text)] hover:underline cursor-pointer block mx-auto"
              >
                {useRecoveryMode ? t('cep.auth.useAuthenticatorApp') : t('cep.auth.useRecoveryCode')}
              </button>
            </div>
          )}

          {mode === 'enroll' && (
            <div className="max-w-2xl mx-auto py-4 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  1. {t('cep.auth.scanQrTitle')}
                </h2>
                <div className="p-4 border border-[var(--surface-border)] rounded-[var(--radius-lg)] bg-white inline-flex flex-col items-center gap-3">
                  {/* Deterministic crisp inline SVG QR representation */}
                  <svg width="136" height="136" viewBox="0 0 136 136" aria-label="Authenticator QR Code">
                    <rect width="136" height="136" fill="#ffffff" />
                    <rect x="8" y="8" width="36" height="36" fill="none" stroke="#0f172a" strokeWidth="6" />
                    <rect x="18" y="18" width="16" height="16" fill="#0f172a" />
                    <rect x="92" y="8" width="36" height="36" fill="none" stroke="#0f172a" strokeWidth="6" />
                    <rect x="102" y="18" width="16" height="16" fill="#0f172a" />
                    <rect x="8" y="92" width="36" height="36" fill="none" stroke="#0f172a" strokeWidth="6" />
                    <rect x="18" y="102" width="16" height="16" fill="#0f172a" />
                    <path d="M56 12h12v12H56zM72 24h12v12H72zM56 44h24v12H56zM12 56h12v24H12zM36 60h12v12H36zM60 64h16v16H60zM92 56h24v12H92zM56 92h12v12H56zM76 84h16v12H76zM100 92h24v12h-24zM60 112h20v12H60zM92 112h16v12H92z" fill="#0f172a" />
                  </svg>
                  <div className="flex items-center gap-2 text-xs font-mono bg-[var(--surface-subtle)] px-2.5 py-1.5 rounded-[var(--radius-sm)]">
                    <span>JBSW Y3DP EHPK 3PXP</span>
                    <button
                      type="button"
                      aria-label="Copy manual key"
                      onClick={() => toast.add({severity: 'info', summary: t('cep.auth.keyCopied')})}
                      className="text-[var(--brand-primary-text)] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <InputText
                  id="enroll-verify-code"
                  label={t('cep.auth.verifyFirstCode')}
                  value={enrollCode}
                  onChange={(v) => setEnrollCode(v.replace(/\D/g, '').slice(0, 6))}
                  placeholder="482910"
                  maxLength={6}
                  inputMode="numeric"
                />
                <Button
                  label={enrollVerified ? t('cep.auth.enrolledBadge') : t('cep.auth.activateMfaBtn')}
                  icon={<ShieldCheck className="h-4 w-4" />}
                  disabled={enrollVerified}
                  onClick={() => {
                    if (/^\d{6}$/.test(enrollCode)) {
                      setEnrollVerified(true);
                      toast.add({severity: 'success', summary: t('cep.auth.mfaEnrolledToast')});
                    } else {
                      toast.add({severity: 'error', summary: t('cep.shared.mfa.invalidCode')});
                    }
                  }}
                />
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. {t('cep.auth.recoveryCodesTitle')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t('cep.auth.recoveryCodesDesc')}
                </p>
                <div className="grid grid-cols-2 gap-2 p-3 border border-[var(--surface-border)] rounded-[var(--radius-md)] bg-[var(--surface-subtle)]/40 font-mono text-xs">
                  {RECOVERY_CODES.map((rc) => (
                    <div key={rc} className="px-2 py-1 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-sm)] text-center">
                      {rc}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    label={t('cep.auth.downloadCodes')}
                    size="sm"
                    variant="outlined"
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={handleDownloadRecoveryCodes}
                  />
                  <Button
                    label={t('cep.auth.printCodes')}
                    size="sm"
                    variant="outlined"
                    severity="secondary"
                    icon={<Printer className="h-3.5 w-3.5" />}
                    onClick={() => window.print()}
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="max-w-md mx-auto py-4 space-y-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t('cep.auth.forgotTitle')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t('cep.auth.forgotDesc')}
              </p>
              <InputText
                id="forgot-email"
                label={t('cep.auth.usernameOrEmail')}
                value={forgotInput}
                onChange={setForgotInput}
                placeholder="name@selam.edu.et"
              />
              <Button
                label={t('cep.auth.sendResetBtn')}
                fluid
                icon={<Mail className="h-4 w-4" />}
                onClick={() => setForgotSubmitted(true)}
              />
              {forgotSubmitted && (
                <Message severity="success">
                  {t('cep.auth.forgotIdenticalSuccess')}
                </Message>
              )}
            </div>
          )}

          {mode === 'setpwd' && (
            <div className="max-w-md mx-auto py-4 space-y-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t('cep.auth.setPwdTitle')}
              </h2>
              <InputText
                id="set-new-pwd"
                type="password"
                label={t('common.newPassword')}
                value={newPwd}
                onChange={setNewPwd}
                required
              />
              <PasswordPolicyChecklist password={newPwd} />
              <InputText
                id="set-confirm-pwd"
                type="password"
                label={t('common.confirmPassword')}
                value={confirmPwd}
                onChange={setConfirmPwd}
                invalid={confirmPwd.length > 0 && confirmPwd !== newPwd}
                errorText={confirmPwd.length > 0 && confirmPwd !== newPwd ? t('cep.auth.pwdMismatch') : undefined}
                required
              />
              <Button
                label={t('cep.auth.saveNewPwdBtn')}
                fluid
                disabled={!policyValid || newPwd !== confirmPwd}
                icon={<KeyRound className="h-4 w-4" />}
                onClick={() => toast.add({severity: 'success', summary: t('shell.passwordUpdatedToast')})}
              />
            </div>
          )}

          {mode === 'invite' && (
            <div className="max-w-md mx-auto py-4 space-y-4">
              <Message severity="info">{t('cep.auth.inviteWelcome')}</Message>
              <InputText
                id="invite-otp"
                label={t('cep.auth.inviteVerifyCodeLabel')}
                value={inviteOtp}
                onChange={(v) => setInviteOtp(v.replace(/\D/g, '').slice(0, 6))}
                placeholder="619204"
                maxLength={6}
                inputMode="numeric"
                required
              />
              <InputText
                id="invite-pwd"
                type="password"
                label={t('common.newPassword')}
                value={invitePwd}
                onChange={setInvitePwd}
                required
              />
              <PasswordPolicyChecklist password={invitePwd} />
              <Button
                label={t('cep.auth.acceptInviteBtn')}
                fluid
                icon={<Lock className="h-4 w-4" />}
                onClick={() => {
                  setInviteAccepted(true);
                  toast.add({severity: 'success', summary: t('cep.auth.inviteAcceptedToast')});
                  setMode('enroll');
                }}
              />
              {inviteAccepted && (
                <div className="flex items-center gap-2 text-xs text-[var(--status-success-text)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{t('cep.auth.inviteAcceptedToast')}</span>
                </div>
              )}
            </div>
          )}
        </Tabs>
      </Card>
    </div>
  );
};
