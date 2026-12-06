import type { BadgeTone } from '../ui/Badge';
import type {
  OpportunityVerificationStatus,
  OpportunityWorkMode,
} from '../../types/opportunity';

const VERIFICATION_TONE_MAP: Record<OpportunityVerificationStatus, BadgeTone> = {
  Verified: 'success',
  'Official Source': 'info',
  'Pending Verification': 'warning',
};

const WORK_MODE_TONE_MAP: Record<OpportunityWorkMode, BadgeTone> = {
  Remote: 'info',
  Hybrid: 'brand',
  'On-site': 'neutral',
};

export function getVerificationBadgeTone(
  status: OpportunityVerificationStatus,
): BadgeTone {
  return VERIFICATION_TONE_MAP[status];
}

export function getWorkModeBadgeTone(workMode: OpportunityWorkMode): BadgeTone {
  return WORK_MODE_TONE_MAP[workMode];
}
