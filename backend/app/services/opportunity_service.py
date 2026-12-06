from dataclasses import dataclass
from datetime import datetime, timezone
import math
from urllib.parse import urlsplit

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import CareerTrackRecord, OpportunityDetailsRecord, OpportunityRecord
from ..schemas.career import DataSourceMetaSchema
from ..schemas.opportunity import (
    CompensationPreference,
    OpportunityDetailSchema,
    OpportunityFeedPayloadSchema,
    OpportunityJobType,
    OpportunityPaginationSchema,
    OpportunitySortBy,
    OpportunityVerificationStatus,
    OpportunityWorkMode,
    SortOrder,
)


@dataclass(frozen=True)
class OpportunitySearchCriteria:
    """Validated query parameters for opportunity search."""

    q: str | None = None
    track_id: str | None = None
    domain: str | None = None
    role: str | None = None
    skill: str | None = None
    location: str | None = None
    work_mode: OpportunityWorkMode | None = None
    opportunity_type: OpportunityJobType | None = None
    compensation_type: CompensationPreference | None = None
    duration: str | None = None
    company: str | None = None
    verification_status: OpportunityVerificationStatus | None = None
    page: int = 1
    page_size: int = 12
    sort_by: OpportunitySortBy = "relevance"
    sort_order: SortOrder = "desc"


def _normalize_optional_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _parse_skills_filter(raw_skill: str | None) -> list[str]:
    cleaned = _normalize_optional_text(raw_skill)
    if not cleaned:
        return []
    return [token.strip().lower() for token in cleaned.split(",") if token.strip()]


def _format_utc_timestamp(dt: datetime) -> str:
    aware = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
    return aware.strftime("%Y-%m-%dT%H:%M:%SZ")


def _safe_http_url(raw_url: str) -> str:
    trimmed = raw_url.strip()
    if not trimmed:
        return ""
    parsed = urlsplit(trimmed)
    if parsed.scheme.lower() in {"http", "https"} and parsed.netloc:
        return trimmed
    return ""


def _to_detail_schema(
    opp: OpportunityRecord,
    details: OpportunityDetailsRecord,
) -> OpportunityDetailSchema:
    return OpportunityDetailSchema(
        id=opp.id,
        track_id=opp.track_id,
        title=opp.role,
        company_name=opp.organization,
        location=opp.location,
        work_mode=details.work_mode,  # type: ignore[arg-type]
        opportunity_type=details.opportunity_type,  # type: ignore[arg-type]
        compensation=details.compensation,
        duration=details.duration,
        eligibility=details.eligibility,
        application_deadline=details.application_deadline,
        source_name=details.source_name,
        verification_status=details.verification_status,  # type: ignore[arg-type]
        application_url=_safe_http_url(details.application_url),
        readiness_fit=opp.readiness_fit,
        summary=details.summary,
        responsibilities=list(details.responsibilities),
        required_skills=list(details.required_skills),
        domain=details.domain,
        is_paid=details.is_paid,
        is_sample=details.source_type == "sample",
        last_checked_at=_format_utc_timestamp(details.last_checked_at),
    )


