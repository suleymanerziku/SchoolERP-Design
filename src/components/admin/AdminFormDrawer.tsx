import React, {useState} from 'react';
import {AlertTriangle} from 'lucide-react';
import {Button, DatePicker, Dialog, Drawer, Tag} from '../prime';
import {useI18n} from '../../i18n';
import {EthDate} from '../../utils/ethiopianDate';

interface AdminFormDrawerProps {
  visible: boolean;
  onHide: () => void;
  title: string;
  isDirty?: boolean;
  versionNumber?: number;
  effectiveDate?: EthDate;
  onEffectiveDateChange?: (date: EthDate) => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  onSubmit: () => void;
  submitting?: boolean;
  children: React.ReactNode;
}

export const AdminFormDrawer: React.FC<AdminFormDrawerProps> = ({
  visible,
  onHide,
  title,
  isDirty = false,
  versionNumber,
  effectiveDate,
  onEffectiveDateChange,
  submitLabel,
  submitDisabled = false,
  onSubmit,
  submitting = false,
  children,
}) => {
  const {t} = useI18n();
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const attemptClose = () => {
    if (isDirty) {
      setDiscardDialogOpen(true);
    } else {
      onHide();
    }
  };

  return (
    <>
      <Drawer
        visible={visible}
        onHide={attemptClose}
        position="right"
        closeLabel={t('common.close')}
        header={
          <span className="inline-flex items-center gap-2">
            <span className="truncate">{title}</span>
            {versionNumber !== undefined && (
              <Tag value={`v${versionNumber}`} severity="info" className="font-mono" />
            )}
          </span>
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              label={t('common.cancel')}
              variant="outlined"
              severity="secondary"
              onClick={attemptClose}
            />
            <Button
              label={submitLabel ?? t('common.save')}
              disabled={submitDisabled}
              loading={submitting}
              onClick={onSubmit}
            />
          </div>
        }
      >
        <div className="space-y-5">
          {children}

          {effectiveDate && onEffectiveDateChange && (
            <div className="pt-4 border-t border-[var(--surface-border)]">
              <DatePicker
                id="form-effective-from"
                label={t('cep.shared.form.changesApplyFrom')}
                value={effectiveDate}
                onChange={onEffectiveDateChange}
              />
            </div>
          )}
        </div>
      </Drawer>

      <Dialog
        visible={discardDialogOpen}
        onHide={() => setDiscardDialogOpen(false)}
        header={
          <span className="inline-flex items-center gap-2 text-[var(--status-warning-text)]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <span>{t('cep.shared.form.unsavedTitle')}</span>
          </span>
        }
        footer={
          <>
            <Button
              label={t('cep.shared.form.keepEditing')}
              variant="outlined"
              severity="secondary"
              onClick={() => setDiscardDialogOpen(false)}
            />
            <Button
              label={t('cep.shared.form.discardChanges')}
              severity="danger"
              onClick={() => {
                setDiscardDialogOpen(false);
                onHide();
              }}
            />
          </>
        }
      >
        <p>{t('cep.shared.form.unsavedMessage')}</p>
      </Dialog>
    </>
  );
};
