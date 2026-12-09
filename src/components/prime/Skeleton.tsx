import React from 'react';

export interface SkeletonProps {
  width?: string;
  height?: string;
  shape?: 'rectangle' | 'circle';
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '1rem',
  shape = 'rectangle',
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      style={{width, height}}
      className={`animate-pulse bg-[var(--surface-border)] ${
        shape === 'circle' ? 'rounded-full' : 'rounded-[var(--radius-sm)]'
      } ${className}`}
    />
  );
};
