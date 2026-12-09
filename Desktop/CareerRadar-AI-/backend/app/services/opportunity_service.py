from dataclasses import dataclass
from datetime import datetime, timezone
import math
from urllib.parse import urlsplit

from fastapi import HTTPException, status
from sqlalchemy import Text, and_, case, cast, or_, select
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


ALLOWED_SORT_FIELDS: frozenset[str] = frozenset(
    {"relevance", "readinessFit", "deadline", "recent"}
)
ALLOWED_SORT_ORDERS: frozenset[str] = frozenset({"asc", "desc"})


def _normalize_optional_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcards so partial matches treat %, _, and \\ literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _contains_ci(column, value: str):
    return column.ilike(f"%{_escape_like(value)}%", escape="\\")


def _parse_skills_filter(raw_skill: str | None) -> list[str]:
    cleaned = _normalize_optional_text(raw_skill)
    if not cleaned:
        return []
    return [token.strip().lower() for token in cleaned.split(",") if token.strip()]


def _format_utc_timestamp(dt: datetime | None) -> str | None:
    if dt is None:
        return None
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
    if criteria.compensation_type == "undisclosed" and details.is_paid is not None:
        return False
    if criteria.domain and (
        not details.domain or criteria.domain.lower() not in details.domain.lower()
    ):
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
                details.domain or "",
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
        if (
            q_lower in opp.organization.lower()
            or (details.domain and q_lower in details.domain.lower())
        ):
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
        if (_format_utc_timestamp(details.last_checked_at) or "", opp.readiness_fit) > (
            _format_utc_timestamp(prev_details.last_checked_at) or "",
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
        with_checked = [pair for pair in rows if pair[1].last_checked_at is not None]
        without_checked = [pair for pair in rows if pair[1].last_checked_at is None]
        sorted_with = sorted(
            with_checked,
            key=lambda pair: (_format_utc_timestamp(pair[1].last_checked_at) or "", pair[0].id),
            reverse=reverse,
        )
        sorted_without = sorted(without_checked, key=lambda pair: pair[0].id)
        return sorted_with + sorted_without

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

    if criteria.sort_by not in ALLOWED_SORT_FIELDS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unsupported sortBy '{criteria.sort_by}'.",
        )
    if criteria.sort_order not in ALLOWED_SORT_ORDERS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unsupported sortOrder '{criteria.sort_order}'.",
        )

    if criteria.track_id is not None:
        track = db.get(CareerTrackRecord, criteria.track_id)
        if track is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Career track '{criteria.track_id}' was not found.",
            )

    skill_tokens = _parse_skills_filter(criteria.skill)
    filters = []
    if criteria.track_id:
        filters.append(OpportunityRecord.track_id == criteria.track_id)
    if criteria.work_mode:
        filters.append(OpportunityDetailsRecord.work_mode == criteria.work_mode)
    if criteria.opportunity_type:
        filters.append(OpportunityDetailsRecord.opportunity_type == criteria.opportunity_type)
    if criteria.verification_status:
        filters.append(
            OpportunityDetailsRecord.verification_status == criteria.verification_status
        )
    if criteria.compensation_type == "paid":
        filters.append(OpportunityDetailsRecord.is_paid.is_(True))
    elif criteria.compensation_type == "unpaid":
        filters.append(OpportunityDetailsRecord.is_paid.is_(False))
    elif criteria.compensation_type == "undisclosed":
        filters.append(OpportunityDetailsRecord.is_paid.is_(None))
    if criteria.domain:
        filters.append(_contains_ci(OpportunityDetailsRecord.domain, criteria.domain))
    if criteria.location:
        filters.append(_contains_ci(OpportunityRecord.location, criteria.location))
    if criteria.duration:
        filters.append(_contains_ci(OpportunityDetailsRecord.duration, criteria.duration))
    if criteria.company:
        filters.append(_contains_ci(OpportunityRecord.organization, criteria.company))
    if criteria.role:
        filters.append(
            or_(
                _contains_ci(OpportunityRecord.role, criteria.role),
                _contains_ci(OpportunityDetailsRecord.summary, criteria.role),
            )
        )
    if skill_tokens:
        skills_text = cast(OpportunityDetailsRecord.required_skills, Text)
        filters.append(and_(*(_contains_ci(skills_text, token) for token in skill_tokens)))
    if criteria.q:
        skills_text = cast(OpportunityDetailsRecord.required_skills, Text)
        filters.append(
            or_(
                _contains_ci(OpportunityRecord.role, criteria.q),
                _contains_ci(OpportunityRecord.organization, criteria.q),
                _contains_ci(OpportunityRecord.location, criteria.q),
                _contains_ci(OpportunityDetailsRecord.domain, criteria.q),
                _contains_ci(OpportunityDetailsRecord.eligibility, criteria.q),
                _contains_ci(OpportunityDetailsRecord.summary, criteria.q),
                _contains_ci(OpportunityDetailsRecord.source_name, criteria.q),
                _contains_ci(skills_text, criteria.q),
            )
        )

    stmt = select(OpportunityRecord, OpportunityDetailsRecord).join(
        OpportunityDetailsRecord,
        OpportunityRecord.id == OpportunityDetailsRecord.opportunity_id,
    )
    if filters:
        stmt = stmt.where(*filters)

    is_desc = criteria.sort_order == "desc"
    if criteria.sort_by == "readinessFit":
        stmt = stmt.order_by(
            OpportunityRecord.readiness_fit.desc()
            if is_desc
            else OpportunityRecord.readiness_fit.asc(),
            OpportunityRecord.id.desc() if is_desc else OpportunityRecord.id.asc(),
        )
    elif criteria.sort_by == "recent":
        checked_null_rank = case(
            (OpportunityDetailsRecord.last_checked_at.is_(None), 1),
            else_=0,
        )
        stmt = stmt.order_by(
            checked_null_rank.asc(),
            OpportunityDetailsRecord.last_checked_at.desc()
            if is_desc
            else OpportunityDetailsRecord.last_checked_at.asc(),
            OpportunityRecord.id.desc() if is_desc else OpportunityRecord.id.asc(),
        )
    elif criteria.sort_by == "deadline":
        null_rank = case(
            (OpportunityDetailsRecord.application_deadline.is_(None), 1),
            else_=0,
        )
        stmt = stmt.order_by(
            null_rank.asc(),
            OpportunityDetailsRecord.application_deadline.desc()
            if is_desc
            else OpportunityDetailsRecord.application_deadline.asc(),
            OpportunityRecord.id.desc() if is_desc else OpportunityRecord.id.asc(),
        )
    else:
        stmt = stmt.order_by(OpportunityRecord.id.asc())

    filtered_rows = list(db.execute(stmt).tuples().all())
    # Re-verify JSON array elements cleanly after SQL pre-filtering, then deduplicate and sort.
    exact_rows = [
        pair
        for pair in filtered_rows
        if _matches_filters(pair[0], pair[1], criteria, skill_tokens)
    ]
    unique_rows = _deduplicate_rows(exact_rows)
    sorted_rows = _sort_rows(unique_rows, criteria, skill_tokens)

    total_items = len(sorted_rows)
    total_pages = max(1, math.ceil(total_items / criteria.page_size))
    offset = (criteria.page - 1) * criteria.page_size
    page_rows = sorted_rows[offset : offset + criteria.page_size]

    opportunities = [_to_detail_schema(opp, details) for opp, details in page_rows]

    has_live_rows = any(details.source_type != "sample" for _, details in unique_rows)
    if not has_live_rows and not unique_rows:
        has_live_rows = (
            db.scalar(
                select(OpportunityDetailsRecord.opportunity_id)
                .where(OpportunityDetailsRecord.source_type != "sample")
                .limit(1)
            )
            is not None
        )
    checked_dates = [
        details.last_checked_at
        for _, details in (page_rows or unique_rows)
        if details.last_checked_at is not None
    ]
    latest_checked_dt = max(checked_dates, default=datetime.now(timezone.utc))

    meta = DataSourceMetaSchema(
        source="api" if has_live_rows else "sample",
        label="FastAPI Opportunity Search" if has_live_rows else "Sample Opportunity Catalog",
        note=(
            "Serving database-backed opportunity listings."
            if has_live_rows
            else "Serving database-backed starter sample listings. Live external job feeds are not connected yet; listings remain Pending Verification until verified."
        ),
        last_updated=_format_utc_timestamp(latest_checked_dt)
        or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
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
