import React, {useState} from 'react';
import {AlertTriangle, KeyRound, ShieldCheck} from 'lucide-react';
import {Button, Dialog, InputText, Message} from '../prime';
import {useI18n} from '../../i18n';

interface StepUpMfaDialogProps {
  visible: boolean;
  onHide: () => void;
  actionLabel: string;
  onVerified: () => void;
}

export const StepUpMfaDialog: React.FC<StepUpMfaDialogProps> = ({
  visible,
  onHide,
  actionLabel,
  onVerified,
}) => {
  const {t} = useI18n();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t('cep.shared.mfa.invalidCode'));
      return;
    }
    setError('');
    setCode('');
    onVerified();
  };

  return (
    <Dialog
      visible={visible}
      onHide={() => {
        setCode('');
        setError('');
        onHide();
      }}
      header={
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--brand-primary-text)]" aria-hidden="true" />
          <span>{t('cep.shared.mfa.stepUpTitle')}</span>
        </span>
      }
      footer={
        <>
          <Button
            label={t('common.cancel')}
            variant="outlined"
            severity="secondary"
            onClick={() => {
              setCode('');
              setError('');
              onHide();
            }}
          />
          <Button
            label={t('cep.shared.mfa.verifyAndRun')}
            icon={<KeyRound className="h-4 w-4" />}
            onClick={handleConfirm}
          />
        </>
      }
    >
      <div className="space-y-4">
        <Message severity="warn">
          {t('cep.shared.mfa.stepUpDesc', {action: actionLabel})}
        </Message>
        <InputText
          id="stepup-mfa-code"
          label={t('cep.shared.mfa.codeLabel')}
          placeholder="482910"
          maxLength={6}
          inputMode="numeric"
          value={code}
          onChange={(val) => {
            setCode(val.replace(/\D/g, '').slice(0, 6));
            if (error) setError('');
          }}
          invalid={Boolean(error)}
          errorText={error}
          helperText={t('cep.shared.mfa.demoHint')}
          required
        />
      </div>
    </Dialog>
  );
};

interface ConfirmDeactivateDialogProps {
  visible: boolean;
  onHide: () => void;
  title: string;
  warningText: string;
  confirmLabel: string;
  requiresStepUp?: boolean;
  onConfirm: (reason: string) => void;
}

export const ConfirmDeactivateDialog: React.FC<ConfirmDeactivateDialogProps> = ({
  visible,
  onHide,
  title,
  warningText,
  confirmLabel,
  requiresStepUp = true,
  onConfirm,
}) => {
  const {t} = useI18n();
  const [reason, setReason] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [reasonErr, setReasonErr] = useState('');
  const [mfaErr, setMfaErr] = useState('');

  const resetAndHide = () => {
    setReason('');
    setMfaCode('');
    setReasonErr('');
    setMfaErr('');
    onHide();
  };

  const handleSubmit = () => {
    let valid = true;
    if (reason.trim().length < 5) {
      setReasonErr(t('cep.shared.deactivate.reasonRequired'));
      valid = false;
    }
    if (requiresStepUp && !/^\d{6}$/.test(mfaCode.trim())) {
      setMfaErr(t('cep.shared.mfa.invalidCode'));
      valid = false;
    }
    if (!valid) return;
    const finalReason = reason.trim();
    setReason('');
    setMfaCode('');
    setReasonErr('');
    setMfaErr('');
    onConfirm(finalReason);
  };

  return (
    <Dialog
      visible={visible}
      onHide={resetAndHide}
      header={
        <span className="inline-flex items-center gap-2 text-[var(--status-danger-text)]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <span>{title}</span>
        </span>
      }
      footer={
        <>
          <Button
            label={t('common.cancel')}
            variant="outlined"
            severity="secondary"
            onClick={resetAndHide}
          />
          <Button
            label={confirmLabel}
            severity="danger"
            onClick={handleSubmit}
          />
        </>
      }
    >
      <div className="space-y-4">
        <Message severity="danger">{warningText}</Message>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="deactivate-reason-input" className="text-sm font-medium text-[var(--text-primary)]">
            {t('cep.shared.deactivate.reasonLabel')}
            <span className="text-[var(--status-danger-text)] ml-1" aria-hidden="true">*</span>
          </label>
          <textarea
            id="deactivate-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonErr) setReasonErr('');
            }}
            placeholder={t('cep.shared.deactivate.reasonPlaceholder')}
            className={`w-full rounded-[var(--radius-md)] border p-3 text-sm bg-[var(--surface-card)] text-[var(--text-primary)] ${
              reasonErr ? 'border-[var(--status-danger-text)]' : 'border-[var(--surface-border-strong)]'
            }`}
          />
          {reasonErr && (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
              {reasonErr}
            </p>
          )}
        </div>

        {requiresStepUp && (
          <InputText
            id="deactivate-mfa-code"
            label={t('cep.shared.mfa.codeLabel')}
            placeholder="482910"
            maxLength={6}
            inputMode="numeric"
            value={mfaCode}
            onChange={(val) => {
              setMfaCode(val.replace(/\D/g, '').slice(0, 6));
              if (mfaErr) setMfaErr('');
            }}
            invalid={Boolean(mfaErr)}
            errorText={mfaErr}
            helperText={t('cep.shared.mfa.demoHint')}
            required
          />
        )}
      </div>
    </Dialog>
  );
};
