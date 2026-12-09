import React from 'react';
import {CheckCircle2, AlertTriangle, AlertCircle, Info} from 'lucide-react';
import {Card, EthDateDisplay, MoneyDisplay, Select, Tag} from '../components/prime';
import {useI18n} from '../i18n';

export type BrandPresetId = 'teal' | 'navy' | 'forest';

interface DesignTokensViewProps {
  brandPreset: BrandPresetId;
  onChangeBrandPreset: (preset: BrandPresetId) => void;
}

export const BRAND_PRESETS: Record<
  BrandPresetId,
  {
    primary: string;
    hover: string;
    active: string;
    soft: string;
    border: string;
    text: string;
    ring: string;
  }
> = {
  teal: {
    primary: '#0f766e',
    hover: '#0d665f',
    active: '#115e59',
    soft: '#f0fdfa',
    border: '#99f6e4',
    text: '#0f766e',
    ring: 'rgba(15, 118, 110, 0.35)',
  },
  navy: {
    primary: '#1d4ed8',
    hover: '#1e40af',
    active: '#1e3a8a',
    soft: '#eff6ff',
    border: '#bfdbfe',
    text: '#1d4ed8',
    ring: 'rgba(29, 78, 216, 0.35)',
  },
  forest: {
    primary: '#15803d',
    hover: '#166534',
    active: '#14532d',
    soft: '#f0fdf4',
    border: '#bbf7d0',
    text: '#15803d',
    ring: 'rgba(21, 128, 61, 0.35)',
  },
};

