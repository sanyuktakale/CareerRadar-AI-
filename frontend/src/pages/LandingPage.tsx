import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Layers,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import { calculateTrackReadiness } from '../utils/readiness';

const FEATURES = [
  {
    icon: Target,
    title: 'Skill Gap Detection',
    description:
      'Compare your current coursework and project strengths against real role benchmarks to spot exact gaps early.',
    badge: 'Diagnostic',
  },
  {
    icon: Compass,
    title: 'AI Role Matching',
    description:
      'Explore ranked internship and entry-level roles tailored to your academic track and transferable skills.',
    badge: 'Personalized',
  },
  {
    icon: Layers,
    title: 'Guided Learning Roadmaps',
    description:
      'Turn broad career advice into weekly, time-boxed milestones with clear portfolio outcomes.',
    badge: 'Actionable',
  },
  {
    icon: BarChart3,
    title: 'Readiness Tracking',
    description:
      'Monitor your readiness score and saved applications in one clean workspace across Mac, desktop, and mobile.',
    badge: 'Progress',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Select Your Career Track',
    description:
      'Choose a target direction such as Frontend Engineering, Full-Stack AI, or Product Analytics.',
  },
  {
    step: '02',
    title: 'Review Your Radar Breakdown',
    description:
      'See matched roles, current-vs-target skill progress bars, and highest-impact gaps at a glance.',
  },
  {
    step: '03',
    title: 'Execute Weekly Milestones',
    description:
      'Follow prioritized learning steps and apply when your readiness score matches target opportunities.',
  },
];

export function LandingPage() {
  const previewTrackId = SAMPLE_DASHBOARD_DATA.profile.targetTrackId;
  const previewSkills = SAMPLE_DASHBOARD_DATA.skills.filter(
    (skill) => skill.trackId === previewTrackId,
  );
  const previewRoadmap = SAMPLE_DASHBOARD_DATA.roadmap.filter(
    (milestone) => milestone.trackId === previewTrackId,
  );
  const previewReadiness = calculateTrackReadiness(previewSkills, previewRoadmap);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <main style={{ flex: 1 }}>
        {/* Hero */}
        <section className="cr-hero">
          <div className="container cr-hero__grid">
            <div>
              <Badge tone="brand">
                <Sparkles size={13} aria-hidden="true" />
                Built for Students & Early-Career Builders
              </Badge>

              <h1 className="cr-hero__title">
                Turn Career Uncertainty into a{' '}
                <span className="cr-hero__title-highlight">Clear Radar</span>
              </h1>

              <p className="cr-hero__subtitle">
                CareerRadar AI maps your existing skills to high-fit tech roles, highlights
                missing competencies, and organizes a practical study roadmap before internship
                season arrives.
              </p>

              <div className="cr-hero__cta-row">
                <ButtonLink to="/dashboard" variant="primary" size="lg">
                  Open Student Dashboard
                  <ArrowRight size={18} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="#how-it-works" variant="secondary" size="lg">
                  See How It Works
                </ButtonLink>
              </div>

              <div className="cr-hero__trust">
                <span className="cr-hero__trust-item">
                  <CheckCircle2 size={16} color="var(--color-success)" aria-hidden="true" />
                  Skill gap diagnostics
                </span>
                <span className="cr-hero__trust-item">
                  <ShieldCheck size={16} color="var(--color-primary)" aria-hidden="true" />
                  Role-aligned milestones
                </span>
                <span className="cr-hero__trust-item">
                  <Radar size={16} color="var(--color-teal)" aria-hidden="true" />
                  Mac, desktop & mobile ready
                </span>
              </div>
            </div>

            {/* Interactive Preview Card */}
            <div className="cr-preview-card" aria-label="Sample CareerRadar preview">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 18,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    STUDENT READINESS SNAPSHOT
                  </div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                    Frontend Engineering Track
                  </div>
                </div>
                <Badge tone="info">Sample Preview</Badge>
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-primary-soft)',
                  border: '1px solid var(--color-primary-border)',
                  marginBottom: 18,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Track Readiness</span>
                  <span
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      color: 'var(--color-primary)',
                      fontFamily: 'var(--font-display)',
                    }}
                  >
                    {previewReadiness.score}%
                  </span>
                </div>
                <ProgressBar
                  label={`Skills ${previewReadiness.skillScore}% (70%) + Roadmap ${previewReadiness.roadmapScore}% (30%)`}
                  value={previewReadiness.score}
                  tone="primary"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ProgressBar
                  label="React & Component Architecture"
                  value={85}
                  tone="success"
                />
                <ProgressBar
                  label="TypeScript & API Contracts"
                  value={74}
                  tone="primary"
                />
                <ProgressBar
                  label="Automated UI Testing (Focus Area)"
                  value={52}
                  tone="warning"
                />
              </div>

              <div
                style={{
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.85rem',
                  color: 'var(--color-text-secondary)',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span>Top Match: Frontend Engineer Intern (84%)</span>
                <Link
                  to="/dashboard"
                  style={{ color: 'var(--color-primary)', fontWeight: 600 }}
                >
                  Inspect full dashboard →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="cr-section cr-section--surface">
          <div className="container">
            <SectionHeader
              eyebrow="Core Capabilities"
              title="Everything students need to go from coursework to offers"
              subtitle="Designed to give students clear, honest visibility into where they stand today and which focused projects move the needle fastest."
              align="center"
            />

            <div className="cr-grid-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} interactive>
                    <CardBody>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 16,
                        }}
                      >
                        <span
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: 'var(--color-primary-soft)',
                            color: 'var(--color-primary)',
                          }}
                        >
                          <Icon size={20} aria-hidden="true" />
                        </span>
                        <Badge tone="neutral">{feature.badge}</Badge>
                      </div>
                      <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>{feature.title}</h3>
                      <p style={{ fontSize: '0.92rem', color: 'var(--color-text-secondary)' }}>
                        {feature.description}
                      </p>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="cr-section">
          <div className="container">
            <SectionHeader
              eyebrow="How It Works"
              title="Three simple steps to build career momentum"
              subtitle="Whether you are a sophomore exploring tracks or a junior preparing for summer internships, CareerRadar AI keeps every step structured."
            />

            <div className="cr-grid-3">
              {STEPS.map((item) => (
                <Card key={item.step}>
                  <CardBody>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: '1.5rem',
                        color: 'var(--color-primary)',
                        marginBottom: 10,
                      }}
                    >
                      {item.step}
                    </div>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.94rem', color: 'var(--color-text-secondary)' }}>
                      {item.description}
                    </p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="cr-section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="cr-cta-banner">
              <div>
                <h2>Ready to explore the Student Career Dashboard?</h2>
                <p>
                  Preview career matches, inspect skill gaps, and test the interactive roadmap
                  foundation built for future backend AI integration.
                </p>
              </div>
              <ButtonLink to="/dashboard" variant="secondary" size="lg">
                Launch Dashboard Preview
                <ArrowRight size={18} aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
