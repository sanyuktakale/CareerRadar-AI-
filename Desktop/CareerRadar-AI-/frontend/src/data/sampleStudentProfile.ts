import type {
  AcademicStanding,
  DegreeType,
  OpportunityType,
  StudentProfilePayload,
  WorkModePreference,
} from '../types/profile';

export const ACADEMIC_STANDING_OPTIONS: AcademicStanding[] = [
  'Freshman (1st Year)',
  'Sophomore (2nd Year)',
  'Junior (3rd Year)',
  'Senior (4th Year)',
  'Graduate Student',
  'Recent Graduate',
];

export const DEGREE_OPTIONS: DegreeType[] = [
  'B.S.',
  'B.A.',
  'B.Tech',
  'B.E.',
  'M.S.',
  'M.Tech',
  'Associate Degree',
  'Certificate / Bootcamp',
];

export const OPPORTUNITY_TYPE_OPTIONS: OpportunityType[] = [
  'Internship',
  'Full-Time / New Grad',
  'Co-op',
  'Internship & Full-Time',
];

export const WORK_MODE_OPTIONS: WorkModePreference[] = [
  'Remote',
  'Hybrid',
  'On-site',
  'Flexible',
];

export const JOB_DOMAIN_OPTIONS: string[] = [
  'Frontend & UI Engineering',
  'Full-Stack & AI Applications',
  'Backend & Cloud Systems',
  'Data & Product Analytics',
  'EdTech & Learning Platforms',
  'Developer Tools & SaaS',
  'FinTech',
];

export const SUGGESTED_ROLES: string[] = [
  'Frontend Software Engineer Intern',
  'UI / Design Systems Intern',
  'Full-Stack AI Engineering Intern',
  'Junior Product Software Engineer',
  'Product Analytics Intern',
  'Software Engineer (New Grad)',
];

export const SUGGESTED_SKILLS: string[] = [
  'React',
  'TypeScript',
  'JavaScript',
  'HTML & CSS',
  'Python',
  'FastAPI',
  'SQL',
  'Git & GitHub',
  'Vitest / Testing Library',
  'Web Accessibility',
];

/**
 * Isolated sample student profile fixture used when live backend profile
 * endpoints are not yet available.
 */
export const SAMPLE_STUDENT_PROFILE_PAYLOAD: StudentProfilePayload = {
  meta: {
    source: 'sample',
    label: 'Local Profile Draft',
    note: 'Profile changes are validated and saved locally in your browser until the backend Student Profile API is connected.',
    lastUpdated: 'Sample Snapshot',
  },
  profile: {
    id: 'student-demo-01',
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta@university.edu',
    location: 'San Jose, CA',
    headline: 'CS Junior building accessible React interfaces and practical AI student tools.',
    githubUrl: 'https://github.com/aarav-mehta-demo',
    linkedinUrl: 'https://linkedin.com/in/aarav-mehta-demo',
    portfolioUrl: 'https://aaravmehta.example.dev',
    institution: 'State University of Engineering',
    degree: 'B.S.',
    major: 'Computer Science',
    academicStanding: 'Junior (3rd Year)',
    graduationYear: 2027,
    gpa: '3.78',
    technicalSkills: [
      'React',
      'TypeScript',
      'HTML & CSS',
      'Git & GitHub',
      'Python',
    ],
    targetTrackId: 'frontend-eng',
    preferredDomains: [
      'Frontend & UI Engineering',
      'Developer Tools & SaaS',
      'EdTech & Learning Platforms',
    ],
    preferredRoles: [
      'Frontend Software Engineer Intern',
      'UI / Design Systems Intern',
    ],
    opportunityType: 'Internship',
    workMode: 'Hybrid',
    preferredLocations: ['Remote', 'San Francisco Bay Area', 'New York, NY'],
    availabilityWindow: 'Summer 2027 (May – August)',
    weeklyStudyHoursGoal: 10,
  },
};
