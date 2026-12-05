import { Badge } from './Badge';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  align?: 'left' | 'center';
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'left',
}: SectionHeaderProps) {
  return (
    <div
      className={`cr-section-header ${
        align === 'center' ? 'cr-section-header--center' : ''
      }`.trim()}
    >
      <Badge tone="brand">{eyebrow}</Badge>
      <h2 className="cr-section-header__title">{title}</h2>
      <p className="cr-section-header__subtitle">{subtitle}</p>
    </div>
  );
}
