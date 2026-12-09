import { describe, expect, it } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import type {
  AcademicStanding,
  DegreeType,
  OpportunityType,
  WorkModePreference,
} from '../types/profile';
import {
  addUniqueTag,
  calculateProfileCompleteness,
  hasValidationErrors,
  MAX_AVAILABILITY_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_PREFERENCE_ITEM_LENGTH,
  MAX_SKILL_LENGTH,
  MAX_TRACK_ID_LENGTH,
  MAX_URL_LENGTH,
  validateStudentProfile,
} from '../utils/profileValidation';

describe('profileValidation', () => {
  it('validates the baseline sample profile cleanly with zero errors', () => {
    const errors = validateStudentProfile(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile);
    expect(hasValidationErrors(errors)).toBe(false);

    const completeness = calculateProfileCompleteness(
      SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
    );
    expect(completeness.percentage).toBe(100);
    expect(completeness.missingItems).toHaveLength(0);
  });

  it('catches invalid fields, URLs, graduation year, strict GPA, availability length, and empty arrays', () => {
    const invalid = {
      ...structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile),
      fullName: 'A',
      email: 'not-an-email',
      location: '',
      githubUrl: 'ftp://github.com/bad',
      institution: '',
      major: 'X',
      graduationYear: 2010,
      gpa: '14.5',
      technicalSkills: [],
      preferredDomains: [],
      preferredRoles: [],
      preferredLocations: [],
      availabilityWindow: 'x'.repeat(MAX_AVAILABILITY_LENGTH + 1),
      weeklyStudyHoursGoal: 0,
    };

    const errors = validateStudentProfile(invalid);
    expect(errors.fullName).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.location).toBeDefined();
    expect(errors.githubUrl).toBeDefined();
    expect(errors.institution).toBeDefined();
    expect(errors.major).toBeDefined();
    expect(errors.graduationYear).toBeDefined();
    expect(errors.gpa).toBeDefined();
    expect(errors.technicalSkills).toBeDefined();
    expect(errors.preferredDomains).toBeDefined();
    expect(errors.preferredRoles).toBeDefined();
    expect(errors.preferredLocations).toBeDefined();
    expect(errors.availabilityWindow).toBeDefined();
    expect(errors.weeklyStudyHoursGoal).toBeDefined();
  });

  it('validates select enums and maximum lengths across email, URLs, tags, and track IDs', () => {
    const invalidEnumsAndLengths = {
      ...structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile),
      email: `${'a'.repeat(MAX_EMAIL_LENGTH)}@example.com`,
      githubUrl: `https://github.com/${'a'.repeat(MAX_URL_LENGTH)}`,
      linkedinUrl: `https://linkedin.com/in/${'a'.repeat(MAX_URL_LENGTH)}`,
      portfolioUrl: `https://portfolio.dev/${'a'.repeat(MAX_URL_LENGTH)}`,
      degree: 'PhD' as DegreeType,
      academicStanding: 'Postdoc' as AcademicStanding,
      opportunityType: 'Contract' as OpportunityType,
      workMode: 'Anywhere' as WorkModePreference,
      targetTrackId: 't'.repeat(MAX_TRACK_ID_LENGTH + 1),
      technicalSkills: ['s'.repeat(MAX_SKILL_LENGTH + 1)],
      preferredDomains: ['d'.repeat(MAX_PREFERENCE_ITEM_LENGTH + 1)],
      preferredRoles: ['r'.repeat(MAX_PREFERENCE_ITEM_LENGTH + 1)],
      preferredLocations: ['l'.repeat(MAX_PREFERENCE_ITEM_LENGTH + 1)],
    };

    const errors = validateStudentProfile(invalidEnumsAndLengths);
    expect(errors.email).toBeDefined();
    expect(errors.githubUrl).toBeDefined();
    expect(errors.linkedinUrl).toBeDefined();
    expect(errors.portfolioUrl).toBeDefined();
    expect(errors.degree).toBeDefined();
    expect(errors.academicStanding).toBeDefined();
    expect(errors.opportunityType).toBeDefined();
    expect(errors.workMode).toBeDefined();
    expect(errors.targetTrackId).toBeDefined();
    expect(errors.technicalSkills).toBeDefined();
    expect(errors.preferredDomains).toBeDefined();
    expect(errors.preferredRoles).toBeDefined();
    expect(errors.preferredLocations).toBeDefined();
  });

  it('enforces strict decimal GPA format and rejects non-decimal numeric notations', () => {
    const validGpas = ['', '3', '3.8', '3.78', '10.0', '10.00', '0.0'];
    for (const gpa of validGpas) {
      const errors = validateStudentProfile({
        ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
        gpa,
      });
      expect(errors.gpa).toBeUndefined();
    }

    const invalidGpas = ['1e1', '+3.5', '0x3', '3.123', '.5', '3.', '10.01', 'abc'];
    for (const gpa of invalidGpas) {
      const errors = validateStudentProfile({
        ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
        gpa,
      });
      expect(errors.gpa).toBeDefined();
    }
  });

  it('deduplicates tags case-insensitively and computes partial completeness', () => {
    const tags = addUniqueTag(['React', 'TypeScript'], '  react ');
    expect(tags).toEqual(['React', 'TypeScript']);

    const added = addUniqueTag(tags, '  FastAPI  ');
    expect(added).toEqual(['React', 'TypeScript', 'FastAPI']);

    const partial = {
      ...structuredClone(SAMPLE_STUDENT_PROFILE_PAYLOAD.profile),
      technicalSkills: ['React'],
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
    };
    const completeness = calculateProfileCompleteness(partial);
    expect(completeness.percentage).toBeLessThan(100);
    expect(completeness.missingItems).toContain('At least 3 technical skills');
    expect(completeness.missingItems).toContain(
      'Profile link (GitHub, LinkedIn, or Portfolio)',
    );
  });
});
