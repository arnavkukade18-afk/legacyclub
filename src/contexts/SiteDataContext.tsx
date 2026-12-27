import * as React from 'react';
import { collection, doc, getDoc, getDocs, limit, query, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  BUILDER_HACKS,
  COMPETITION_TIERS,
  FAQS,
  GUIDE_MODULES,
  HACKATHONS,
  PLATFORM_SETTINGS,
  SHOWCASE_PROJECTS,
  SPONSOR_PACKAGES,
  SPONSORS,
} from '../data/platformData';
import type {
  BadgeDefinition,
  BuilderHack,
  CompetitionTier,
  FaqItem,
  GuideModule,
  HackathonRecord,
  PlatformSettingsRecord,
  ShowcaseProject,
  SponsorPackage,
  SponsorRecord,
  VideoTutorialRecord,
  WinnerRecord,
} from '../types/db';

export const DEFAULT_SETTINGS_RECORD: PlatformSettingsRecord = {
  ...PLATFORM_SETTINGS,
  heroDescription:
    'Join a community of builders. Turn ideas into real products. Compete, learn and build your legacy.',
  whatIsTitle: 'What is Legacy Club?',
  whatIsParagraph1:
    'Legacy Club is a structured hackathon platform and builder community built for students, self-taught developers, designers, and aspiring founders who want to ship real software instead of leaving projects half-finished on local folders.',
  whatIsParagraph2:
    'Every sprint pairs clear scope boundaries with mentorship, transparent judging rubrics, and public portfolio proof—so your very first static website can naturally progress toward full-stack applications and deployed SaaS products.',
  announcementEnabled: false,
  announcementText: '',
  termsText:
    'Legacy Club operates hackathons, educational guides, and an opt-in builder project showcase. Paid hackathon registrations generate a unique UPI payment reference and are verified manually before unlocking event access.',
  privacyText:
    'We collect only the information required to manage hackathons and verify registrations. We never collect UPI PINs or bank passwords. Project submissions appear publicly in the Builder Showcase only when the participant enables explicit showcase consent.',
  refundText:
    'Verified registration fees are generally non-refundable after registration closes. Duplicate transfers or cancelled events are eligible for reviewed refunds while preserving the original payment audit record. General donations on the Support page are separate from hackathon registrations.',
  heroVideoUrl: '',
  heroVideoTitle: '',
  heroVideoCaption: '',
};

export const DEFAULT_BADGES: BadgeDefinition[] = [
  { id: 'first-hackathon', name: 'First Hackathon', description: 'Completed your first hackathon submission.', criteria: 'Verified registration + submitted project' },
  { id: 'first-deployment', name: 'First Deployment', description: 'Shipped a live deployed project URL.', criteria: 'Submission with verified live URL' },
  { id: 'first-win', name: 'First Win', description: 'Placed in the top ranks of a Legacy Club event.', criteria: 'Published winner record' },
  { id: 'beginner-completed', name: 'Beginner Completed', description: 'Finished a Beginner tier hackathon.', criteria: 'Verified Beginner submission' },
  { id: 'medium-completed', name: 'Medium Completed', description: 'Finished a Medium tier hackathon.', criteria: 'Verified Medium submission' },
  { id: 'intermediate-completed', name: 'Intermediate Completed', description: 'Finished an Intermediate tier hackathon.', criteria: 'Verified Intermediate submission' },
];

export const DEFAULT_HACKATHON_RECORDS: HackathonRecord[] = HACKATHONS.map((h) => ({
  ...h,
  published: true,
  certificateTemplate: 'Legacy Obsidian Classic',
}));

interface SiteDataContextValue {
  settings: PlatformSettingsRecord;
  tiers: CompetitionTier[];
  hackathons: HackathonRecord[];
  guideModules: GuideModule[];
  builderHacks: BuilderHack[];
  faqs: FaqItem[];
  sponsors: SponsorRecord[];
  sponsorPackages: SponsorPackage[];
  showcase: ShowcaseProject[];
  winners: WinnerRecord[];
  badges: BadgeDefinition[];
  videos: VideoTutorialRecord[];
  loading: boolean;
  isUsingSeedFallback: boolean;
  refreshSiteData: () => Promise<void>;
  seedInitialCmsToFirestore: () => Promise<void>;
}