export const DesignTokensView: React.FC<DesignTokensViewProps> = ({
  brandPreset,
  onChangeBrandPreset,
}) => {
  const {t} = useI18n();

  const neutralTokens = [
    {token: '--surface-ground', hex: '#f8fafc', label: 'Page Canvas (60%)'},
    {token: '--surface-card', hex: '#ffffff', label: 'Card & Table Surface (30%)'},
    {token: '--surface-subtle', hex: '#f1f5f9', label: 'Table Header / Subtle Fill'},
    {token: '--surface-border', hex: '#e2e8f0', label: 'Hairline Divider'},
    {token: '--text-primary', hex: '#0f172a', label: 'Primary Ink (17.4:1)'},
    {token: '--text-secondary', hex: '#475569', label: 'Secondary Ink (7.5:1)'},
    {token: '--text-muted', hex: '#64748b', label: 'Muted Metadata (4.76:1)'},
  ];

  const spacingTokens = [
    {name: '--space-1', px: '4px'},
    {name: '--space-2', px: '8px'},
    {name: '--space-3', px: '12px'},
    {name: '--space-4', px: '16px'},
    {name: '--space-6', px: '24px'},
    {name: '--space-8', px: '32px'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t('tokensPage.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
            {t('tokensPage.subtitle')}
          </p>
        </div>

        <div className="w-full sm:w-72 shrink-0">
          <Select<BrandPresetId>
            id="runtime-brand-token"
            label={t('tokensPage.runtimeThemeLabel')}
            value={brandPreset}
            helperText={t('tokensPage.runtimeThemeHelp')}
            onChange={onChangeBrandPreset}
            options={[
              {label: t('shell.presets.teal'), value: 'teal'},
              {label: t('shell.presets.navy'), value: 'navy'},
              {label: t('shell.presets.forest'), value: 'forest'},
            ]}
          />
        </div>
      </div>

      {/* Color Palette */}
      <Card title={t('tokensPage.sections.colors')}>
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              {t('tokensPage.colorGroups.brand')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-md)] bg-[var(--brand-primary)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[var(--text-primary)] truncate">--brand-primary</p>
                  <p className="text-xs text-[var(--text-muted)]">{BRAND_PRESETS[brandPreset].primary}</p>
                </div>
              </div>
              <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-md)] bg-[var(--brand-primary-hover)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[var(--text-primary)] truncate">--brand-primary-hover</p>
                  <p className="text-xs text-[var(--text-muted)]">{BRAND_PRESETS[brandPreset].hover}</p>
                </div>
              </div>
              <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-md)] bg-[var(--brand-primary-soft)] border border-[var(--brand-primary-border)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[var(--text-primary)] truncate">--brand-primary-soft</p>
                  <p className="text-xs text-[var(--text-muted)]">{BRAND_PRESETS[brandPreset].soft}</p>
                </div>
              </div>
              <div className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)] flex items-center justify-center text-xs font-semibold shrink-0">
                  Aa
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[var(--text-primary)] truncate">--brand-on-primary</p>
                  <p className="text-xs text-[var(--text-muted)]">#ffffff (WCAG AA)</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              {t('tokensPage.colorGroups.neutrals')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {neutralTokens.map((item) => (
                <div
                  key={item.token}
                  className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex items-center gap-3"
                >
                  <div
                    className="h-10 w-10 rounded-[var(--radius-md)] border border-[var(--surface-border-strong)] shrink-0"
                    style={{backgroundColor: item.hex}}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[var(--text-primary)] truncate">{item.token}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{item.hex} · {item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              {t('tokensPage.colorGroups.semantic')}
            </h4>
            <div className="flex flex-wrap gap-3">
              <Tag value="Success / Confirmed" severity="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
              <Tag value="Warning / Pending" severity="warn" icon={<AlertTriangle className="h-3.5 w-3.5" />} />
              <Tag value="Danger / Overdue" severity="danger" icon={<AlertCircle className="h-3.5 w-3.5" />} />
              <Tag value="Info / Synced" severity="info" icon={<Info className="h-3.5 w-3.5" />} />
            </div>
          </div>
        </div>
      </Card>

      {/* Typography & Locale */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={t('tokensPage.sections.typography')}>
          <div className="space-y-4">
            <div className="pb-3 border-b border-[var(--surface-border)]">
              <p className="text-xs text-[var(--text-muted)] mb-1">
                Noto Sans Ethiopic + Noto Sans · 24px Bold
              </p>
              <p className="text-xl md:text-2xl font-bold text-[var(--text-primary)] leading-snug">
                {t('tokensPage.sampleEthiopicHeading')}
              </p>
            </div>
            <div className="pb-3 border-b border-[var(--surface-border)]">
              <p className="text-xs text-[var(--text-muted)] mb-1">
                Body 15px · Line height 1.6 (EN) / 1.75 (AM)
              </p>
              <p className="text-sm md:text-[15px] text-[var(--text-secondary)] leading-[1.75]">
                {t('tokensPage.sampleEthiopicBody')}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>Monospace IDs: <code className="font-mono text-[var(--text-primary)]">MAIN/2019/000412</code></span>
              <span>Tabular numbers: <span className="tabular-nums-money font-semibold text-[var(--text-primary)]">98.4% · 1,250.00</span></span>
            </div>
          </div>
        </Card>

        <Card title={t('tokensPage.sections.locale')}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--surface-border)]">
              <span className="text-sm text-[var(--text-secondary)]">{t('tokensPage.dateExampleLabel')}</span>
              <EthDateDisplay date={{year: 2019, month: 2, day: 3}} inlineSecondary />
            </div>
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--surface-border)]">
              <span className="text-sm text-[var(--text-secondary)]">{t('tokensPage.moneyExampleLabel')}</span>
              <MoneyDisplay amount={1250} className="font-semibold text-[var(--text-primary)]" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-[var(--text-secondary)]">Pagume (13th Month, Leap Check)</span>
              <EthDateDisplay date={{year: 2019, month: 13, day: 6}} inlineSecondary />
            </div>
          </div>
        </Card>
      </div>

      {/* Spacing, Radius & Touch Targets */}
      <Card title={t('tokensPage.sections.spacing')}>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {spacingTokens.map((sp) => (
            <div
              key={sp.name}
              className="border border-[var(--surface-border)] rounded-[var(--radius-md)] p-3 flex flex-col gap-2"
            >
              <div className="h-3 rounded-xs bg-[var(--brand-primary)]" style={{width: sp.px}} />
              <div className="text-xs font-mono text-[var(--text-primary)]">{sp.name}</div>
              <div className="text-xs text-[var(--text-muted)]">{sp.px}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-[var(--surface-border)] flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
          <span>Min Touch Target: <strong className="text-[var(--text-primary)]">44 × 44 px</strong></span>
          <span>Radius Scale: <strong className="text-[var(--text-primary)]">4 / 8 / 12 / 16 px</strong></span>
          <span>Mobile Baseline: <strong className="text-[var(--text-primary)]">360 px</strong></span>
          <span>Desktop Baseline: <strong className="text-[var(--text-primary)]">1440 px</strong></span>
        </div>
      </Card>
    </div>
  );
};
