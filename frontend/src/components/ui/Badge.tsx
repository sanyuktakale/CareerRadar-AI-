import type { ReactNode } from 'react';

export type BadgeTone = 'brand' | 'success' | 'warning' | 'info' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`cr-badge cr-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}
