import type {
  ProfileFieldName,
  ProfileValidationErrors,
  StudentProfileFormData,
} from '../types/profile';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MIN_GRADUATION_YEAR = 2020;
export const MAX_GRADUATION_YEAR = 2035;

export function normalizeTag(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function addUniqueTag(existing: string[], candidate: string): string[] {
  const normalized = normalizeTag(candidate);
  if (!normalized) return existing;
  const alreadyPresent = existing.some(
    (item) => item.toLowerCase() === normalized.toLowerCase(),
  );
  return alreadyPresent ? existing : [...existing, normalized];
}

export function isValidOptionalHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateStudentProfile(
  profile: StudentProfileFormData,
): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  const fullName = profile.fullName.trim();
  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name must be 100 characters or fewer.';
  }

  const email = profile.email.trim();
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address (for example, name@university.edu).';
  }

  const location = profile.location.trim();
  if (location.length < 2) {
    errors.location = 'Enter your current city or region.';
  } else if (location.length > 120) {
    errors.location = 'Location must be 120 characters or fewer.';
  }

  if (profile.headline.trim().length > 240) {
    errors.headline = 'Bio / headline must be 240 characters or fewer.';
  }

  if (!isValidOptionalHttpUrl(profile.githubUrl)) {
    errors.githubUrl = 'GitHub URL must start with http:// or https://.';
  }

  if (!isValidOptionalHttpUrl(profile.linkedinUrl)) {
    errors.linkedinUrl = 'LinkedIn URL must start with http:// or https://.';
  }

  if (!isValidOptionalHttpUrl(profile.portfolioUrl)) {
    errors.portfolioUrl = 'Portfolio URL must start with http:// or https://.';
  }

  const institution = profile.institution.trim();
  if (institution.length < 2) {
    errors.institution = 'University or institution name is required.';
  } else if (institution.length > 140) {
    errors.institution = 'Institution name must be 140 characters or fewer.';
  }

  const major = profile.major.trim();
  if (major.length < 2) {
    errors.major = 'Major or field of study is required.';
  } else if (major.length > 120) {
    errors.major = 'Major must be 120 characters or fewer.';
  }

  if (
    !Number.isInteger(profile.graduationYear) ||
    profile.graduationYear < MIN_GRADUATION_YEAR ||
    profile.graduationYear > MAX_GRADUATION_YEAR
  ) {
    errors.graduationYear = `Graduation year must be between ${MIN_GRADUATION_YEAR} and ${MAX_GRADUATION_YEAR}.`;
  }

  const trimmedGpa = profile.gpa.trim();
  if (trimmedGpa) {
    const numericGpa = Number(trimmedGpa);
    if (!Number.isFinite(numericGpa) || numericGpa < 0 || numericGpa > 10) {
      errors.gpa = 'GPA must be a valid number between 0.0 and 10.0 (or leave blank).';
    }
  }

  if (profile.technicalSkills.length === 0) {
    errors.technicalSkills = 'Add at least 1 technical skill.';
  } else if (profile.technicalSkills.length > 30) {
    errors.technicalSkills = 'Please keep technical skills to 30 or fewer.';
  }

  if (!profile.targetTrackId.trim()) {
    errors.targetTrackId = 'Select a target career track.';
  }

  if (profile.preferredDomains.length === 0) {
    errors.preferredDomains = 'Select at least 1 preferred job domain.';
  }

  if (profile.preferredRoles.length === 0) {
    errors.preferredRoles = 'Select or add at least 1 preferred role.';
  }

  if (profile.preferredLocations.length === 0) {
    errors.preferredLocations = 'Add at least 1 preferred work location (for example, Remote).';
  }

  if (profile.availabilityWindow.trim().length < 2) {
    errors.availabilityWindow = 'Enter your availability window or start term.';
  }

  if (
    !Number.isInteger(profile.weeklyStudyHoursGoal) ||
    profile.weeklyStudyHoursGoal < 1 ||
    profile.weeklyStudyHoursGoal > 60
  ) {
    errors.weeklyStudyHoursGoal = 'Weekly prep goal must be between 1 and 60 hours.';
  }

  return errors;
}

export function hasValidationErrors(errors: ProfileValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export interface ProfileCompletenessResult {
  percentage: number;
  completedChecks: number;
  totalChecks: number;
  missingItems: string[];
}

export function calculateProfileCompleteness(
  profile: StudentProfileFormData,
): ProfileCompletenessResult {
  const checks: Array<{ label: string; ok: boolean }> = [
    {
      label: 'Basic contact & location',
      ok:
        profile.fullName.trim().length >= 2 &&
        EMAIL_PATTERN.test(profile.email.trim()) &&
        profile.location.trim().length >= 2,
    },
    {
      label: 'Education, degree & graduation year',
      ok:
        profile.institution.trim().length >= 2 &&
        profile.major.trim().length >= 2 &&
        Number.isInteger(profile.graduationYear) &&
        profile.graduationYear >= MIN_GRADUATION_YEAR &&
        profile.graduationYear <= MAX_GRADUATION_YEAR,
    },
    {
      label: 'At least 3 technical skills',
      ok: profile.technicalSkills.length >= 3,
    },
    {
      label: 'Preferred job domains',
      ok: profile.preferredDomains.length >= 1,
    },
    {
      label: 'Preferred roles',
      ok: profile.preferredRoles.length >= 1,
    },
    {
      label: 'Internship / job preferences',
      ok:
        profile.preferredLocations.length >= 1 &&
        profile.availabilityWindow.trim().length >= 2,
    },
    {
      label: 'Profile link (GitHub, LinkedIn, or Portfolio)',
      ok: Boolean(
        profile.githubUrl.trim() ||
          profile.linkedinUrl.trim() ||
          profile.portfolioUrl.trim(),
      ),
    },
  ];

  const completedChecks = checks.filter((item) => item.ok).length;
  const totalChecks = checks.length;
  const percentage = Math.round((completedChecks / totalChecks) * 100);
  const missingItems = checks.filter((item) => !item.ok).map((item) => item.label);

  return {
    percentage,
    completedChecks,
    totalChecks,
    missingItems,
  };
}

export const PROFILE_FIELD_LABELS: Record<ProfileFieldName, string> = {
  id: 'Profile ID',
  fullName: 'Full Name',
  email: 'Email Address',
  location: 'Current Location',
  headline: 'Headline / Bio',
  githubUrl: 'GitHub URL',
  linkedinUrl: 'LinkedIn URL',
  portfolioUrl: 'Portfolio URL',
  institution: 'University / Institution',
  degree: 'Degree',
  major: 'Major / Field of Study',
  academicStanding: 'Academic Standing',
  graduationYear: 'Graduation Year',
  gpa: 'GPA',
  technicalSkills: 'Technical Skills',
  targetTrackId: 'Target Career Track',
  preferredDomains: 'Preferred Job Domains',
  preferredRoles: 'Preferred Roles',
  opportunityType: 'Opportunity Type',
  workMode: 'Work Mode Preference',
  preferredLocations: 'Preferred Locations',
  availabilityWindow: 'Availability Window',
  weeklyStudyHoursGoal: 'Weekly Prep Hours Goal',
};
