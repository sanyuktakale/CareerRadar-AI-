import { Database, RefreshCw } from 'lucide-react';
import type { DataSourceMeta } from '../../types/career';
import { Badge } from './Badge';
import { Button } from './Button';

interface DataModeBannerProps {
  meta: DataSourceMeta;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function DataModeBanner({
  meta,
  onRefresh,
  isRefreshing = false,
}: DataModeBannerProps) {
  const isSample = meta.source === 'sample';

  return (
    <div className="cr-banner" role="status" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Badge tone={isSample ? 'info' : 'success'}>
          <Database size={13} aria-hidden="true" />
          {meta.label}
        </Badge>
        <span>{meta.note}</span>
      </div>
      {onRefresh ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {isRefreshing ? 'Refreshing...' : 'Refresh View'}
        </Button>
      ) : null}
    </div>
  );
}
