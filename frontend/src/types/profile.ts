import type { DataSourceMeta } from './career';

export type AcademicStanding =
  | 'Freshman (1st Year)'
  | 'Sophomore (2nd Year)'
  | 'Junior (3rd Year)'
  | 'Senior (4th Year)'
  | 'Graduate Student'
  | 'Recent Graduate';

export type DegreeType =
  | 'B.S.'
  | 'B.A.'
  | 'B.Tech'
  | 'B.E.'
  | 'M.S.'
  | 'M.Tech'
  | 'Associate Degree'
  | 'Certificate / Bootcamp';

export type OpportunityType =
  | 'Internship'
  | 'Full-Time / New Grad'
  | 'Co-op'
  | 'Internship & Full-Time';

export type WorkModePreference = 'Remote' | 'Hybrid' | 'On-site' | 'Flexible';

export interface StudentProfileFormData {
  id: string;
  // Student information
  fullName: string;
  email: string;
  location: string;
  headline: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;

  // Education, degree, and graduation year
  institution: string;
  degree: DegreeType;
  major: string;
  academicStanding: AcademicStanding;
  graduationYear: number;
  gpa: string;

  // Technical skills
  technicalSkills: string[];

  // Career & internship/job preferences
  targetTrackId: string;
  preferredDomains: string[];
  preferredRoles: string[];
  opportunityType: OpportunityType;
  workMode: WorkModePreference;
  preferredLocations: string[];
  availabilityWindow: string;
  weeklyStudyHoursGoal: number;
}

export type StudentProfileUpdateInput = Omit<StudentProfileFormData, 'id'>;

export interface StudentProfilePayload {
  meta: DataSourceMeta;
  profile: StudentProfileFormData;
}

export type ProfileFieldName = keyof StudentProfileFormData;

export type ProfileValidationErrors = Partial<Record<ProfileFieldName, string>>;