const SiteDataContext = React.createContext<SiteDataContextValue | null>(null);

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<PlatformSettingsRecord>(DEFAULT_SETTINGS_RECORD);
  const [tiers, setTiers] = React.useState<CompetitionTier[]>(COMPETITION_TIERS);
  const [hackathons, setHackathons] = React.useState<HackathonRecord[]>(DEFAULT_HACKATHON_RECORDS);
  const [guideModules, setGuideModules] = React.useState<GuideModule[]>(GUIDE_MODULES);
  const [builderHacks, setBuilderHacks] = React.useState<BuilderHack[]>(BUILDER_HACKS);
  const [faqs, setFaqs] = React.useState<FaqItem[]>(FAQS);
  const [sponsors, setSponsors] = React.useState<SponsorRecord[]>(SPONSORS);
  const [sponsorPackages, setSponsorPackages] = React.useState<SponsorPackage[]>(SPONSOR_PACKAGES);
  const [showcase, setShowcase] = React.useState<ShowcaseProject[]>(SHOWCASE_PROJECTS);
  const [winners, setWinners] = React.useState<WinnerRecord[]>([]);
  const [badges, setBadges] = React.useState<BadgeDefinition[]>(DEFAULT_BADGES);
  const [videos, setVideos] = React.useState<VideoTutorialRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isUsingSeedFallback, setIsUsingSeedFallback] = React.useState(true);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const [
        settingsSnap,
        tiersSnap,
        hkSnap,
        guideSnap,
        hacksSnap,
        faqSnap,
        sponsorSnap,
        pkgSnap,
        showcaseSnap,
        winnerSnap,
        badgeSnap,
        videoSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'settings', 'platform')).catch(() => null),
        getDocs(query(collection(db, 'tiers'), limit(20))).catch(() => null),
        getDocs(query(collection(db, 'hackathons'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'guide_modules'), limit(30))).catch(() => null),
        getDocs(query(collection(db, 'builder_hacks'), limit(30))).catch(() => null),
        getDocs(query(collection(db, 'faqs'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'sponsors'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'sponsor_packages'), limit(20))).catch(() => null),
        getDocs(query(collection(db, 'showcase'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'winners'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'badges'), limit(30))).catch(() => null),
        getDocs(query(collection(db, 'video_tutorials'), limit(50))).catch(() => null),
      ]);

      let hasLiveSettings = false;
      if (settingsSnap && settingsSnap.exists()) {
        hasLiveSettings = true;
        setSettings({
          ...DEFAULT_SETTINGS_RECORD,
          ...(settingsSnap.data() as Partial<PlatformSettingsRecord>),
        });
      }
      if (tiersSnap && !tiersSnap.empty) {
        const list = tiersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as CompetitionTier & { order?: number }));
        list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setTiers(list);
      }
      if (hkSnap && !hkSnap.empty) {
        setHackathons(hkSnap.docs.map((d) => ({ id: d.id, ...d.data() } as HackathonRecord)));
      }
      if (guideSnap && !guideSnap.empty) {
        const list = guideSnap.docs.map((d) => ({ id: d.id, ...d.data() } as GuideModule));
        list.sort((a, b) => a.number.localeCompare(b.number));
        setGuideModules(list);
      }
      if (hacksSnap && !hacksSnap.empty) {
        const list = hacksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as BuilderHack));
        list.sort((a, b) => a.number.localeCompare(b.number));
        setBuilderHacks(list);
      }
      if (faqSnap && !faqSnap.empty) {
        setFaqs(faqSnap.docs.map((d) => ({ id: d.id, ...d.data() } as FaqItem)));
      }
      if (sponsorSnap && !sponsorSnap.empty) {
        setSponsors(sponsorSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SponsorRecord)));
      }
      if (pkgSnap && !pkgSnap.empty) {
        setSponsorPackages(pkgSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SponsorPackage)));
      }
      if (showcaseSnap && !showcaseSnap.empty) {
        setShowcase(showcaseSnap.docs.map((d) => ({ id: d.id, ...d.data() } as ShowcaseProject)));
      }
      if (winnerSnap && !winnerSnap.empty) {
        setWinners(winnerSnap.docs.map((d) => ({ id: d.id, ...d.data() } as WinnerRecord)));
      }
      if (badgeSnap && !badgeSnap.empty) {
        setBadges(badgeSnap.docs.map((d) => ({ id: d.id, ...d.data() } as BadgeDefinition)));
      }
      if (videoSnap) {
        const list = videoSnap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as VideoTutorialRecord)
        );
        list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setVideos(list);
      }
      setIsUsingSeedFallback(!hasLiveSettings);
    } catch (error) {
      console.error('Error loading live CMS data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Explicit admin-triggered seed only (never called automatically on mount).
  const seedInitialCmsToFirestore = React.useCallback(async () => {
    const now = new Date().toISOString();
    await setDoc(doc(db, 'settings', 'platform'), {
      ...DEFAULT_SETTINGS_RECORD,
      updatedAt: now,
    });

    await Promise.all([
      ...COMPETITION_TIERS.map((tier, idx) =>
        setDoc(doc(db, 'tiers', tier.id), { ...tier, order: idx + 1, updatedAt: now })
      ),
      ...DEFAULT_HACKATHON_RECORDS.map((hk) =>
        setDoc(doc(db, 'hackathons', hk.id), { ...hk, updatedAt: now })
      ),
      ...GUIDE_MODULES.map((gm) =>
        setDoc(doc(db, 'guide_modules', gm.id), { ...gm, updatedAt: now })
      ),
      ...BUILDER_HACKS.map((bh) =>
        setDoc(doc(db, 'builder_hacks', bh.id), { ...bh, updatedAt: now })
      ),
      ...FAQS.map((faq) =>
        setDoc(doc(db, 'faqs', faq.id), { ...faq, updatedAt: now })
      ),
      ...SPONSORS.map((sp) =>
        setDoc(doc(db, 'sponsors', sp.id), { ...sp, updatedAt: now })
      ),
      ...SPONSOR_PACKAGES.map((pkg) =>
        setDoc(doc(db, 'sponsor_packages', pkg.id), { ...pkg, updatedAt: now })
      ),
      ...SHOWCASE_PROJECTS.map((proj) =>
        setDoc(doc(db, 'showcase', proj.id), { ...proj, updatedAt: now })
      ),
      ...DEFAULT_BADGES.map((badge) =>
        setDoc(doc(db, 'badges', badge.id), { ...badge, updatedAt: now })
      ),
    ]);

    await loadAll();
  }, [loadAll]);

  return (
    <SiteDataContext.Provider
      value={{
        settings,
        tiers,
        hackathons,
        guideModules,
        builderHacks,
        faqs,
        sponsors,
        sponsorPackages,
        showcase,
        winners,
        badges,
        videos,
        loading,
        isUsingSeedFallback,
        refreshSiteData: loadAll,
        seedInitialCmsToFirestore,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = React.useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}
