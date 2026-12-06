import {
  ACADEMIC_STANDING_OPTIONS,
  DEGREE_OPTIONS,
  OPPORTUNITY_TYPE_OPTIONS,
  WORK_MODE_OPTIONS,
} from '../data/sampleStudentProfile';
import type {
  ProfileFieldName,
  ProfileValidationErrors,
  StudentProfileFormData,
} from '../types/profile';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STRICT_DECIMAL_GPA_PATTERN = /^\d{1,2}(\.\d{1,2})?$/;

export const MIN_GRADUATION_YEAR = 2020;
export const MAX_GRADUATION_YEAR = 2035;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_URL_LENGTH = 500;
export const MAX_AVAILABILITY_LENGTH = 120;
export const MAX_TRACK_ID_LENGTH = 64;
export const MAX_SKILL_LENGTH = 40;
export const MAX_PREFERENCE_ITEM_LENGTH = 80;
export const MAX_PREFERENCE_ITEMS_COUNT = 20;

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
  if (trimmed.length > MAX_URL_LENGTH) return false;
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
  } else if (email.length > MAX_EMAIL_LENGTH) {
    errors.email = `Email address must be ${MAX_EMAIL_LENGTH} characters or fewer.`;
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

  if (profile.githubUrl.trim().length > MAX_URL_LENGTH) {
    errors.githubUrl = `GitHub URL must be ${MAX_URL_LENGTH} characters or fewer.`;
  } else if (!isValidOptionalHttpUrl(profile.githubUrl)) {
    errors.githubUrl = 'GitHub URL must start with http:// or https://.';
  }

  if (profile.linkedinUrl.trim().length > MAX_URL_LENGTH) {
    errors.linkedinUrl = `LinkedIn URL must be ${MAX_URL_LENGTH} characters or fewer.`;
  } else if (!isValidOptionalHttpUrl(profile.linkedinUrl)) {
    errors.linkedinUrl = 'LinkedIn URL must start with http:// or https://.';
  }

  if (profile.portfolioUrl.trim().length > MAX_URL_LENGTH) {
    errors.portfolioUrl = `Portfolio URL must be ${MAX_URL_LENGTH} characters or fewer.`;
  } else if (!isValidOptionalHttpUrl(profile.portfolioUrl)) {
    errors.portfolioUrl = 'Portfolio URL must start with http:// or https://.';
  }

  const institution = profile.institution.trim();
  if (institution.length < 2) {
    errors.institution = 'University or institution name is required.';
  } else if (institution.length > 140) {
    errors.institution = 'Institution name must be 140 characters or fewer.';
  }

  if (!DEGREE_OPTIONS.includes(profile.degree)) {
    errors.degree = 'Select a valid degree option.';
  }

  const major = profile.major.trim();
  if (major.length < 2) {
    errors.major = 'Major or field of study is required.';
  } else if (major.length > 120) {
    errors.major = 'Major must be 120 characters or fewer.';
  }

  if (!ACADEMIC_STANDING_OPTIONS.includes(profile.academicStanding)) {
    errors.academicStanding = 'Select a valid academic standing.';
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
    if (!STRICT_DECIMAL_GPA_PATTERN.test(trimmedGpa)) {
      errors.gpa =
        'GPA must be a decimal number between 0.0 and 10.0 with up to 2 decimal places (or leave blank).';
    } else {
      const numericGpa = Number(trimmedGpa);
      if (!Number.isFinite(numericGpa) || numericGpa < 0 || numericGpa > 10) {
        errors.gpa =
          'GPA must be a decimal number between 0.0 and 10.0 with up to 2 decimal places (or leave blank).';
      }
    }
  }

  if (profile.technicalSkills.length === 0) {
    errors.technicalSkills = 'Add at least 1 technical skill.';
  } else if (profile.technicalSkills.length > 30) {
    errors.technicalSkills = 'Please keep technical skills to 30 or fewer.';
  } else if (
    profile.technicalSkills.some((skill) => normalizeTag(skill).length > MAX_SKILL_LENGTH)
  ) {
    errors.technicalSkills = `Each technical skill must be ${MAX_SKILL_LENGTH} characters or fewer.`;
  }

  const targetTrackId = profile.targetTrackId.trim();
  if (!targetTrackId) {
    errors.targetTrackId = 'Select a target career track.';
  } else if (targetTrackId.length > MAX_TRACK_ID_LENGTH) {
    errors.targetTrackId = `Target career track ID must be ${MAX_TRACK_ID_LENGTH} characters or fewer.`;
  }

  if (profile.preferredDomains.length === 0) {
    errors.preferredDomains = 'Select at least 1 preferred job domain.';
  } else if (profile.preferredDomains.length > MAX_PREFERENCE_ITEMS_COUNT) {
    errors.preferredDomains = `Please select ${MAX_PREFERENCE_ITEMS_COUNT} or fewer job domains.`;
  } else if (
    profile.preferredDomains.some(
      (domain) => normalizeTag(domain).length > MAX_PREFERENCE_ITEM_LENGTH,
    )
  ) {
    errors.preferredDomains = `Each job domain must be ${MAX_PREFERENCE_ITEM_LENGTH} characters or fewer.`;
  }

  if (profile.preferredRoles.length === 0) {
    errors.preferredRoles = 'Select or add at least 1 preferred role.';
  } else if (profile.preferredRoles.length > MAX_PREFERENCE_ITEMS_COUNT) {
    errors.preferredRoles = `Please keep preferred roles to ${MAX_PREFERENCE_ITEMS_COUNT} or fewer.`;
  } else if (
    profile.preferredRoles.some(
      (role) => normalizeTag(role).length > MAX_PREFERENCE_ITEM_LENGTH,
    )
  ) {
    errors.preferredRoles = `Each role title must be ${MAX_PREFERENCE_ITEM_LENGTH} characters or fewer.`;
  }

  if (!OPPORTUNITY_TYPE_OPTIONS.includes(profile.opportunityType)) {
    errors.opportunityType = 'Select a valid opportunity type.';
  }

  if (!WORK_MODE_OPTIONS.includes(profile.workMode)) {
    errors.workMode = 'Select a valid work mode preference.';
  }

  if (profile.preferredLocations.length === 0) {
    errors.preferredLocations = 'Add at least 1 preferred work location (for example, Remote).';
  } else if (profile.preferredLocations.length > MAX_PREFERENCE_ITEMS_COUNT) {
    errors.preferredLocations = `Please keep preferred locations to ${MAX_PREFERENCE_ITEMS_COUNT} or fewer.`;
  } else if (
    profile.preferredLocations.some(
      (loc) => normalizeTag(loc).length > MAX_PREFERENCE_ITEM_LENGTH,
    )
  ) {
    errors.preferredLocations = `Each work location must be ${MAX_PREFERENCE_ITEM_LENGTH} characters or fewer.`;
  }

  const availabilityWindow = profile.availabilityWindow.trim();
  if (availabilityWindow.length < 2) {
    errors.availabilityWindow = 'Enter your availability window or start term.';
  } else if (availabilityWindow.length > MAX_AVAILABILITY_LENGTH) {
    errors.availabilityWindow = `Availability window must be ${MAX_AVAILABILITY_LENGTH} characters or fewer.`;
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
