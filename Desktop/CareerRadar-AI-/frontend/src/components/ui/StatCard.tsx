import type { ReactNode } from 'react';
import { Badge, type BadgeTone } from './Badge';
import { Card, CardBody } from './Card';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  badgeText?: string;
  badgeTone?: BadgeTone;
  icon: ReactNode;
}

export function StatCard({
  label,
  value,
  hint,
  badgeText,
  badgeTone = 'brand',
  icon,
}: StatCardProps) {
  return (
    <Card>
      <CardBody>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
            }}
          >
            {icon}
          </span>
          {badgeText ? <Badge tone={badgeTone}>{badgeText}</Badge> : null}
        </div>
        <div
          style={{
            fontSize: '0.875rem',
            color: 'var(--color-text-muted)',
            fontWeight: 500,
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: '1.85rem',
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            margin: '4px 0 6px',
            color: 'var(--color-text)',
          }}
        >
          {value}
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
          {hint}
        </div>
      </CardBody>
    </Card>
  );
}