def _matches_filters(
    opp: OpportunityRecord,
    details: OpportunityDetailsRecord,
    criteria: OpportunitySearchCriteria,
    skill_tokens: list[str],
) -> bool:
    if criteria.track_id and opp.track_id != criteria.track_id:
        return False
    if criteria.work_mode and details.work_mode != criteria.work_mode:
        return False
    if criteria.opportunity_type and details.opportunity_type != criteria.opportunity_type:
        return False
    if (
        criteria.verification_status
        and details.verification_status != criteria.verification_status
    ):
        return False
    if criteria.compensation_type == "paid" and details.is_paid is not True:
        return False
    if criteria.compensation_type == "unpaid" and details.is_paid is not False:
        return False
    if criteria.domain and criteria.domain.lower() not in details.domain.lower():
        return False
    if criteria.location and criteria.location.lower() not in opp.location.lower():
        return False
    if criteria.duration and criteria.duration.lower() not in details.duration.lower():
        return False
    if criteria.company and criteria.company.lower() not in opp.organization.lower():
        return False

    if criteria.role:
        role_query = criteria.role.lower()
        if role_query not in opp.role.lower() and role_query not in details.summary.lower():
            return False

    if skill_tokens:
        item_skills_lower = [item.lower() for item in details.required_skills]
        for token in skill_tokens:
            if not any(token in skill_name for skill_name in item_skills_lower):
                return False

    if criteria.q:
        query = criteria.q.lower()
        haystack = " ".join(
            [
                opp.role,
                opp.organization,
                opp.location,
                details.domain,
                details.eligibility,
                details.summary,
                details.source_name,
                *details.required_skills,
            ]
        ).lower()
        if query not in haystack:
            return False

    return True


def _compute_relevance_score(
    opp: OpportunityRecord,
    details: OpportunityDetailsRecord,
    criteria: OpportunitySearchCriteria,
    skill_tokens: list[str],
) -> int:
    score = 0
    if criteria.q:
        q_lower = criteria.q.lower()
        if q_lower in opp.role.lower():
            score += 4
        if any(q_lower in skill.lower() for skill in details.required_skills):
            score += 3
        if q_lower in opp.organization.lower() or q_lower in details.domain.lower():
            score += 2
        if q_lower in opp.location.lower() or q_lower in details.summary.lower():
            score += 1
    if criteria.role and criteria.role.lower() in opp.role.lower():
        score += 3
    if skill_tokens:
        score += len(skill_tokens) * 2
    return score


def _deduplicate_rows(
    rows: list[tuple[OpportunityRecord, OpportunityDetailsRecord]],
) -> list[tuple[OpportunityRecord, OpportunityDetailsRecord]]:
    seen_keys: dict[tuple[str, str, str], tuple[OpportunityRecord, OpportunityDetailsRecord]] = {}
    for opp, details in rows:
        canonical_key = (
            opp.organization.strip().lower(),
            opp.role.strip().lower(),
            details.application_url.strip().lower(),
        )
        existing = seen_keys.get(canonical_key)
        if existing is None:
            seen_keys[canonical_key] = (opp, details)
            continue
        prev_opp, prev_details = existing
        if (_format_utc_timestamp(details.last_checked_at), opp.readiness_fit) > (
            _format_utc_timestamp(prev_details.last_checked_at),
            prev_opp.readiness_fit,
        ):
            seen_keys[canonical_key] = (opp, details)
    return list(seen_keys.values())


def _sort_rows(
    rows: list[tuple[OpportunityRecord, OpportunityDetailsRecord]],
    criteria: OpportunitySearchCriteria,
    skill_tokens: list[str],
) -> list[tuple[OpportunityRecord, OpportunityDetailsRecord]]:
    reverse = criteria.sort_order == "desc"

    if criteria.sort_by == "readinessFit":
        return sorted(
            rows,
            key=lambda pair: (pair[0].readiness_fit, pair[0].id),
            reverse=reverse,
        )

    if criteria.sort_by == "recent":
        return sorted(
            rows,
            key=lambda pair: (_format_utc_timestamp(pair[1].last_checked_at), pair[0].id),
            reverse=reverse,
        )

    if criteria.sort_by == "deadline":
        with_deadline = [pair for pair in rows if pair[1].application_deadline]
        without_deadline = [pair for pair in rows if not pair[1].application_deadline]
        sorted_with = sorted(
            with_deadline,
            key=lambda pair: (str(pair[1].application_deadline), pair[0].id),
            reverse=reverse,
        )
        sorted_without = sorted(without_deadline, key=lambda pair: pair[0].id)
        return sorted_with + sorted_without

    return sorted(
        rows,
        key=lambda pair: (
            _compute_relevance_score(pair[0], pair[1], criteria, skill_tokens),
            pair[0].readiness_fit,
            pair[0].id,
        ),
        reverse=reverse,
    )


