import { Radar } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
}

export function BrandLogo({ to = '/' }: BrandLogoProps) {
  return (
    <Link to={to} className="cr-brand" aria-label="CareerRadar AI Home">
      <span className="cr-brand__icon" aria-hidden="true">
        <Radar size={20} />
      </span>
      <span>
        CareerRadar <span className="cr-brand__accent">AI</span>
      </span>
    </Link>
  );
}
