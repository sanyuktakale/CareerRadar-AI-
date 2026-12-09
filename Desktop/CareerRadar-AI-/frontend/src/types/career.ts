export type DataSourceType = 'sample' | 'api';

export interface DataSourceMeta {
  source: DataSourceType;
  label: string;
  note: string;
  lastUpdated: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  academicStanding: string;
  major: string;
  targetTrackId: string;
  readinessScore: number;
  weeklyStudyHoursGoal: number;
  completedWeeklyHours: number;
}

export interface CareerTrackOption {
  id: string;
  label: string;
}

export interface CareerMatch {
  id: string;
  trackId: string;
  roleTitle: string;
  companyType: string;
  matchPercentage: number;
  demandLevel: 'High Demand' | 'Growing' | 'Steady';
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
}

export interface SkillMetric {
  id: string;
  trackId: string;
  name: string;
  category: 'Core Technical' | 'Tools & Workflow' | 'Product & Soft Skills';
  currentLevel: number;
  targetLevel: number;
  status: 'Strong' | 'On Track' | 'Focus Needed';
}

export interface RoadmapMilestone {
  id: string;
  trackId: string;
  title: string;
  phase: 'Phase 1: Foundations' | 'Phase 2: Portfolio' | 'Phase 3: Interview Prep';
  estimatedHours: number;
  priority: 'High' | 'Medium';
  completed: boolean;
  outcome: string;
}

export interface OpportunityItem {
  id: string;
  trackId: string;
  role: string;
  organization: string;
  location: string;
  readinessFit: number;
  status: 'Ready to Apply' | 'Skill Gap Remaining' | 'Saved';
  deadlineLabel: string;
}

export interface DashboardDataPayload {
  meta: DataSourceMeta;
  profile: StudentProfile;
  tracks: CareerTrackOption[];
  careerMatches: CareerMatch[];
  skills: SkillMetric[];
  roadmap: RoadmapMilestone[];
  opportunities: OpportunityItem[];
}
