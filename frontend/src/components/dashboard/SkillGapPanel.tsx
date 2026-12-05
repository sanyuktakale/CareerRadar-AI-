import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { SkillMetric } from '../../types/career';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

interface SkillGapPanelProps {
  skills: SkillMetric[];
}

type SkillFilter = 'All' | 'Strong' | 'Focus Needed';

const STATUS_BADGE_TONE: Record<SkillMetric['status'], BadgeTone> = {
  Strong: 'success',
  'On Track': 'info',
  'Focus Needed': 'warning',
};

export function SkillGapPanel({ skills }: SkillGapPanelProps) {
  const [filter, setFilter] = useState<SkillFilter>('All');

  const filteredSkills = skills.filter((skill) => {
    if (filter === 'All') return true;
    return skill.status === filter;
  });

  return (
    <Card>
      <CardHeader style={{ flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SlidersHorizontal size={18} color="var(--color-primary)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Skill Gap Analysis</h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
            Compare your current skill level against target role benchmarks.
          </p>
        </div>

        <div className="cr-tabs" role="tablist" aria-label="Filter skills">
          {(['All', 'Strong', 'Focus Needed'] as SkillFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              className={`cr-tab ${filter === tab ? 'cr-tab--active' : ''}`.trim()}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filteredSkills.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            No skills match this filter for the selected track.
          </p>
        ) : (
          filteredSkills.map((skill) => (
            <div
              key={skill.id}
              style={{
                borderBottom: '1px solid var(--color-border)',
                paddingBottom: 14,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                  {skill.category}
                </span>
                <Badge tone={STATUS_BADGE_TONE[skill.status]}>{skill.status}</Badge>
              </div>
              <ProgressBar
                label={skill.name}
                value={skill.currentLevel}
                max={100}
                valueLabel={`${skill.currentLevel}% / ${skill.targetLevel}% target`}
                tone={
                  skill.status === 'Focus Needed'
                    ? 'warning'
                    : skill.status === 'Strong'
                    ? 'success'
                    : 'primary'
                }
              />
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}
