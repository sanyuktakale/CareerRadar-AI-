import { CheckCircle2, Circle, Clock, Map } from 'lucide-react';
import type { RoadmapMilestone } from '../../types/career';
import { Badge } from '../ui/Badge';
import { Card, CardBody, CardHeader } from '../ui/Card';

interface RoadmapPanelProps {
  milestones: RoadmapMilestone[];
  onToggleMilestone: (milestoneId: string) => void;
}

export function RoadmapPanel({
  milestones,
  onToggleMilestone,
}: RoadmapPanelProps) {
  const completedCount = milestones.filter((item) => item.completed).length;

  return (
    <Card>
      <CardHeader>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Map size={18} color="var(--color-primary)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Personalized Learning Roadmap</h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
            Interactive checklist preview — mark milestones complete to track local progress.
          </p>
        </div>
        <Badge tone="brand">
          {completedCount}/{milestones.length} done
        </Badge>
      </CardHeader>

      <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {milestones.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onToggleMilestone(item.id)}
            style={{
              textAlign: 'left',
              width: '100%',
              background: item.completed ? 'var(--color-success-soft)' : 'var(--color-surface)',
              border: `1px solid ${
                item.completed ? 'var(--color-success-border)' : 'var(--color-border)'
              }`,
              borderRadius: 'var(--radius-md)',
              padding: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              transition: 'background-color var(--transition-fast)',
            }}
            aria-pressed={item.completed}
          >
            <span style={{ marginTop: 2, flexShrink: 0 }}>
              {item.completed ? (
                <CheckCircle2 size={20} color="var(--color-success)" aria-hidden="true" />
              ) : (
                <Circle size={20} color="var(--color-text-muted)" aria-hidden="true" />
              )}
            </span>

            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    color: 'var(--color-text)',
                    textDecoration: item.completed ? 'line-through' : 'none',
                  }}
                >
                  {item.title}
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Badge tone={item.priority === 'High' ? 'warning' : 'neutral'}>
                    {item.priority} Priority
                  </Badge>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.78rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    <Clock size={12} aria-hidden="true" />
                    {item.estimatedHours}h
                  </span>
                </div>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                {item.phase} · {item.outcome}
              </div>
            </div>
          </button>
        ))}
      </CardBody>
    </Card>
  );
}
