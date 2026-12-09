import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  GraduationCap,
  Plus,
  RotateCcw,
  Save,
  User,
  X,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useState } from 'react';
import {
  ACADEMIC_STANDING_OPTIONS,
  DEGREE_OPTIONS,
  JOB_DOMAIN_OPTIONS,
  OPPORTUNITY_TYPE_OPTIONS,
  SUGGESTED_ROLES,
  SUGGESTED_SKILLS,
  WORK_MODE_OPTIONS,
} from '../../data/sampleStudentProfile';
import type { CareerTrackOption } from '../../types/career';
import type {
  AcademicStanding,
  DegreeType,
  OpportunityType,
  ProfileFieldName,
  ProfileValidationErrors,
  StudentProfileFormData,
  WorkModePreference,
} from '../../types/profile';
import {
  addUniqueTag,
  calculateProfileCompleteness,
  hasValidationErrors,
  MAX_GRADUATION_YEAR,
  MIN_GRADUATION_YEAR,
  PROFILE_FIELD_LABELS,
  validateStudentProfile,
} from '../../utils/profileValidation';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

interface StudentProfileFormProps {
  initialProfile: StudentProfileFormData;
  tracks: CareerTrackOption[];
  isSaving: boolean;
  saveError: string | null;
  saveSuccessMessage: string | null;
  onSave: (profile: StudentProfileFormData) => Promise<boolean>;
  onReset: () => Promise<void>;
  onClearFeedback: () => void;
}

