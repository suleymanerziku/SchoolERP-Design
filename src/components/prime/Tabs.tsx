import React from 'react';

export interface TabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  tabs: TabItem[];
  children?: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  value,
  onChange,
  tabs,
  children,
  className = '',
}) => {
  return (
    <div className={className}>
      <div
        role="tablist"
        className="flex items-center gap-1 overflow-x-auto border-b border-[var(--surface-border)] pb-px"
      >
        {tabs.map((tab) => {
          const isActive = tab.value === value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.value)}
              className={`min-h-[44px] px-3.5 py-2 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--brand-primary)] text-[var(--brand-primary-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--surface-border-strong)]'
              }`}
            >
              {tab.icon && <span aria-hidden="true">{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      {children && <div className="pt-4">{children}</div>}
    </div>
  );
};
