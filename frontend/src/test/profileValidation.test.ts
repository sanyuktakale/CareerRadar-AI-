import { describe, expect, it } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import {
  addUniqueTag,
  calculateProfileCompleteness,
  hasValidationErrors,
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

  it('catches invalid fields, URLs, graduation year, GPA, and empty preference arrays', () => {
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
      availabilityWindow: '',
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
