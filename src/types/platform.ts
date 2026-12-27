export type HackathonTier = 'Beginner' | 'Medium' | 'Intermediate';
export type HackathonType = 'Live' | 'Passive';
export type HackathonStatus =
  | 'Upcoming'
  | 'Registration Open'
  | 'Ongoing'
  | 'Submission Open'
  | 'Completed'
  | 'Archived';

export interface PlatformSettings {
  brandName: string;
  positioning: string;
  tagline: string;
  contactEmail: string;
  legalAddress: string;
  payeeName: string;
  payeeUpiId: string;
  currency: 'INR';
  socialLinks: {
    github: string;
    x: string;
    linkedin: string;
  };
}

export interface CompetitionTier {
  id: string;
  slug: HackathonTier;
  name: string;
  entryDisplay: string;
  defaultMinFee: number;
  defaultMaxFee: number;
  summary: string;
  audience: string;
  focus: string;
  benefits: string[];
  deliverables: string[];
  image: string;
}

export interface JudgingCriterion {
  id: string;
  name: string;
  weightPercent: number;
  description: string;
}

export interface HackathonPrize {
  place: string;
  reward: string;
  details: string;
}

export interface Hackathon {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  tier: HackathonTier;
  type: HackathonType;
  status: HackathonStatus;
  entryFee: number;
  prizePool: number;
  maxParticipants: number;
  registeredCount: number;
  teamSizeLabel: string;
  registrationOpensAt: string;
  registrationDeadline: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  bannerImage: string;
  isDemo: boolean;
  highlights: string[];
  eligibility: string[];
  requiredSubmissionFields: string[];
  prizes: HackathonPrize[];
  judgingCriteria: JudgingCriterion[];
  schedule: { label: string; time: string }[];
}

export interface GuideCheckpoint {
  id: string;
  text: string;
}

export interface GuideModule {
  id: string;
  number: string;
  slug: string;
  title: string;
  durationMinutes: number;
  intro: string;
  steps: string[];
  practicalExample: {
    title: string;
    body: string;
  };
  checkpoints: GuideCheckpoint[];
  doneWhen: string;
  videoUrl?: string;
  videoTitle?: string;
}

export interface BuilderHack {
  id: string;
  number: string;
  title: string;
  tierFocus: 'Medium' | 'Intermediate' | 'Medium & Intermediate';
  principle: string;
  whyItMatters: string;
  exampleTitle: string;
  exampleBody: string;
}

export interface ShowcaseProject {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  builderName: string;
  builderRole: string;
  city: string;
  hackathonSlug: string;
  hackathonTitle: string;
  tier: HackathonTier;
  image: string;
  liveUrl: string;
  githubUrl: string;
  demoVideoUrl: string;
  achievements: string[];
  badges: string[];
  publicShowcaseConsent: boolean;
  isDemo: boolean;
}

export interface SponsorPackage {
  id: string;
  name: string;
  tierLabel: string;
  suggestedRange: string;
  summary: string;
  deliverables: string[];
}

export interface SponsorRecord {
  id: string;
  name: string;
  packageName: string;
  description: string;
  websiteUrl: string;
  status: 'Confirmed' | 'Paid';
  isDemo: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
