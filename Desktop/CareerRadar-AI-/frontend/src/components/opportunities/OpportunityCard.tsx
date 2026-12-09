import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { isSafeApplicationUrl } from '../../services/opportunityService';
import type { OpportunityDetailItem } from '../../types/opportunity';
import { Badge } from '../ui/Badge';
import { Button, ButtonLink } from '../ui/Button';
import { Card, CardBody } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { getVerificationBadgeTone, getWorkModeBadgeTone } from './opportunityMeta';

interface OpportunityCardProps {
  opportunity: OpportunityDetailItem;
  trackLabel?: string;
  onViewDetails: (
    opportunity: OpportunityDetailItem,
    triggerElement: HTMLButtonElement | null,
  ) => void;
}

/**
 * Reusable SaaS opportunity card rendering role details, compensation/deadline
 * when present, verification metadata, and safe external Apply Now actions.
 */
export function OpportunityCard({
  opportunity,
  trackLabel,
  onViewDetails,
}: OpportunityCardProps) {
  const hasSafeUrl = isSafeApplicationUrl(opportunity.applicationUrl);

  return (
    <Card className="cr-opp-card">
      <CardBody className="cr-opp-card__body">
        <div className="cr-opp-card__top">
          <div className="cr-opp-card__heading">
            <div className="cr-opp-card__company">
              <Building2 size={15} aria-hidden="true" />
              <span>{opportunity.companyName}</span>
              {trackLabel ? (
                <span className="cr-opp-card__track">{trackLabel}</span>
              ) : null}
            </div>
            <h3 className="cr-opp-card__title">{opportunity.title}</h3>
          </div>

          <div className="cr-opp-card__badges">
            <Badge tone="brand">{opportunity.opportunityType}</Badge>
            <Badge tone={getWorkModeBadgeTone(opportunity.workMode)}>
              {opportunity.workMode}
            </Badge>
          </div>
        </div>

        <p className="cr-opp-card__summary">{opportunity.summary}</p>

        <dl className="cr-opp-meta-grid">
          <div className="cr-opp-meta-item">
            <dt>
              <MapPin size={14} aria-hidden="true" />
              <span>Location</span>
            </dt>
            <dd>{opportunity.location}</dd>
          </div>

          <div className="cr-opp-meta-item">
            <dt>
              <Clock size={14} aria-hidden="true" />
              <span>Duration</span>
            </dt>
            <dd>{opportunity.duration}</dd>
          </div>

          <div className="cr-opp-meta-item">
            <dt>
              <GraduationCap size={14} aria-hidden="true" />
              <span>Eligibility</span>
            </dt>
            <dd>{opportunity.eligibility}</dd>
          </div>

          {opportunity.compensation ? (
            <div className="cr-opp-meta-item">
              <dt>
                <Wallet size={14} aria-hidden="true" />
                <span>Compensation</span>
              </dt>
              <dd>{opportunity.compensation}</dd>
            </div>
          ) : null}

          {opportunity.applicationDeadline ? (
            <div className="cr-opp-meta-item">
              <dt>
                <Calendar size={14} aria-hidden="true" />
                <span>Deadline</span>
              </dt>
              <dd>{opportunity.applicationDeadline}</dd>
            </div>
          ) : null}

          <div className="cr-opp-meta-item">
            <dt>
              <Briefcase size={14} aria-hidden="true" />
              <span>Source</span>
            </dt>
            <dd>{opportunity.sourceName}</dd>
          </div>
        </dl>

        <div className="cr-opp-card__fit">
          <ProgressBar
            label="Track Readiness Fit"
            value={opportunity.readinessFit}
            tone={opportunity.readinessFit >= 80 ? 'success' : 'primary'}
          />
        </div>

        <div className="cr-opp-card__footer">
          <Badge tone={getVerificationBadgeTone(opportunity.verificationStatus)}>
            <ShieldCheck size={13} aria-hidden="true" />
            {opportunity.verificationStatus}
          </Badge>

          <div className="cr-opp-card__actions">
            <Button
              variant="secondary"
              size="sm"
              onClick={(event) => onViewDetails(opportunity, event.currentTarget)}
            >
              View Details
            </Button>

            {hasSafeUrl ? (
              <ButtonLink
                href={opportunity.applicationUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
              >
                Apply Now
                <ExternalLink size={14} aria-hidden="true" />
              </ButtonLink>
            ) : (
              <Button variant="secondary" size="sm" disabled>
                Apply URL Unavailable
              </Button>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
