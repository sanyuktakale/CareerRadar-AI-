from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...schemas.common import ApiErrorResponse
from ...schemas.opportunity import (
    CompensationPreference,
    OpportunityDetailSchema,
    OpportunityFeedPayloadSchema,
    OpportunityJobType,
    OpportunitySortBy,
    OpportunityVerificationStatus,
    OpportunityWorkMode,
    SortOrder,
)
from ...services.opportunity_service import (
    OpportunitySearchCriteria,
    get_opportunity_by_id,
    search_opportunities,
)

router = APIRouter(prefix="/opportunities", tags=["Opportunities"])

OpportunityIdPath = Annotated[
    str,
    Path(
        min_length=1,
        max_length=64,
        pattern=r"^[a-z0-9-]+$",
        description="Opportunity identifier slug (e.g., opp-1).",
    ),
]


@router.get(
    "",
    response_model=OpportunityFeedPayloadSchema,
    responses={
        404: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Search, filter, sort, and paginate opportunities",
)
def list_opportunities(
    q: Annotated[str | None, Query(max_length=120)] = None,
    track_id: Annotated[
        str | None,
        Query(
            alias="trackId",
            min_length=1,
            max_length=64,
            pattern=r"^[a-z0-9-]+$",
        ),
    ] = None,
    domain: Annotated[str | None, Query(max_length=80)] = None,
    role: Annotated[str | None, Query(max_length=120)] = None,
    skill: Annotated[str | None, Query(max_length=120)] = None,
    location: Annotated[str | None, Query(max_length=120)] = None,
    work_mode: Annotated[OpportunityWorkMode | None, Query(alias="workMode")] = None,
    opportunity_type: Annotated[
        OpportunityJobType | None, Query(alias="opportunityType")
    ] = None,
    compensation_type: Annotated[
        CompensationPreference | None, Query(alias="compensationType")
    ] = None,
    duration: Annotated[str | None, Query(max_length=80)] = None,
    company: Annotated[str | None, Query(max_length=120)] = None,
    verification_status: Annotated[
        OpportunityVerificationStatus | None, Query(alias="verificationStatus")
    ] = None,
    page: Annotated[int, Query(ge=1, le=1000)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=50)] = 12,
    sort_by: Annotated[OpportunitySortBy, Query(alias="sortBy")] = "relevance",
    sort_order: Annotated[SortOrder, Query(alias="sortOrder")] = "desc",
    db: Session = Depends(get_db),
) -> OpportunityFeedPayloadSchema:
    """Return deduplicated, filtered, sorted, and paginated opportunity listings."""
    criteria = OpportunitySearchCriteria(
        q=q,
        track_id=track_id,
        domain=domain,
        role=role,
        skill=skill,
        location=location,
        work_mode=work_mode,
        opportunity_type=opportunity_type,
        compensation_type=compensation_type,
        duration=duration,
        company=company,
        verification_status=verification_status,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return search_opportunities(db, criteria)


@router.get(
    "/{opportunity_id}",
    response_model=OpportunityDetailSchema,
    responses={
        404: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Get opportunity details by ID",
)
def read_opportunity_detail(
    opportunity_id: OpportunityIdPath,
    db: Session = Depends(get_db),
) -> OpportunityDetailSchema:
    """Return a single persisted opportunity record with full details."""
    return get_opportunity_by_id(db, opportunity_id)
