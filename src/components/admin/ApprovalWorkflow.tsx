import React, {useState} from 'react';
import {CheckCircle2, Clock, Users, XCircle} from 'lucide-react';
import {Button, Drawer, InputText, Message} from '../prime';
import {PendingApproval} from '../../types/admin';
import {useI18n} from '../../i18n';
import {useAdminState} from '../../context/AdminStateContext';
import {DiffViewer} from './DiffViewer';
import {StatusTag} from './StatusTag';

interface PendingApprovalBannerProps {
  approval: PendingApproval;
  onReview: (approval: PendingApproval) => void;
}

export const PendingApprovalBanner: React.FC<PendingApprovalBannerProps> = ({
  approval,
  onReview,
}) => {
  const {t, locale} = useI18n();
  const {hasPermission} = useAdminState();

  return (
    <Message
      severity="warn"
      icon={<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />}
      action={
        hasPermission('cep.approvals.decide') ? (
          <Button
            label={t('cep.shared.pendingApproval.review')}
            size="sm"
            variant="outlined"
            severity="warn"
            onClick={() => onReview(approval)}
          />
        ) : undefined
      }
    >
      <div className="space-y-0.5">
        <p className="font-semibold">
          {t('cep.shared.pendingApproval.waitingFor', {role: approval.requiredApproverRole})}
        </p>
        <p className="text-xs opacity-90">
          {locale === 'am' ? approval.titleAm : approval.titleEn} · {approval.requesterName}
        </p>
      </div>
    </Message>
  );
};

interface ApprovalReviewDrawerProps {
  approval: PendingApproval | null;
  onHide: () => void;
  onDecide: (approvalId: string, decision: 'Approved' | 'Rejected', comment: string) => void;
}

export const ApprovalReviewDrawer: React.FC<ApprovalReviewDrawerProps> = ({
  approval,
  onHide,
  onDecide,
}) => {
  const {t, locale} = useI18n();
  const {activeRole, hasPermission} = useAdminState();
  const [comment, setComment] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [commentErr, setCommentErr] = useState('');
  const [mfaErr, setMfaErr] = useState('');

  if (!approval) return null;

  const isRequester = approval.requesterRole === activeRole;
  const canDecide = hasPermission('cep.approvals.decide') && !isRequester && approval.status === 'Pending approval';

  const handleDecision = (decision: 'Approved' | 'Rejected') => {
    let valid = true;
    if (decision === 'Rejected' && comment.trim().length < 3) {
      setCommentErr(t('cep.shared.pendingApproval.rejectCommentRequired'));
      valid = false;
    }
    if (!/^\d{6}$/.test(mfaCode.trim())) {
      setMfaErr(t('cep.shared.mfa.invalidCode'));
      valid = false;
    }
    if (!valid) return;

    const finalComment = comment.trim() || (decision === 'Approved' ? 'Approved via review drawer' : '');
    setComment('');
    setMfaCode('');
    setCommentErr('');
    setMfaErr('');
    onDecide(approval.id, decision, finalComment);
  };

  return (
    <Drawer
      visible={Boolean(approval)}
      onHide={onHide}
      position="right"
      closeLabel={t('common.close')}
      header={
        <span className="inline-flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--brand-primary-text)]" aria-hidden="true" />
          <span>{t('cep.shared.pendingApproval.drawerTitle')}</span>
        </span>
      }
      footer={
        canDecide ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              label={t('cep.shared.pendingApproval.reject')}
              severity="danger"
              variant="outlined"
              icon={<XCircle className="h-4 w-4" />}
              onClick={() => handleDecision('Rejected')}
            />
            <Button
              label={t('cep.shared.pendingApproval.approve')}
              severity="success"
              icon={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => handleDecision('Approved')}
            />
          </div>
        ) : (
          <Button label={t('common.close')} variant="outlined" severity="secondary" fluid onClick={onHide} />
        )
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <StatusTag status={approval.status === 'Rejected' ? 'Failed' : approval.status} />
            <span className="text-xs font-mono text-[var(--text-muted)]">{approval.id}</span>
          </div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {locale === 'am' ? approval.titleAm : approval.titleEn}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {t('cep.shared.pendingApproval.requestedBy')}: <strong>{approval.requesterName}</strong> · {approval.createdAtLabel}
          </p>
        </div>

        {isRequester && (
          <Message severity="danger">
            {t('cep.shared.pendingApproval.selfApprovalBlocked')}
          </Message>
        )}

        {!isRequester && !hasPermission('cep.approvals.decide') && (
          <Message severity="info">
            {t('cep.shared.pendingApproval.waitingFor', {role: approval.requiredApproverRole})}
          </Message>
        )}

        <div>
          <h4 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
            {t('cep.shared.pendingApproval.proposedChanges')}
          </h4>
          <DiffViewer diffs={approval.diffs} />
        </div>

        {canDecide && (
          <div className="space-y-4 pt-3 border-t border-[var(--surface-border)]">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="approval-comment" className="text-sm font-medium text-[var(--text-primary)]">
                {t('cep.shared.pendingApproval.commentLabel')}
              </label>
              <textarea
                id="approval-comment"
                rows={3}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (commentErr) setCommentErr('');
                }}
                placeholder={t('cep.shared.pendingApproval.commentPlaceholder')}
                className={`w-full rounded-[var(--radius-md)] border p-3 text-sm bg-[var(--surface-card)] text-[var(--text-primary)] ${
                  commentErr ? 'border-[var(--status-danger-text)]' : 'border-[var(--surface-border-strong)]'
                }`}
              />
              {commentErr && (
                <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
                  {commentErr}
                </p>
              )}
            </div>

            <InputText
              id="approval-mfa-code"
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
          </div>
        )}
      </div>
    </Drawer>
  );
};
