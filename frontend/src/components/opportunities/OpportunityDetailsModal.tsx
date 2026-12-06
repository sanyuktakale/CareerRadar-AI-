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

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      getComputedStyle(element).display !== 'none' &&
      getComputedStyle(element).visibility !== 'hidden',
  );
}

/**
 * Accessible opportunity detail modal supporting keyboard focus trapping
 * (Tab / Shift+Tab), Escape dismissal, initial focus entry, and focus
 * restoration to the previously focused trigger element.
 */
export function OpportunityDetailsModal({
  opportunity,
  trackLabel,
  onClose,
  returnFocusTo,
}: OpportunityDetailsModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const returnFocusToRef = useRef<HTMLElement | null | undefined>(returnFocusTo);
  returnFocusToRef.current = returnFocusTo;

  const isOpen = opportunity !== null;

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      returnFocusToRef.current ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (closeButtonRef.current) {
      closeButtonRef.current.focus();
    } else if (dialogRef.current) {
      const focusable = getFocusableElements(dialogRef.current);
      (focusable[0] ?? dialogRef.current).focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return;
      }

      const focusable = getFocusableElements(dialogRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (!(activeElement instanceof Node) || !dialogRef.current.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && (activeElement === first || activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (event.target instanceof Node && !dialog.contains(event.target)) {
        const focusable = getFocusableElements(dialog);
        (closeButtonRef.current ?? focusable[0] ?? dialog).focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);

      const targetToRestore = returnFocusToRef.current ?? previouslyFocused;
      if (targetToRestore && document.contains(targetToRestore)) {
        targetToRestore.focus();
      }
    };
  }, [isOpen]);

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
          onCloseRef.current();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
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
            onClick={() => onCloseRef.current()}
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
          <Button variant="secondary" onClick={() => onCloseRef.current()}>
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
