import React from 'react';
import {Layers} from 'lucide-react';
import {Button, Card, Message} from '../components/prime';
import {useI18n} from '../i18n';
import {RouteId} from '../mock/shellData';

interface ScreenStubViewProps {
  screenTitle: string;
  onNavigate: (route: RouteId) => void;
}

export const ScreenStubView: React.FC<ScreenStubViewProps> = ({screenTitle, onNavigate}) => {
  const {t} = useI18n();

  return (
    <div className="max-w-2xl space-y-5">
      <Message severity="info">{t('stubPage.milestoneNotice')}</Message>
      <Card title={screenTitle}>
        <div className="space-y-4">
          <div className="h-12 w-12 rounded-[var(--radius-lg)] bg-[var(--brand-primary-soft)] border border-[var(--brand-primary-border)] flex items-center justify-center text-[var(--brand-primary-text)]">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t('stubPage.description', {screen: screenTitle})}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              label={t('stubPage.backToTokens')}
              onClick={() => onNavigate('designTokens')}
            />
            <Button
              label={t('stubPage.openInventory')}
              variant="outlined"
              onClick={() => onNavigate('componentInventory')}
            />
          </div>
        </div>
      </Card>
    </div>
  );
};
