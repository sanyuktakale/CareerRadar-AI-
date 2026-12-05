import { Compass, Sparkles } from 'lucide-react';
import type { CareerMatch } from '../../types/career';
import { Badge } from '../ui/Badge';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

interface CareerMatchesPanelProps {
  matches: CareerMatch[];
}

export function CareerMatchesPanel({ matches }: CareerMatchesPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={18} color="var(--color-primary)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Recommended Career Matches</h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
            Roles aligned with your current coursework and project strengths.
          </p>
        </div>
        <Badge tone="brand">{matches.length} roles</Badge>
      </CardHeader>

      <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {matches.map((match) => (
          <div
            key={match.id}
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 16,
              backgroundColor: 'var(--color-bg)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 10,
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.02rem' }}>{match.roleTitle}</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                  {match.companyType}
                </span>
              </div>
              <Badge tone={match.demandLevel === 'High Demand' ? 'success' : 'info'}>
                <Sparkles size={12} aria-hidden="true" />
                {match.demandLevel}
              </Badge>
            </div>

            <ProgressBar
              label="Role Match Score"
              value={match.matchPercentage}
              tone={match.matchPercentage >= 80 ? 'success' : 'primary'}
            />

            <p
              style={{
                fontSize: '0.88rem',
                color: 'var(--color-text-secondary)',
                margin: '12px 0',
              }}
            >
              {match.summary}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {match.matchedSkills.map((skill) => (
                <Badge key={skill} tone="success">
                  {skill}
                </Badge>
              ))}
              {match.missingSkills.map((skill) => (
                <Badge key={skill} tone="warning">
                  Gap: {skill}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
