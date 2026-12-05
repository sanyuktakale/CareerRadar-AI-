import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function getButtonClassName({
  variant = 'primary',
  size = 'md',
  className = '',
}: ButtonStyleOptions = {}): string {
  return `cr-btn cr-btn--${variant} cr-btn--${size} ${className}`.trim();
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClassName({ variant, size, className })}
      {...rest}
    >
      {children}
    </button>
  );
}

type RouterButtonLinkProps = {
  to: LinkProps['to'];
  href?: never;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
} & Omit<LinkProps, 'to' | 'className' | 'children'>;

type AnchorButtonLinkProps = {
  href: string;
  to?: never;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>;

export type ButtonLinkProps = RouterButtonLinkProps | AnchorButtonLinkProps;

/**
 * Renders a single accessible link element styled as a Button,
 * avoiding invalid nested interactive elements (<button> inside <a>).
 */
export function ButtonLink(props: ButtonLinkProps) {
  if ('to' in props && props.to !== undefined) {
    const { to, variant, size, className, children, ...rest } = props;
    return (
      <Link
        to={to}
        className={getButtonClassName({ variant, size, className })}
        {...rest}
      >
        {children}
      </Link>
    );
  }

  const { href, variant, size, className, children, ...rest } = props;
  return (
    <a
      href={href}
      className={getButtonClassName({ variant, size, className })}
      {...rest}
    >
      {children}
    </a>
  );
}
