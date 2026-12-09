from typing import Literal

from pydantic import Field

from .career import DataSourceMetaSchema
from .common import CamelModel

OpportunityWorkMode = Literal["Remote", "Hybrid", "On-site"]
OpportunityJobType = Literal["Internship", "Full-Time", "Co-op", "Apprenticeship"]
OpportunityVerificationStatus = Literal[
    "Verified", "Official Source", "Pending Verification"
]
CompensationPreference = Literal["paid", "unpaid", "undisclosed"]
OpportunitySortBy = Literal["relevance", "readinessFit", "deadline", "recent"]
SortOrder = Literal["asc", "desc"]


class OpportunityDetailSchema(CamelModel):
    """Rich opportunity schema aligned with frontend OpportunityDetailItem."""

    id: str
    track_id: str
    title: str
    company_name: str
    location: str
    work_mode: OpportunityWorkMode
    opportunity_type: OpportunityJobType
    compensation: str | None = None
    duration: str
    eligibility: str
    application_deadline: str | None = None
    source_name: str
    verification_status: OpportunityVerificationStatus
    application_url: str
    readiness_fit: int = Field(ge=0, le=100)
    summary: str
    responsibilities: list[str]
    required_skills: list[str]
    domain: str | None = None
    is_paid: bool | None = None
    is_sample: bool = True
    last_checked_at: str | None = None


class OpportunityPaginationSchema(CamelModel):
    """Pagination metadata matching frontend OpportunityPagination."""

    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=50)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=1)


class OpportunityFeedPayloadSchema(CamelModel):
    """Response envelope matching frontend OpportunityFeedPayload."""

    meta: DataSourceMetaSchema
    opportunities: list[OpportunityDetailSchema]
    pagination: OpportunityPaginationSchema
