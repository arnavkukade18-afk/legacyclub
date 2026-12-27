import type {
  BuilderHack,
  CompetitionTier,
  FaqItem,
  GuideModule,
  Hackathon,
  HackathonStatus,
  HackathonTier,
  HackathonType,
  PlatformSettings,
  ShowcaseProject,
  SponsorPackage,
  SponsorRecord,
} from './platform';

export interface PlatformSettingsRecord extends PlatformSettings {
  heroDescription: string;
  whatIsTitle: string;
  whatIsParagraph1: string;
  whatIsParagraph2: string;
  announcementEnabled: boolean;
  announcementText: string;
  termsText: string;
  privacyText: string;
  refundText: string;
  heroVideoUrl?: string;
  heroVideoTitle?: string;
  heroVideoCaption?: string;
  updatedAt?: string;
}

export interface VideoTutorialRecord {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  placement: 'tutorial' | 'homepage' | 'both';
  durationLabel?: string;
  category?: string;
  order: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HackathonRecord extends Hackathon {
  published: boolean;
  certificateTemplate?: string;
  updatedAt?: string;
}

export interface HackathonPrivateRecord {
  hackathonId: string;
  meetingLink: string;
  meetingNotes: string;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  dob: string;
  collegeOrCompany: string;
  city: string;
  country: string;
  isUnder18: boolean;
  guardianName: string;
  guardianConsent: boolean;
  publicShowcaseConsent: boolean;
  designation: string;
  avatarUrl: string;
  role: 'participant' | 'admin';
  profileComplete: boolean;
  tokenBalance?: number;
  lastTokenTxId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  designation: string;
  addedBy: string;
  createdAt: string;
}

export type PaymentStatus = 'pending' | 'verified' | 'rejected' | 'refunded';
export type RegistrationPaymentStatus =
  | 'not_required'
  | 'pending'
  | 'submitted'
  | 'verified'
  | 'rejected'
  | 'refunded';

export interface RegistrationRecord {
  id: string;
  userId: string;
  participantName: string;
  participantEmail: string;
  hackathonId: string;
  hackathonSlug: string;
  hackathonTitle: string;
  tier: HackathonTier;
  type: HackathonType;
  expectedFee: number;
  paymentRef: string;
  paymentStatus: RegistrationPaymentStatus;
  paymentMethod?: 'free' | 'upi' | 'tokens';
  tokensSpent?: number;
  registrationStatus: 'pending_payment' | 'confirmed' | 'cancelled';
  teamId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TokenTransactionRecord {
  id: string;
  userId: string;
  participantName?: string;
  participantEmail?: string;
  type: 'grant' | 'deduct' | 'spend';
  amount: number;
  balanceAfter: number;
  registrationId?: string;
  hackathonId?: string;
  hackathonTitle?: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  registrationId: string;
  userId: string;
  hackathonId: string;
  hackathonTitle: string;
  participantName: string;
  participantEmail: string;
  tier: HackathonTier;
  expectedAmount: number;
  utr: string;
  paymentRef: string;
  payeeUpiId: string;
  screenshotUrl: string;
  status: PaymentStatus;
  adminNote: string;
  refundAmount?: number;
  refundReason?: string;
  refundedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface SubmissionRecord {
  id: string;
  registrationId: string;
  userId: string;
  hackathonId: string;
  hackathonTitle: string;
  tier: HackathonTier;
  builderName: string;
  projectTitle: string;
  tagline: string;
  description: string;
  githubUrl: string;
  liveUrl: string;
  demoVideoUrl: string;
  imageUrl: string;
  publicShowcaseConsent: boolean;
  status: 'draft' | 'submitted' | 'evaluated';
  criteriaScores?: Record<string, number>;
  weightedScore?: number;
  judgeFeedback?: string;
  rankLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateRecord {
  verificationId: string;
  userId: string;
  participantName: string;
  hackathonId: string;
  hackathonTitle: string;
  tier: string;
  projectTitle: string;
  certificateType: 'Participation' | 'Winner' | 'Merit';
  rankLabel: string;
  issueDate: string;
  revoked: boolean;
  issuedBy: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  criteria: string;
}

export interface ParticipantBadgeRecord {
  id: string;
  userId: string;
  badgeId: string;
  badgeName: string;
  reason: string;
  awardedAt: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  hackathonId: string;
  hackathonTitle: string;
  leaderUid: string;
  leaderName: string;
  memberEmails: string[];
  updatedAt: string;
}

export interface WinnerRecord {
  id: string;
  hackathonId: string;
  hackathonTitle: string;
  submissionId: string;
  userId: string;
  participantName: string;
  projectTitle: string;
  rankLabel: string;
  prizeReward: string;
  publishedAt: string;
}

export interface InquiryRecord {
  id: string;
  name?: string;
  organization?: string;
  email: string;
  subject?: string;
  packageName?: string;
  message: string;
  status: 'New' | 'Contacted' | 'In Progress' | 'Closed';
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  emailDeliveryStatus: 'not_configured' | 'queued';
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export type {
  BuilderHack,
  CompetitionTier,
  FaqItem,
  GuideModule,
  HackathonStatus,
  HackathonTier,
  HackathonType,
  ShowcaseProject,
  SponsorPackage,
  SponsorRecord,
};
