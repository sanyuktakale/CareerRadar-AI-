import re
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel

from .career import DataSourceMetaSchema
from .common import CamelModel

AcademicStanding = Literal[
    "Freshman (1st Year)",
    "Sophomore (2nd Year)",
    "Junior (3rd Year)",
    "Senior (4th Year)",
    "Graduate Student",
    "Recent Graduate",
]

DegreeType = Literal[
    "B.S.",
    "B.A.",
    "B.Tech",
    "B.E.",
    "M.S.",
    "M.Tech",
    "Associate Degree",
    "Certificate / Bootcamp",
]

OpportunityType = Literal[
    "Internship",
    "Full-Time / New Grad",
    "Co-op",
    "Internship & Full-Time",
]

WorkModePreference = Literal["Remote", "Hybrid", "On-site", "Flexible"]

MIN_GRADUATION_YEAR = 2020
MAX_GRADUATION_YEAR = 2035
MAX_EMAIL_LENGTH = 254
MAX_URL_LENGTH = 500
MAX_HEADLINE_LENGTH = 240
MAX_AVAILABILITY_LENGTH = 120
MAX_TRACK_ID_LENGTH = 64
MAX_SKILL_LENGTH = 40
MAX_SKILLS_COUNT = 30
MAX_PREFERENCE_ITEM_LENGTH = 80
MAX_PREFERENCE_ITEMS_COUNT = 20

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
STRICT_DECIMAL_GPA_PATTERN = re.compile(r"^\d{1,2}(\.\d{1,2})?$")


def _validate_length_text(
    value: str,
    label: str,
    min_len: int,
    max_len: int,
) -> str:
    trimmed = value.strip()
    if len(trimmed) < min_len:
        raise ValueError(f"{label} must be at least {min_len} character(s).")
    if len(trimmed) > max_len:
        raise ValueError(f"{label} must be {max_len} characters or fewer.")
    return trimmed


def _validate_headline(value: str) -> str:
    trimmed = value.strip()
    if len(trimmed) > MAX_HEADLINE_LENGTH:
        raise ValueError(f"Headline must be {MAX_HEADLINE_LENGTH} characters or fewer.")
    return trimmed


