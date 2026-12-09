import { Briefcase } from 'lucide-react';
import type { OpportunityItem } from '../../types/career';
import { Badge, type BadgeTone } from '../ui/Badge';
import { ButtonLink } from '../ui/Button';
import { Card, CardBody, CardHeader } from '../ui/Card';

interface OpportunitiesPanelProps {
  opportunities: OpportunityItem[];
}

const STATUS_TONE: Record<OpportunityItem['status'], BadgeTone> = {
  'Ready to Apply': 'success',
  'Skill Gap Remaining': 'warning',
  Saved: 'info',
};

export function OpportunitiesPanel({ opportunities }: OpportunitiesPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Briefcase size={18} color="var(--color-primary)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Internship & Role Readiness Tracker</h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
            Sample roles matched to your track with readiness fit indicators.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Badge tone="neutral">{opportunities.length} tracked</Badge>
          <ButtonLink to="/opportunities" variant="secondary" size="sm">
            Open Opportunity Board
          </ButtonLink>
        </div>
      </CardHeader>

      <CardBody>
        <div className="cr-table-wrap">
          <table className="cr-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Organization</th>
                <th>Location</th>
                <th>Readiness Fit</th>
                <th>Status</th>
                <th>Window</th>
              </tr>
            </thead>
            <tbody>
              {opportunities.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600 }}>{item.role}</td>
                  <td>{item.organization}</td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>{item.location}</td>
                  <td style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                    {item.readinessFit}%
                  </td>
                  <td>
                    <Badge tone={STATUS_TONE[item.status]}>{item.status}</Badge>
                  </td>
                  <td style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                    {item.deadlineLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}
