import { useNavigate } from 'react-router-dom';
import {
  DashboardLayout,
  type DashboardSectionKey,
} from '../components/layout/DashboardLayout';
import { StudentProfileForm } from '../components/profile/StudentProfileForm';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { DataModeBanner } from '../components/ui/DataModeBanner';
import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import { useStudentProfile } from '../hooks/useStudentProfile';

export function ProfilePage() {
  const navigate = useNavigate();
  const {
    payload,
    isLoading,
    isSaving,
    error,
    saveError,
    saveSuccessMessage,
    refresh,
    saveProfile,
    resetProfile,
    clearFeedback,
  } = useStudentProfile();

  const handleSelectSection = (section: DashboardSectionKey) => {
    if (section === 'profile') {
      return;
    }
    navigate(section === 'overview' ? '/dashboard' : `/dashboard?section=${section}`);
  };

  if (isLoading && !payload) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <Card>
          <CardBody>
            <p style={{ fontWeight: 600 }}>Loading Student Profile...</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <Card style={{ maxWidth: 480 }}>
          <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h1 style={{ fontSize: '1.25rem' }}>Student Profile Unavailable</h1>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              {error ?? 'Could not load student profile data.'}
            </p>
            <div>
              <Button onClick={() => void refresh()}>Retry</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <DashboardLayout
      activeSection="profile"
      onSelectSection={handleSelectSection}
      studentName={payload.profile.fullName}
      studentMeta={`${payload.profile.degree} ${payload.profile.major} · Class of ${payload.profile.graduationYear}`}
      dataSourceLabel={payload.meta.label}
    >
      <DataModeBanner
        meta={payload.meta}
        onRefresh={() => void refresh()}
        isRefreshing={isLoading}
      />

      <Card>
        <CardBody
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.5rem' }}>Student Profile & Career Preferences</h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 4 }}>
              Keep your education, technical skills, and internship preferences up to date.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </Button>
        </CardBody>
      </Card>

      <StudentProfileForm
        initialProfile={payload.profile}
        tracks={SAMPLE_DASHBOARD_DATA.tracks}
        isSaving={isSaving}
        saveError={saveError}
        saveSuccessMessage={saveSuccessMessage}
        onSave={saveProfile}
        onReset={resetProfile}
        onClearFeedback={clearFeedback}
      />
    </DashboardLayout>
  );
}