def _validate_email(value: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        raise ValueError("Email address is required.")
    if len(trimmed) > MAX_EMAIL_LENGTH:
        raise ValueError(f"Email address must be {MAX_EMAIL_LENGTH} characters or fewer.")
    if not EMAIL_PATTERN.match(trimmed):
        raise ValueError("Enter a valid email address.")
    return trimmed


def _validate_optional_http_url(value: str, label: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        return ""
    if len(trimmed) > MAX_URL_LENGTH:
        raise ValueError(f"{label} must be {MAX_URL_LENGTH} characters or fewer.")
    if any(ch.isspace() for ch in trimmed):
        raise ValueError(f"{label} must not contain whitespace.")
    parsed = urlsplit(trimmed)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"{label} must start with http:// or https://.")
    try:
        _ = parsed.port
    except ValueError as exc:
        raise ValueError(f"{label} contains an invalid port.") from exc
    return trimmed


def _validate_gpa(value: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        return ""
    if not STRICT_DECIMAL_GPA_PATTERN.match(trimmed):
        raise ValueError(
            "GPA must be a decimal number between 0.0 and 10.0 with up to 2 decimal places."
        )
    numeric = float(trimmed)
    if numeric < 0.0 or numeric > 10.0:
        raise ValueError(
            "GPA must be a decimal number between 0.0 and 10.0 with up to 2 decimal places."
        )
    return trimmed


def _normalize_tag_list(
    items: list[str],
    label: str,
    min_items: int,
    max_items: int,
    max_item_len: int,
) -> list[str]:
    deduped: list[str] = []
    seen_lower: set[str] = set()
    for raw in items:
        normalized = re.sub(r"\s+", " ", raw.strip())
        if not normalized:
            raise ValueError(f"{label} must not contain blank items.")
        if len(normalized) > max_item_len:
            raise ValueError(f"Each item in {label} must be {max_item_len} characters or fewer.")
        key = normalized.lower()
        if key not in seen_lower:
            seen_lower.add(key)
            deduped.append(normalized)

    if len(deduped) < min_items:
        raise ValueError(f"{label} must include at least {min_items} item(s).")
    if len(deduped) > max_items:
        raise ValueError(f"{label} must have {max_items} or fewer items.")
    return deduped


FullNameField = Annotated[
    str, AfterValidator(lambda v: _validate_length_text(v, "Full name", 2, 100))
]
EmailField = Annotated[str, AfterValidator(_validate_email)]
LocationField = Annotated[
    str, AfterValidator(lambda v: _validate_length_text(v, "Location", 2, 120))
]
HeadlineField = Annotated[str, AfterValidator(_validate_headline)]
GithubUrlField = Annotated[
    str, AfterValidator(lambda v: _validate_optional_http_url(v, "GitHub URL"))
]
LinkedinUrlField = Annotated[
    str, AfterValidator(lambda v: _validate_optional_http_url(v, "LinkedIn URL"))
]
PortfolioUrlField = Annotated[
    str, AfterValidator(lambda v: _validate_optional_http_url(v, "Portfolio URL"))
]
InstitutionField = Annotated[
    str, AfterValidator(lambda v: _validate_length_text(v, "Institution", 2, 140))
]
MajorField = Annotated[
    str, AfterValidator(lambda v: _validate_length_text(v, "Major", 2, 120))
]
GradYearField = Annotated[
    int, Field(strict=True, ge=MIN_GRADUATION_YEAR, le=MAX_GRADUATION_YEAR)
]
GpaField = Annotated[str, AfterValidator(_validate_gpa)]
TechnicalSkillsField = Annotated[
    list[str],
    AfterValidator(
        lambda v: _normalize_tag_list(
            v, "technicalSkills", 1, MAX_SKILLS_COUNT, MAX_SKILL_LENGTH
        )
    ),
]
TargetTrackIdField = Annotated[
    str,
    AfterValidator(
        lambda v: _validate_length_text(v, "Target career track", 1, MAX_TRACK_ID_LENGTH)
    ),
]
PreferredDomainsField = Annotated[
    list[str],
    AfterValidator(
        lambda v: _normalize_tag_list(
            v,
            "preferredDomains",
            1,
            MAX_PREFERENCE_ITEMS_COUNT,
            MAX_PREFERENCE_ITEM_LENGTH,
        )
    ),
]
PreferredRolesField = Annotated[
    list[str],
    AfterValidator(
        lambda v: _normalize_tag_list(
            v,
            "preferredRoles",
            1,
            MAX_PREFERENCE_ITEMS_COUNT,
            MAX_PREFERENCE_ITEM_LENGTH,
        )
    ),
]
PreferredLocationsField = Annotated[
    list[str],
    AfterValidator(
        lambda v: _normalize_tag_list(
            v,
            "preferredLocations",
            1,
            MAX_PREFERENCE_ITEMS_COUNT,
            MAX_PREFERENCE_ITEM_LENGTH,
        )
    ),
]
AvailabilityWindowField = Annotated[
    str,
    AfterValidator(
        lambda v: _validate_length_text(
            v, "Availability window", 2, MAX_AVAILABILITY_LENGTH
        )
    ),
]
WeeklyHoursField = Annotated[int, Field(strict=True, ge=1, le=60)]


class StudentProfileFullSchema(CamelModel):
    """Full student profile representation returned to the frontend."""

    id: str
    full_name: str
    email: str
    location: str
    headline: str
    github_url: str
    linkedin_url: str
    portfolio_url: str
    institution: str
    degree: DegreeType
    major: str
    academic_standing: AcademicStanding
    graduation_year: int
    gpa: str
    technical_skills: list[str]
    target_track_id: str
    preferred_domains: list[str]
    preferred_roles: list[str]
    opportunity_type: OpportunityType
    work_mode: WorkModePreference
    preferred_locations: list[str]
    availability_window: str
    weekly_study_hours_goal: int


class StudentProfilePayloadSchema(CamelModel):
    """Response envelope matching frontend StudentProfilePayload."""

    meta: DataSourceMetaSchema
    profile: StudentProfileFullSchema


class StudentProfileUpdateRequest(CamelModel):
    """Request schema for creating (POST) or replacing (PUT) the student profile.

    Excludes server-owned `id` and rejects unknown fields (`extra="forbid"`),
    matching frontend `StudentProfileUpdateInput`.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )

    full_name: FullNameField
    email: EmailField
    location: LocationField
    headline: HeadlineField = ""
    github_url: GithubUrlField = ""
    linkedin_url: LinkedinUrlField = ""
    portfolio_url: PortfolioUrlField = ""
    institution: InstitutionField
    degree: DegreeType
    major: MajorField
    academic_standing: AcademicStanding
    graduation_year: GradYearField
    gpa: GpaField = ""
    technical_skills: TechnicalSkillsField
    target_track_id: TargetTrackIdField
    preferred_domains: PreferredDomainsField
    preferred_roles: PreferredRolesField
    opportunity_type: OpportunityType
    work_mode: WorkModePreference
    preferred_locations: PreferredLocationsField
    availability_window: AvailabilityWindowField
    weekly_study_hours_goal: WeeklyHoursField


class StudentProfilePatchRequest(CamelModel):
    """Partial update schema for PATCH /api/v1/profile."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )

    full_name: FullNameField | None = None
    email: EmailField | None = None
    location: LocationField | None = None
    headline: HeadlineField | None = None
    github_url: GithubUrlField | None = None
    linkedin_url: LinkedinUrlField | None = None
    portfolio_url: PortfolioUrlField | None = None
    institution: InstitutionField | None = None
    degree: DegreeType | None = None
    major: MajorField | None = None
    academic_standing: AcademicStanding | None = None
    graduation_year: GradYearField | None = None
    gpa: GpaField | None = None
    technical_skills: TechnicalSkillsField | None = None
    target_track_id: TargetTrackIdField | None = None
    preferred_domains: PreferredDomainsField | None = None
    preferred_roles: PreferredRolesField | None = None
    opportunity_type: OpportunityType | None = None
    work_mode: WorkModePreference | None = None
    preferred_locations: PreferredLocationsField | None = None
    availability_window: AvailabilityWindowField | None = None
    weekly_study_hours_goal: WeeklyHoursField | None = None

    @model_validator(mode="after")
    def ensure_non_empty_and_non_null_fields(self) -> "StudentProfilePatchRequest":
        if not self.model_fields_set:
            raise ValueError("Provide at least one profile field to update.")
        for field_name in self.model_fields_set:
            if getattr(self, field_name) is None:
                raise ValueError(f"Field '{to_camel(field_name)}' must not be null.")
        return self
