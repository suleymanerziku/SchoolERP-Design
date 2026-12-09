import React from 'react';

export interface CardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  header,
  footer,
  children,
  className = '',
  bodyClassName = '',
}) => {
  return (
    <section
      className={`bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-xs)] ${className}`}
    >
      {header && <div className="border-b border-[var(--surface-border)]">{header}</div>}
      <div className={`p-4 md:p-5 ${bodyClassName}`}>
        {(title || subtitle) && (
          <div className="mb-3.5">
            {title && (
              <h3 className="text-base md:text-lg font-semibold text-[var(--text-primary)] leading-snug">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        )}
        <div>{children}</div>
      </div>
      {footer && (
        <div className="px-4 py-3 md:px-5 border-t border-[var(--surface-border)] bg-[var(--surface-subtle)]/40 rounded-b-[var(--radius-lg)]">
          {footer}
        </div>
      )}
    </section>
  );
};
