import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  children: ReactNode;
}

export function Card({
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`cr-card ${interactive ? 'cr-card--interactive' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}

interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function CardHeader({ className = '', children, ...rest }: CardSectionProps) {
  return (
    <div className={`cr-card__header ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export function CardBody({ className = '', children, ...rest }: CardSectionProps) {
  return (
    <div className={`cr-card__body ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
