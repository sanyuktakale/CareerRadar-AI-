import { Award, CheckCircle2, Compass, Target } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CareerMatchesPanel } from '../components/dashboard/CareerMatchesPanel';
import { OpportunitiesPanel } from '../components/dashboard/OpportunitiesPanel';
import { RoadmapPanel } from '../components/dashboard/RoadmapPanel';
import { SkillGapPanel } from '../components/dashboard/SkillGapPanel';
import {
  DashboardLayout,
  type DashboardSectionKey,
} from '../components/layout/DashboardLayout';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { DataModeBanner } from '../components/ui/DataModeBanner';
import { ProgressBar } from '../components/ui/ProgressBar';
import { StatCard } from '../components/ui/StatCard';
import { useDashboardData } from '../hooks/useDashboardData';
import { toggleRoadmapMilestone } from '../services/dashboardService';
import { calculateTrackReadiness } from '../utils/readiness';

const VALID_SECTIONS: DashboardSectionKey[] = [
  'overview',
  'matches',
  'skills',
  'roadmap',
  'opportunities',
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSectionParam = searchParams.get('section') as DashboardSectionKey | null;
  const initialSection: DashboardSectionKey =
    initialSectionParam && VALID_SECTIONS.includes(initialSectionParam)
      ? initialSectionParam
      : 'overview';

  const { data, isLoading, error, refresh } = useDashboardData();
  const [activeSection, setActiveSection] = useState<DashboardSectionKey>(initialSection);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('');
  const [completedOverrides, setCompletedOverrides] = useState<Record<string, boolean>>({});
  const lastSyncedProfileTrackRef = useRef<string>('');

  useEffect(() => {
    if (initialSectionParam && VALID_SECTIONS.includes(initialSectionParam)) {
      setActiveSection(initialSectionParam);
    }
  }, [initialSectionParam]);

  const handleSelectSection = (section: DashboardSectionKey) => {
    if (section === 'opportunity-board') {
      navigate('/opportunities');
      return;
    }
    if (section === 'profile') {
      navigate('/profile');
      return;
    }
    setActiveSection(section);
  };

  useEffect(() => {
    if (!data) return;
    const nextDefaultTrack = data.profile.targetTrackId;
    if (!selectedTrackId || lastSyncedProfileTrackRef.current !== nextDefaultTrack) {
      setSelectedTrackId(nextDefaultTrack);
      lastSyncedProfileTrackRef.current = nextDefaultTrack;
    }
  }, [data, selectedTrackId]);

  if (isLoading && !data) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <Card>
          <CardBody>
            <p style={{ fontWeight: 600 }}>Loading Student Career Dashboard...</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <Card style={{ maxWidth: 480 }}>
          <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h1 style={{ fontSize: '1.25rem' }}>Dashboard Unavailable</h1>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              {error ?? 'Could not load dashboard data.'}
            </p>
            <div>
              <Button onClick={() => void refresh()}>Retry</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const activeTrackId = selectedTrackId || data.profile.targetTrackId;
  const activeTrackLabel =
    data.tracks.find((track) => track.id === activeTrackId)?.label ?? 'Active Track';
  const trackMatches = data.careerMatches.filter((m) => m.trackId === activeTrackId);
  const trackSkills = data.skills.filter((s) => s.trackId === activeTrackId);
  const trackRoadmap = data.roadmap
    .filter((r) => r.trackId === activeTrackId)
    .map((item) => ({
      ...item,
      completed:
        completedOverrides[item.id] !== undefined
          ? completedOverrides[item.id]
          : item.completed,
    }));
  const trackOpportunities = data.opportunities.filter((o) => o.trackId === activeTrackId);

  const readiness = calculateTrackReadiness(trackSkills, trackRoadmap);
  const strongSkillsCount = trackSkills.filter((s) => s.status === 'Strong').length;
  const topMatch = trackMatches[0];

  const handleToggleMilestone = (milestoneId: string) => {
    const current = trackRoadmap.find((item) => item.id === milestoneId);
    if (!current) return;
    const nextCompleted = !current.completed;
    setCompletedOverrides((prev) => ({
      ...prev,
      [milestoneId]: nextCompleted,
    }));

    if (data.meta.source === 'api') {
      void toggleRoadmapMilestone(milestoneId, nextCompleted).catch(() => {
        setCompletedOverrides((prev) => ({
          ...prev,
          [milestoneId]: current.completed,
        }));
      });
    }
  };

  return (
    <DashboardLayout
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      studentName={data.profile.name}
      studentMeta={`${data.profile.academicStanding} · ${data.profile.major}`}
      dataSourceLabel={data.meta.label}
    >
      <DataModeBanner meta={data.meta} onRefresh={() => void refresh()} isRefreshing={isLoading} />

      {/* Welcome + Track Selector Header */}
      <Card>
        <CardBody
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.5rem' }}>Welcome back, {data.profile.name}</h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 4 }}>
              {data.meta.source === 'api' ? 'Weekly study log:' : 'Sample weekly study log:'}{' '}
              {data.profile.completedWeeklyHours} of {data.profile.weeklyStudyHoursGoal} hours
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label
              htmlFor="career-track-select"
              style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}
            >
              Target Track:
            </label>
            <select
              id="career-track-select"
              className="cr-select"
              value={activeTrackId}
              onChange={(event) => setSelectedTrackId(event.target.value)}
            >
              {data.tracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.label}
                </option>
              ))}
            </select>
            <ButtonLink to="/profile" variant="secondary" size="sm">
              Edit Profile
            </ButtonLink>
          </div>
        </CardBody>
      </Card>

      {/* KPI Cards */}
      <section aria-label="Key readiness metrics" className="cr-grid-4">
        <StatCard
          label="Track Readiness"
          value={`${readiness.score}%`}
          hint={`70% skills (${readiness.skillScore}%) + 30% roadmap (${readiness.roadmapScore}%)`}
          badgeText={activeTrackLabel}
          badgeTone="brand"
          icon={<Target size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Top Role Match"
          value={topMatch ? `${topMatch.matchPercentage}%` : '—'}
          hint={topMatch ? topMatch.roleTitle : 'Select a track'}
          badgeText={`${trackMatches.length} matches`}
          badgeTone="success"
          icon={<Compass size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Strong Skills"
          value={`${strongSkillsCount}/${trackSkills.length}`}
          hint="Skills meeting target benchmark"
          badgeText="Benchmark"
          badgeTone="info"
          icon={<Award size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Roadmap Progress"
          value={`${readiness.roadmapScore}%`}
          hint={`${readiness.completedMilestones} of ${readiness.totalMilestones} milestones complete`}
          badgeText="Checklist"
          badgeTone="warning"
          icon={<CheckCircle2 size={20} aria-hidden="true" />}
        />
      </section>

      {/* Weekly Study Goal Progress */}
      {activeSection === 'overview' ? (
        <Card>
          <CardBody>
            <ProgressBar
              label={
                data.meta.source === 'api'
                  ? 'Weekly Study Goal'
                  : 'Sample Weekly Study Goal'
              }
              value={data.profile.completedWeeklyHours}
              max={data.profile.weeklyStudyHoursGoal}
              valueLabel={`${data.profile.completedWeeklyHours}/${data.profile.weeklyStudyHoursGoal} hrs`}
              tone="success"
            />
          </CardBody>
        </Card>
      ) : null}

      {/* Main Content Sections */}
      {activeSection === 'overview' ? (
        <>
          <div className="cr-dash-grid-main">
            <CareerMatchesPanel matches={trackMatches} />
            <SkillGapPanel skills={trackSkills} />
          </div>
          <RoadmapPanel
            milestones={trackRoadmap}
            onToggleMilestone={handleToggleMilestone}
          />
          <OpportunitiesPanel opportunities={trackOpportunities} />
        </>
      ) : null}

      {activeSection === 'matches' ? <CareerMatchesPanel matches={trackMatches} /> : null}
      {activeSection === 'skills' ? <SkillGapPanel skills={trackSkills} /> : null}
      {activeSection === 'roadmap' ? (
        <RoadmapPanel
          milestones={trackRoadmap}
          onToggleMilestone={handleToggleMilestone}
        />
      ) : null}
      {activeSection === 'opportunities' ? (
        <OpportunitiesPanel opportunities={trackOpportunities} />
      ) : null}
    </DashboardLayout>
  );
}