export function StudentProfileForm({
  initialProfile,
  tracks,
  isSaving,
  saveError,
  saveSuccessMessage,
  onSave,
  onReset,
  onClearFeedback,
}: StudentProfileFormProps) {
  const [form, setForm] = useState<StudentProfileFormData>(initialProfile);
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const [skillInput, setSkillInput] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [locationInput, setLocationInput] = useState('');

  useEffect(() => {
    setForm(initialProfile);
    setErrors({});
    setSubmittedOnce(false);
  }, [initialProfile]);

  const completeness = calculateProfileCompleteness(form);

  const updateField = <K extends ProfileFieldName>(
    field: K,
    value: StudentProfileFormData[K],
  ) => {
    onClearFeedback();
    const nextForm = { ...form, [field]: value };
    setForm(nextForm);

    if (submittedOnce || errors[field]) {
      const nextErrors = validateStudentProfile(nextForm);
      setErrors((prevErrors) => {
        const updated = { ...prevErrors };
        if (nextErrors[field]) {
          updated[field] = nextErrors[field];
        } else {
          delete updated[field];
        }
        return updated;
      });
    }
  };

  const handleFieldBlur = (field: ProfileFieldName) => {
    const nextErrors = validateStudentProfile(form);
    setErrors((prev) => {
      const updated = { ...prev };
      if (nextErrors[field]) {
        updated[field] = nextErrors[field];
      } else {
        delete updated[field];
      }
      return updated;
    });
  };

  const handleAddSkill = (candidate?: string) => {
    const value = candidate ?? skillInput;
    const nextSkills = addUniqueTag(form.technicalSkills, value);
    if (nextSkills !== form.technicalSkills) {
      updateField('technicalSkills', nextSkills);
    }
    if (!candidate) {
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    updateField(
      'technicalSkills',
      form.technicalSkills.filter((skill) => skill !== skillToRemove),
    );
  };

  const handleToggleArrayItem = (
    field: 'preferredDomains' | 'preferredRoles',
    item: string,
  ) => {
    const current = form[field];
    const targetLower = item.toLowerCase();
    const exists = current.some((entry) => entry.toLowerCase() === targetLower);
    const next = exists
      ? current.filter((entry) => entry.toLowerCase() !== targetLower)
      : [...current, item];
    updateField(field, next);
  };

  const handleAddCustomRole = () => {
    const nextRoles = addUniqueTag(form.preferredRoles, roleInput);
    if (nextRoles !== form.preferredRoles) {
      updateField('preferredRoles', nextRoles);
    }
    setRoleInput('');
  };

  const handleAddLocation = () => {
    const nextLocations = addUniqueTag(form.preferredLocations, locationInput);
    if (nextLocations !== form.preferredLocations) {
      updateField('preferredLocations', nextLocations);
    }
    setLocationInput('');
  };

  const handleRemoveLocation = (locationToRemove: string) => {
    updateField(
      'preferredLocations',
      form.preferredLocations.filter((loc) => loc !== locationToRemove),
    );
  };

  const handleTagKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    onAdd: () => void,
  ) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onAdd();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedOnce(true);

    const validationErrors = validateStudentProfile(form);
    setErrors(validationErrors);

    if (hasValidationErrors(validationErrors)) {
      return;
    }

    await onSave(form);
  };

  const errorEntries = Object.entries(errors) as Array<[ProfileFieldName, string]>;
  const availableSuggestedSkills = SUGGESTED_SKILLS.filter(
    (skill) =>
      !form.technicalSkills.some(
        (existing) => existing.toLowerCase() === skill.toLowerCase(),
      ),
  );
  const customRoles = form.preferredRoles.filter(
    (role) =>
      !SUGGESTED_ROLES.some(
        (suggested) => suggested.toLowerCase() === role.toLowerCase(),
      ),
  );

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate>
      <div className="cr-profile-layout">
        <div className="cr-form-stack">
          {submittedOnce && errorEntries.length > 0 ? (
            <div className="cr-alert cr-alert--error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div>
                <strong>Please review {errorEntries.length} validation issue(s):</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {errorEntries.map(([field, message]) => (
                    <li key={field}>
                      <strong>{PROFILE_FIELD_LABELS[field]}:</strong> {message}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {saveError ? (
            <div className="cr-alert cr-alert--error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          ) : null}

          {saveSuccessMessage ? (
            <div className="cr-alert cr-alert--success" role="status">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{saveSuccessMessage}</span>
            </div>
          ) : null}

          {/* 1. Student Information */}
          <Card>
            <CardHeader>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={18} color="var(--color-primary)" aria-hidden="true" />
                  <h2 style={{ fontSize: '1.12rem' }}>Student Information</h2>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Core identity, contact details, and public developer links.
                </p>
              </div>
              <Badge tone="brand">Required</Badge>
            </CardHeader>

            <CardBody>
              <div className="cr-form-grid">
                <div className="cr-field">
                  <label htmlFor="profile-full-name" className="cr-field__label">
                    Full Name<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    className={`cr-input ${errors.fullName ? 'cr-input--error' : ''}`.trim()}
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    onBlur={() => handleFieldBlur('fullName')}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'profile-full-name-error' : undefined}
                    placeholder="e.g., Sanyukta Kale"
                  />
                  {errors.fullName ? (
                    <span id="profile-full-name-error" className="cr-field__error" role="alert">
                      {errors.fullName}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-email" className="cr-field__label">
                    Email Address<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    className={`cr-input ${errors.email ? 'cr-input--error' : ''}`.trim()}
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    onBlur={() => handleFieldBlur('email')}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'profile-email-error' : undefined}
                    placeholder="name@university.edu"
                  />
                  {errors.email ? (
                    <span id="profile-email-error" className="cr-field__error" role="alert">
                      {errors.email}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-location" className="cr-field__label">
                    Current Location<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-location"
                    type="text"
                    className={`cr-input ${errors.location ? 'cr-input--error' : ''}`.trim()}
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    onBlur={() => handleFieldBlur('location')}
                    aria-invalid={Boolean(errors.location)}
                    aria-describedby={errors.location ? 'profile-location-error' : undefined}
                    placeholder="City, State / Country"
                  />
                  {errors.location ? (
                    <span id="profile-location-error" className="cr-field__error" role="alert">
                      {errors.location}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-github" className="cr-field__label">
                    GitHub URL
                  </label>
                  <input
                    id="profile-github"
                    type="url"
                    className={`cr-input ${errors.githubUrl ? 'cr-input--error' : ''}`.trim()}
                    value={form.githubUrl}
                    onChange={(e) => updateField('githubUrl', e.target.value)}
                    onBlur={() => handleFieldBlur('githubUrl')}
                    aria-invalid={Boolean(errors.githubUrl)}
                    aria-describedby={errors.githubUrl ? 'profile-github-error' : undefined}
                    placeholder="https://github.com/username"
                  />
                  {errors.githubUrl ? (
                    <span id="profile-github-error" className="cr-field__error" role="alert">
                      {errors.githubUrl}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-linkedin" className="cr-field__label">
                    LinkedIn URL
                  </label>
                  <input
                    id="profile-linkedin"
                    type="url"
                    className={`cr-input ${errors.linkedinUrl ? 'cr-input--error' : ''}`.trim()}
                    value={form.linkedinUrl}
                    onChange={(e) => updateField('linkedinUrl', e.target.value)}
                    onBlur={() => handleFieldBlur('linkedinUrl')}
                    aria-invalid={Boolean(errors.linkedinUrl)}
                    aria-describedby={errors.linkedinUrl ? 'profile-linkedin-error' : undefined}
                    placeholder="https://linkedin.com/in/username"
                  />
                  {errors.linkedinUrl ? (
                    <span id="profile-linkedin-error" className="cr-field__error" role="alert">
                      {errors.linkedinUrl}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-portfolio" className="cr-field__label">
                    Portfolio Website URL
                  </label>
                  <input
                    id="profile-portfolio"
                    type="url"
                    className={`cr-input ${errors.portfolioUrl ? 'cr-input--error' : ''}`.trim()}
                    value={form.portfolioUrl}
                    onChange={(e) => updateField('portfolioUrl', e.target.value)}
                    onBlur={() => handleFieldBlur('portfolioUrl')}
                    aria-invalid={Boolean(errors.portfolioUrl)}
                    aria-describedby={errors.portfolioUrl ? 'profile-portfolio-error' : undefined}
                    placeholder="https://your-portfolio.dev"
                  />
                  {errors.portfolioUrl ? (
                    <span id="profile-portfolio-error" className="cr-field__error" role="alert">
                      {errors.portfolioUrl}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field cr-field--full">
                  <label htmlFor="profile-headline" className="cr-field__label">
                    Headline / Career Summary
                  </label>
                  <textarea
                    id="profile-headline"
                    className={`cr-textarea ${errors.headline ? 'cr-textarea--error' : ''}`.trim()}
                    value={form.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    onBlur={() => handleFieldBlur('headline')}
                    aria-invalid={Boolean(errors.headline)}
                    aria-describedby={
                      errors.headline ? 'profile-headline-error' : 'profile-headline-hint'
                    }
                    placeholder="Briefly describe your academic focus, projects, and internship goals..."
                  />
                  <span id="profile-headline-hint" className="cr-field__hint">
                    {form.headline.trim().length}/240 characters
                  </span>
                  {errors.headline ? (
                    <span id="profile-headline-error" className="cr-field__error" role="alert">
                      {errors.headline}
                    </span>
                  ) : null}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* 2. Education, Degree & Graduation Year */}
          <Card>
            <CardHeader>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <GraduationCap size={18} color="var(--color-primary)" aria-hidden="true" />
                  <h2 style={{ fontSize: '1.12rem' }}>Education, Degree & Graduation Year</h2>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Academic program details used to match student-eligible internships and new-grad roles.
                </p>
              </div>
              <Badge tone="brand">Required</Badge>
            </CardHeader>

            <CardBody>
              <div className="cr-form-grid">
                <div className="cr-field cr-field--full">
                  <label htmlFor="profile-institution" className="cr-field__label">
                    University / Institution<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-institution"
                    type="text"
                    className={`cr-input ${errors.institution ? 'cr-input--error' : ''}`.trim()}
                    value={form.institution}
                    onChange={(e) => updateField('institution', e.target.value)}
                    onBlur={() => handleFieldBlur('institution')}
                    aria-invalid={Boolean(errors.institution)}
                    aria-describedby={
                      errors.institution ? 'profile-institution-error' : undefined
                    }
                    placeholder="e.g., University of Engineering & Technology"
                  />
                  {errors.institution ? (
                    <span id="profile-institution-error" className="cr-field__error" role="alert">
                      {errors.institution}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-degree" className="cr-field__label">
                    Degree<span className="cr-field__required">*</span>
                  </label>
                  <select
                    id="profile-degree"
                    className={`cr-select ${errors.degree ? 'cr-select--error' : ''}`.trim()}
                    value={form.degree}
                    onChange={(e) => updateField('degree', e.target.value as DegreeType)}
                    onBlur={() => handleFieldBlur('degree')}
                    aria-required="true"
                    aria-invalid={Boolean(errors.degree)}
                    aria-describedby={errors.degree ? 'profile-degree-error' : undefined}
                  >
                    {DEGREE_OPTIONS.map((degree) => (
                      <option key={degree} value={degree}>
                        {degree}
                      </option>
                    ))}
                  </select>
                  {errors.degree ? (
                    <span id="profile-degree-error" className="cr-field__error" role="alert">
                      {errors.degree}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-major" className="cr-field__label">
                    Major / Field of Study<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-major"
                    type="text"
                    className={`cr-input ${errors.major ? 'cr-input--error' : ''}`.trim()}
                    value={form.major}
                    onChange={(e) => updateField('major', e.target.value)}
                    onBlur={() => handleFieldBlur('major')}
                    aria-invalid={Boolean(errors.major)}
                    aria-describedby={errors.major ? 'profile-major-error' : undefined}
                    placeholder="e.g., Computer Science"
                  />
                  {errors.major ? (
                    <span id="profile-major-error" className="cr-field__error" role="alert">
                      {errors.major}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-standing" className="cr-field__label">
                    Academic Standing<span className="cr-field__required">*</span>
                  </label>
                  <select
                    id="profile-standing"
                    className={`cr-select ${errors.academicStanding ? 'cr-select--error' : ''}`.trim()}
                    value={form.academicStanding}
                    onChange={(e) =>
                      updateField('academicStanding', e.target.value as AcademicStanding)
                    }
                    onBlur={() => handleFieldBlur('academicStanding')}
                    aria-required="true"
                    aria-invalid={Boolean(errors.academicStanding)}
                    aria-describedby={
                      errors.academicStanding ? 'profile-standing-error' : undefined
                    }
                  >
                    {ACADEMIC_STANDING_OPTIONS.map((standing) => (
                      <option key={standing} value={standing}>
                        {standing}
                      </option>
                    ))}
                  </select>
                  {errors.academicStanding ? (
                    <span id="profile-standing-error" className="cr-field__error" role="alert">
                      {errors.academicStanding}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-grad-year" className="cr-field__label">
                    Graduation Year<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-grad-year"
                    type="number"
                    min={MIN_GRADUATION_YEAR}
                    max={MAX_GRADUATION_YEAR}
                    className={`cr-input ${errors.graduationYear ? 'cr-input--error' : ''}`.trim()}
                    value={Number.isNaN(form.graduationYear) ? '' : form.graduationYear}
                    onChange={(e) =>
                      updateField(
                        'graduationYear',
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                      )
                    }
                    onBlur={() => handleFieldBlur('graduationYear')}
                    aria-invalid={Boolean(errors.graduationYear)}
                    aria-describedby={
                      errors.graduationYear ? 'profile-grad-year-error' : undefined
                    }
                  />
                  {errors.graduationYear ? (
                    <span id="profile-grad-year-error" className="cr-field__error" role="alert">
                      {errors.graduationYear}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-gpa" className="cr-field__label">
                    GPA / CGPA (Optional)
                  </label>
                  <input
                    id="profile-gpa"
                    type="text"
                    inputMode="decimal"
                    className={`cr-input ${errors.gpa ? 'cr-input--error' : ''}`.trim()}
                    value={form.gpa}
                    onChange={(e) => updateField('gpa', e.target.value)}
                    onBlur={() => handleFieldBlur('gpa')}
                    aria-invalid={Boolean(errors.gpa)}
                    aria-describedby={errors.gpa ? 'profile-gpa-error' : 'profile-gpa-hint'}
                    placeholder="e.g., 3.8 or 8.7"
                  />
                  <span id="profile-gpa-hint" className="cr-field__hint">
                    Supports 4.0 or 10.0 grading scales.
                  </span>
                  {errors.gpa ? (
                    <span id="profile-gpa-error" className="cr-field__error" role="alert">
                      {errors.gpa}
                    </span>
                  ) : null}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* 3. Technical Skills */}
          <Card>
            <CardHeader>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Code2 size={18} color="var(--color-primary)" aria-hidden="true" />
                  <h2 style={{ fontSize: '1.12rem' }}>Technical Skills</h2>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Add languages, frameworks, and developer tools you have practiced.
                </p>
              </div>
              <Badge tone="info">{form.technicalSkills.length} added</Badge>
            </CardHeader>

            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="cr-field">
                <label htmlFor="profile-skill-input" className="cr-field__label">
                  Add a Technical Skill<span className="cr-field__required">*</span>
                </label>
                <div className="cr-input-row">
                  <input
                    id="profile-skill-input"
                    type="text"
                    className={`cr-input ${errors.technicalSkills ? 'cr-input--error' : ''}`.trim()}
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => handleTagKeyDown(e, () => handleAddSkill())}
                    aria-invalid={Boolean(errors.technicalSkills)}
                    aria-describedby={
                      errors.technicalSkills ? 'profile-skills-error' : undefined
                    }
                    placeholder="Type a skill (e.g., React, Docker, PostgreSQL) and press Enter"
                  />
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => handleAddSkill()}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add Skill
                  </Button>
                </div>
                {errors.technicalSkills ? (
                  <span id="profile-skills-error" className="cr-field__error" role="alert">
                    {errors.technicalSkills}
                  </span>
                ) : null}
              </div>

              <div className="cr-chip-list" aria-label="Selected technical skills">
                {form.technicalSkills.map((skill) => (
                  <span key={skill} className="cr-tag">
                    <span>{skill}</span>
                    <button
                      type="button"
                      className="cr-tag__remove"
                      aria-label={`Remove ${skill}`}
                      onClick={() => handleRemoveSkill(skill)}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>

              {availableSuggestedSkills.length > 0 ? (
                <div>
                  <div className="cr-field__hint" style={{ marginBottom: 8 }}>
                    Quick-add popular skills:
                  </div>
                  <div className="cr-chip-list">
                    {availableSuggestedSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        className="cr-chip"
                        onClick={() => handleAddSkill(skill)}
                      >
                        <Plus size={13} aria-hidden="true" />
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {/* 4. Preferred Job Domains & Roles */}
          <Card>
            <CardHeader>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Compass size={18} color="var(--color-primary)" aria-hidden="true" />
                  <h2 style={{ fontSize: '1.12rem' }}>Preferred Job Domains & Roles</h2>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Select the industry areas, role titles, and CareerRadar track you want to prioritize.
                </p>
              </div>
              <Badge tone="brand">Required</Badge>
            </CardHeader>

            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="cr-field">
                <label htmlFor="profile-target-track" className="cr-field__label">
                  Primary CareerRadar Track<span className="cr-field__required">*</span>
                </label>
                <select
                  id="profile-target-track"
                  className={`cr-select ${errors.targetTrackId ? 'cr-select--error' : ''}`.trim()}
                  value={form.targetTrackId}
                  onChange={(e) => updateField('targetTrackId', e.target.value)}
                  onBlur={() => handleFieldBlur('targetTrackId')}
                  aria-required="true"
                  aria-invalid={Boolean(errors.targetTrackId)}
                  aria-describedby={
                    errors.targetTrackId ? 'profile-target-track-error' : undefined
                  }
                >
                  {tracks.length === 0 ? (
                    <option value="">No career tracks available</option>
                  ) : (
                    tracks.map((track) => (
                      <option key={track.id} value={track.id}>
                        {track.label}
                      </option>
                    ))
                  )}
                </select>
                {errors.targetTrackId ? (
                  <span
                    id="profile-target-track-error"
                    className="cr-field__error"
                    role="alert"
                  >
                    {errors.targetTrackId}
                  </span>
                ) : null}
              </div>

              <fieldset
                style={{ border: 'none', padding: 0, margin: 0 }}
                aria-describedby={errors.preferredDomains ? 'profile-domains-error' : undefined}
              >
                <legend className="cr-field__label" style={{ marginBottom: 8 }}>
                  Preferred Job Domains<span className="cr-field__required">*</span>
                </legend>
                <div className="cr-chip-list">
                  {JOB_DOMAIN_OPTIONS.map((domain) => {
                    const selected = form.preferredDomains.some(
                      (entry) => entry.toLowerCase() === domain.toLowerCase(),
                    );
                    return (
                      <button
                        key={domain}
                        type="button"
                        className={`cr-chip ${selected ? 'cr-chip--selected' : ''}`.trim()}
                        aria-pressed={selected}
                        onClick={() => handleToggleArrayItem('preferredDomains', domain)}
                      >
                        {domain}
                      </button>
                    );
                  })}
                </div>
                {errors.preferredDomains ? (
                  <span
                    id="profile-domains-error"
                    className="cr-field__error"
                    style={{ display: 'block', marginTop: 6 }}
                    role="alert"
                  >
                    {errors.preferredDomains}
                  </span>
                ) : null}
              </fieldset>

              <fieldset
                style={{ border: 'none', padding: 0, margin: 0 }}
                aria-describedby={errors.preferredRoles ? 'profile-roles-error' : undefined}
              >
                <legend className="cr-field__label" style={{ marginBottom: 8 }}>
                  Preferred Roles<span className="cr-field__required">*</span>
                </legend>
                <div className="cr-chip-list" style={{ marginBottom: 12 }}>
                  {SUGGESTED_ROLES.map((role) => {
                    const selected = form.preferredRoles.some(
                      (entry) => entry.toLowerCase() === role.toLowerCase(),
                    );
                    return (
                      <button
                        key={role}
                        type="button"
                        className={`cr-chip ${selected ? 'cr-chip--selected' : ''}`.trim()}
                        aria-pressed={selected}
                        onClick={() => handleToggleArrayItem('preferredRoles', role)}
                      >
                        {role}
                      </button>
                    );
                  })}
                  {customRoles.map((role) => (
                    <span key={role} className="cr-tag">
                      <span>{role}</span>
                      <button
                        type="button"
                        className="cr-tag__remove"
                        aria-label={`Remove ${role}`}
                        onClick={() => handleToggleArrayItem('preferredRoles', role)}
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-custom-role" className="cr-field__hint">
                    Add another target role title:
                  </label>
                  <div className="cr-input-row">
                    <input
                      id="profile-custom-role"
                      type="text"
                      className="cr-input"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      onKeyDown={(e) => handleTagKeyDown(e, handleAddCustomRole)}
                      placeholder="e.g., Developer Experience Intern"
                    />
                    <Button variant="secondary" size="md" onClick={handleAddCustomRole}>
                      <Plus size={16} aria-hidden="true" />
                      Add Role
                    </Button>
                  </div>
                </div>

                {errors.preferredRoles ? (
                  <span
                    id="profile-roles-error"
                    className="cr-field__error"
                    style={{ display: 'block', marginTop: 6 }}
                    role="alert"
                  >
                    {errors.preferredRoles}
                  </span>
                ) : null}
              </fieldset>
            </CardBody>
          </Card>

          {/* 5. Internship & Job Preferences */}
          <Card>
            <CardHeader>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Briefcase size={18} color="var(--color-primary)" aria-hidden="true" />
                  <h2 style={{ fontSize: '1.12rem' }}>Internship & Job Preferences</h2>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Define opportunity type, work environment, availability, and weekly study commitment.
                </p>
              </div>
              <Badge tone="brand">Required</Badge>
            </CardHeader>

            <CardBody>
              <div className="cr-form-grid">
                <div className="cr-field">
                  <label htmlFor="profile-opportunity-type" className="cr-field__label">
                    Opportunity Type<span className="cr-field__required">*</span>
                  </label>
                  <select
                    id="profile-opportunity-type"
                    className={`cr-select ${errors.opportunityType ? 'cr-select--error' : ''}`.trim()}
                    value={form.opportunityType}
                    onChange={(e) =>
                      updateField('opportunityType', e.target.value as OpportunityType)
                    }
                    onBlur={() => handleFieldBlur('opportunityType')}
                    aria-required="true"
                    aria-invalid={Boolean(errors.opportunityType)}
                    aria-describedby={
                      errors.opportunityType ? 'profile-opportunity-type-error' : undefined
                    }
                  >
                    {OPPORTUNITY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.opportunityType ? (
                    <span
                      id="profile-opportunity-type-error"
                      className="cr-field__error"
                      role="alert"
                    >
                      {errors.opportunityType}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-work-mode" className="cr-field__label">
                    Work Mode Preference<span className="cr-field__required">*</span>
                  </label>
                  <select
                    id="profile-work-mode"
                    className={`cr-select ${errors.workMode ? 'cr-select--error' : ''}`.trim()}
                    value={form.workMode}
                    onChange={(e) =>
                      updateField('workMode', e.target.value as WorkModePreference)
                    }
                    onBlur={() => handleFieldBlur('workMode')}
                    aria-required="true"
                    aria-invalid={Boolean(errors.workMode)}
                    aria-describedby={errors.workMode ? 'profile-work-mode-error' : undefined}
                  >
                    {WORK_MODE_OPTIONS.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                  {errors.workMode ? (
                    <span id="profile-work-mode-error" className="cr-field__error" role="alert">
                      {errors.workMode}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-availability" className="cr-field__label">
                    Availability Window<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-availability"
                    type="text"
                    className={`cr-input ${errors.availabilityWindow ? 'cr-input--error' : ''}`.trim()}
                    value={form.availabilityWindow}
                    onChange={(e) => updateField('availabilityWindow', e.target.value)}
                    onBlur={() => handleFieldBlur('availabilityWindow')}
                    aria-invalid={Boolean(errors.availabilityWindow)}
                    aria-describedby={
                      errors.availabilityWindow ? 'profile-availability-error' : undefined
                    }
                    placeholder="e.g., Summer 2027 (May – August)"
                  />
                  {errors.availabilityWindow ? (
                    <span id="profile-availability-error" className="cr-field__error" role="alert">
                      {errors.availabilityWindow}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field">
                  <label htmlFor="profile-weekly-hours" className="cr-field__label">
                    Weekly Prep Hours Goal<span className="cr-field__required">*</span>
                  </label>
                  <input
                    id="profile-weekly-hours"
                    type="number"
                    min={1}
                    max={60}
                    className={`cr-input ${errors.weeklyStudyHoursGoal ? 'cr-input--error' : ''}`.trim()}
                    value={Number.isNaN(form.weeklyStudyHoursGoal) ? '' : form.weeklyStudyHoursGoal}
                    onChange={(e) =>
                      updateField(
                        'weeklyStudyHoursGoal',
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                      )
                    }
                    onBlur={() => handleFieldBlur('weeklyStudyHoursGoal')}
                    aria-invalid={Boolean(errors.weeklyStudyHoursGoal)}
                    aria-describedby={
                      errors.weeklyStudyHoursGoal ? 'profile-weekly-hours-error' : undefined
                    }
                  />
                  {errors.weeklyStudyHoursGoal ? (
                    <span id="profile-weekly-hours-error" className="cr-field__error" role="alert">
                      {errors.weeklyStudyHoursGoal}
                    </span>
                  ) : null}
                </div>

                <div className="cr-field cr-field--full">
                  <label htmlFor="profile-pref-location-input" className="cr-field__label">
                    Preferred Work Locations<span className="cr-field__required">*</span>
                  </label>
                  <div className="cr-input-row">
                    <input
                      id="profile-pref-location-input"
                      type="text"
                      className={`cr-input ${errors.preferredLocations ? 'cr-input--error' : ''}`.trim()}
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      onKeyDown={(e) => handleTagKeyDown(e, handleAddLocation)}
                      aria-invalid={Boolean(errors.preferredLocations)}
                      aria-describedby={
                        errors.preferredLocations ? 'profile-pref-locations-error' : undefined
                      }
                      placeholder="e.g., Remote, Seattle, WA, Bengaluru"
                    />
                    <Button variant="secondary" size="md" onClick={handleAddLocation}>
                      <Plus size={16} aria-hidden="true" />
                      Add Location
                    </Button>
                  </div>
                  {errors.preferredLocations ? (
                    <span
                      id="profile-pref-locations-error"
                      className="cr-field__error"
                      role="alert"
                    >
                      {errors.preferredLocations}
                    </span>
                  ) : null}

                  <div className="cr-chip-list" style={{ marginTop: 8 }}>
                    {form.preferredLocations.map((loc) => (
                      <span key={loc} className="cr-tag">
                        <span>{loc}</span>
                        <button
                          type="button"
                          className="cr-tag__remove"
                          aria-label={`Remove location ${loc}`}
                          onClick={() => handleRemoveLocation(loc)}
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Form Action Footer */}
          <Card>
            <div className="cr-form-actions">
              <Button
                variant="secondary"
                size="md"
                onClick={() => void onReset()}
                disabled={isSaving}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reset to Sample Profile
              </Button>

              <Button type="submit" variant="primary" size="md" disabled={isSaving}>
                <Save size={16} aria-hidden="true" />
                {isSaving ? 'Saving Profile...' : 'Save Student Profile'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Sticky Live Profile Summary & Completeness Panel */}
        <aside className="cr-profile-sidebar" aria-label="Profile completeness summary">
          <Card>
            <CardHeader>
              <div>
                <h2 style={{ fontSize: '1.08rem' }}>Profile Completeness</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  Complete all sections so CareerRadar AI can tailor future role matching.
                </p>
              </div>
              <Badge tone={completeness.percentage === 100 ? 'success' : 'brand'}>
                {completeness.percentage}%
              </Badge>
            </CardHeader>

            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <ProgressBar
                label={`${completeness.completedChecks} of ${completeness.totalChecks} sections ready`}
                value={completeness.percentage}
                tone={completeness.percentage === 100 ? 'success' : 'primary'}
              />

              {completeness.missingItems.length > 0 ? (
                <div>
                  <div
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: 'var(--color-text-secondary)',
                      marginBottom: 6,
                    }}
                  >
                    Recommended next additions:
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      fontSize: '0.84rem',
                      color: 'var(--color-text-muted)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {completeness.missingItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="cr-alert cr-alert--success">
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <span>All core profile sections are complete.</span>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 style={{ fontSize: '1.05rem' }}>Student Snapshot</h2>
            </CardHeader>
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  {form.fullName.trim() || 'Student Name'}
                </div>
                <div style={{ color: 'var(--color-text-secondary)' }}>
                  {form.degree} {form.major || 'Major'} · Class of{' '}
                  {Number.isInteger(form.graduationYear) ? form.graduationYear : '—'}
                </div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>
                  {form.institution || 'Institution'}
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--color-border)',
                  paddingTop: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div>
                  <strong>Seeking:</strong> {form.opportunityType} ({form.workMode})
                </div>
                <div>
                  <strong>Availability:</strong> {form.availabilityWindow || '—'}
                </div>
                <div>
                  <strong>Skills:</strong> {form.technicalSkills.length} listed
                </div>
                <div>
                  <strong>Domains:</strong> {form.preferredDomains.length} selected
                </div>
                <div>
                  <strong>Roles:</strong> {form.preferredRoles.length} targeted
                </div>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </form>
  );
}