def search_opportunities(
    db: Session,
    raw_criteria: OpportunitySearchCriteria,
) -> OpportunityFeedPayloadSchema:
    """Search, filter, deduplicate, sort, and paginate persisted opportunities."""
    criteria = OpportunitySearchCriteria(
        q=_normalize_optional_text(raw_criteria.q),
        track_id=_normalize_optional_text(raw_criteria.track_id),
        domain=_normalize_optional_text(raw_criteria.domain),
        role=_normalize_optional_text(raw_criteria.role),
        skill=_normalize_optional_text(raw_criteria.skill),
        location=_normalize_optional_text(raw_criteria.location),
        work_mode=raw_criteria.work_mode,
        opportunity_type=raw_criteria.opportunity_type,
        compensation_type=raw_criteria.compensation_type,
        duration=_normalize_optional_text(raw_criteria.duration),
        company=_normalize_optional_text(raw_criteria.company),
        verification_status=raw_criteria.verification_status,
        page=raw_criteria.page,
        page_size=raw_criteria.page_size,
        sort_by=raw_criteria.sort_by,
        sort_order=raw_criteria.sort_order,
    )

    if criteria.track_id is not None:
        track = db.get(CareerTrackRecord, criteria.track_id)
        if track is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Career track '{criteria.track_id}' was not found.",
            )

    stmt = (
        select(OpportunityRecord, OpportunityDetailsRecord)
        .join(
            OpportunityDetailsRecord,
            OpportunityRecord.id == OpportunityDetailsRecord.opportunity_id,
        )
        .order_by(OpportunityRecord.id)
    )
    all_rows = list(db.execute(stmt).tuples().all())
    unique_rows = _deduplicate_rows(all_rows)

    skill_tokens = _parse_skills_filter(criteria.skill)
    matched_rows = [
        pair
        for pair in unique_rows
        if _matches_filters(pair[0], pair[1], criteria, skill_tokens)
    ]
    sorted_rows = _sort_rows(matched_rows, criteria, skill_tokens)

    total_items = len(sorted_rows)
    total_pages = max(1, math.ceil(total_items / criteria.page_size))
    offset = (criteria.page - 1) * criteria.page_size
    page_rows = sorted_rows[offset : offset + criteria.page_size]

    opportunities = [_to_detail_schema(opp, details) for opp, details in page_rows]

    has_live_rows = any(details.source_type != "sample" for _, details in unique_rows)
    latest_checked_dt = max(
        (details.last_checked_at for _, details in (page_rows or unique_rows)),
        default=datetime.now(timezone.utc),
    )

    meta = DataSourceMetaSchema(
        source="api" if has_live_rows else "sample",
        label="FastAPI Opportunity Search" if has_live_rows else "Sample Opportunity Catalog",
        note=(
            "Serving database-backed opportunity listings."
            if has_live_rows
            else "Serving database-backed starter sample listings. Live external job feeds are not connected yet; listings remain Pending Verification until verified."
        ),
        last_updated=_format_utc_timestamp(latest_checked_dt),
    )

    return OpportunityFeedPayloadSchema(
        meta=meta,
        opportunities=opportunities,
        pagination=OpportunityPaginationSchema(
            page=criteria.page,
            page_size=criteria.page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    )


def get_opportunity_by_id(
    db: Session,
    opportunity_id: str,
) -> OpportunityDetailSchema:
    """Return full details for a single persisted opportunity or raise 404."""
    row = db.execute(
        select(OpportunityRecord, OpportunityDetailsRecord)
        .join(
            OpportunityDetailsRecord,
            OpportunityRecord.id == OpportunityDetailsRecord.opportunity_id,
        )
        .where(OpportunityRecord.id == opportunity_id)
    ).first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Opportunity '{opportunity_id}' was not found.",
        )

    opp, details = row
    return _to_detail_schema(opp, details)
