import { useEffect, useId, useRef } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { isSafeApplicationUrl } from '../../services/opportunityService';
import type { OpportunityDetailItem } from '../../types/opportunity';
import { Badge } from '../ui/Badge';
import { Button, ButtonLink } from '../ui/Button';
import { ProgressBar } from '../ui/ProgressBar';
import { getVerificationBadgeTone, getWorkModeBadgeTone } from './opportunityMeta';

interface OpportunityDetailsModalProps {
  opportunity: OpportunityDetailItem | null;
  trackLabel?: string;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
}

/**
 * Accessible opportunity detail modal supporting Escape key dismissal,
 * initial close-button focus, and focus restoration to the triggering control.
 */
export function OpportunityDetailsModal({
  opportunity,
  trackLabel,
  onClose,
  returnFocusTo,
}: OpportunityDetailsModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!opportunity) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (returnFocusTo && document.contains(returnFocusTo)) {
        returnFocusTo.focus();
      }
    };
  }, [opportunity, onClose, returnFocusTo]);

  if (!opportunity) {
    return null;
  }

  const hasSafeUrl = isSafeApplicationUrl(opportunity.applicationUrl);

  return (
    <div
      className="cr-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="cr-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <div className="cr-modal-header">
          <div>
            <div className="cr-opp-card__company">
              <Building2 size={15} aria-hidden="true" />
              <span>{opportunity.companyName}</span>
              {trackLabel ? (
                <span className="cr-opp-card__track">{trackLabel}</span>
              ) : null}
            </div>
            <h2 id={titleId} className="cr-modal-title">
              {opportunity.title}
            </h2>
            <div className="cr-opp-card__badges" style={{ marginTop: 10 }}>
              <Badge tone="brand">{opportunity.opportunityType}</Badge>
              <Badge tone={getWorkModeBadgeTone(opportunity.workMode)}>
                {opportunity.workMode}
              </Badge>
              <Badge tone={getVerificationBadgeTone(opportunity.verificationStatus)}>
                <ShieldCheck size={13} aria-hidden="true" />
                {opportunity.verificationStatus}
              </Badge>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className="cr-modal-close"
            onClick={onClose}
            aria-label="Close opportunity details"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="cr-modal-body">
          <p id={descriptionId} className="cr-modal-summary">
            {opportunity.summary}
          </p>

          <dl className="cr-opp-meta-grid cr-opp-meta-grid--modal">
            <div className="cr-opp-meta-item">
              <dt>
                <MapPin size={14} aria-hidden="true" />
                <span>Location & Mode</span>
              </dt>
              <dd>
                {opportunity.location} ({opportunity.workMode})
              </dd>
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

            <div className="cr-opp-meta-item">
              <dt>
                <Wallet size={14} aria-hidden="true" />
                <span>Stipend / Salary</span>
              </dt>
              <dd>{opportunity.compensation ?? 'Not disclosed by employer'}</dd>
            </div>

            <div className="cr-opp-meta-item">
              <dt>
                <Calendar size={14} aria-hidden="true" />
                <span>Application Deadline</span>
              </dt>
              <dd>{opportunity.applicationDeadline ?? 'Rolling until filled'}</dd>
            </div>

            <div className="cr-opp-meta-item">
              <dt>
                <Briefcase size={14} aria-hidden="true" />
                <span>Listing Source</span>
              </dt>
              <dd>{opportunity.sourceName}</dd>
            </div>
          </dl>

          <div className="cr-modal-section">
            <ProgressBar
              label="Track Readiness Fit"
              value={opportunity.readinessFit}
              tone={opportunity.readinessFit >= 80 ? 'success' : 'primary'}
            />
          </div>

          <div className="cr-modal-section">
            <h3 className="cr-modal-section-title">Key Responsibilities</h3>
            <ul className="cr-modal-list">
              {opportunity.responsibilities.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="cr-modal-section">
            <h3 className="cr-modal-section-title">Required Skills & Stack</h3>
            <div className="cr-modal-skills">
              {opportunity.requiredSkills.map((skill) => (
                <Badge key={skill} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="cr-modal-footer">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {hasSafeUrl ? (
            <ButtonLink
              href={opportunity.applicationUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply Now
              <ExternalLink size={15} aria-hidden="true" />
            </ButtonLink>
          ) : (
            <Button disabled>Application URL Unavailable</Button>
          )}
        </div>
      </div>
    </div>
  );
}
