import * as React from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import {
  Award,
  Bell,
  Bookmark,
  Check,
  Coins,
  Copy,
  Download,
  ExternalLink,
  LogOut,
  Video,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn, formatDate, formatINR, isSafeHttpUrl } from '../lib/utils';
import { downloadCertificatePdf } from '../lib/pdfGenerator';
import { getSavedHackathons, toggleSavedHackathon } from '../lib/localPrefs';
import type {
  CertificateRecord,
  NotificationRecord,
  ParticipantBadgeRecord,
  RegistrationRecord,
  SubmissionRecord,
  TokenTransactionRecord,
} from '../types/db';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Input, Label, Textarea } from '../components/ui/input';

type DashTab = 'overview' | 'hackathons' | 'projects' | 'certificates' | 'notifications' | 'profile';

export function DashboardPage() {
  const { user, profile, authReady, isAdmin, logout, saveProfile } = useAuth();
  const { settings, hackathons } = useSiteData();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [joinBanner, setJoinBanner] = React.useState<string>(() => {
    const st = (location.state as { tokenJoinMessage?: string } | null);
    return st?.tokenJoinMessage || '';
  });

  const initialTab = (searchParams.get('tab') as DashTab) || 'overview';
  const [tab, setTab] = React.useState<DashTab>(initialTab);

  const [registrations, setRegistrations] = React.useState<RegistrationRecord[]>([]);
  const [submissions, setSubmissions] = React.useState<SubmissionRecord[]>([]);
  const [certificates, setCertificates] = React.useState<CertificateRecord[]>([]);
  const [badges, setBadges] = React.useState<ParticipantBadgeRecord[]>([]);
  const [notifications, setNotifications] = React.useState<NotificationRecord[]>([]);
  const [tokenTxs, setTokenTxs] = React.useState<TokenTransactionRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Live session modal
  const [meetingInfo, setMeetingInfo] = React.useState<{ title: string; link: string; notes: string } | null>(null);

  // Submission Modal
  const [editingReg, setEditingReg] = React.useState<RegistrationRecord | null>(null);
  const [subForm, setSubForm] = React.useState({
    projectTitle: '',
    tagline: '',
    description: '',
    githubUrl: '',
    liveUrl: '',
    demoVideoUrl: '',
    publicShowcaseConsent: false,
  });
  const [subSaving, setSubSaving] = React.useState(false);
  const [subFeedback, setSubFeedback] = React.useState('');
  const [savedHackathonIds, setSavedHackathonIds] = React.useState<string[]>(() => getSavedHackathons());
  const [copiedCertId, setCopiedCertId] = React.useState<string | null>(null);
  const [checklist, setChecklist] = React.useState({
    sourceLink: false,
    liveTested: false,
    demoReady: false,
    showcaseReviewed: false,
  });

  // Profile form state
  const [profForm, setProfForm] = React.useState({
    fullName: '',
    phone: '',
    dob: '',
    collegeOrCompany: '',
    city: '',
    country: 'India',
    publicShowcaseConsent: false,
  });
  const [profSaving, setProfSaving] = React.useState(false);
  const [profMessage, setProfMessage] = React.useState('');

  React.useEffect(() => {
    if (profile) {
      setProfForm({
        fullName: profile.fullName || '',
        phone: profile.phone || '',
        dob: profile.dob || '',
        collegeOrCompany: profile.collegeOrCompany || '',
        city: profile.city || '',
        country: profile.country || 'India',
        publicShowcaseConsent: Boolean(profile.publicShowcaseConsent),
      });
    }
  }, [profile]);

  const loadDashboard = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [regSnap, subSnap, certSnap, badgeSnap, notifSnap, txSnap] = await Promise.all([
        getDocs(query(collection(db, 'registrations'), where('userId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'submissions'), where('userId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'certificates'), where('userId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'participant_badges'), where('userId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'notifications'), where('userId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'token_transactions'), where('userId', '==', user.uid), limit(50))).catch(() => null),
      ]);

      setRegistrations(
        regSnap.docs.map((d) => ({ id: d.id, ...d.data() } as RegistrationRecord))
      );
      setSubmissions(
        subSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SubmissionRecord))
      );
      setCertificates(
        certSnap.docs.map((d) => d.data() as CertificateRecord)
      );
      setBadges(
        badgeSnap.docs.map((d) => ({ id: d.id, ...d.data() } as ParticipantBadgeRecord))
      );
      setNotifications(
        notifSnap.docs
          .map((d) => ({ id: d.id, ...d.data() } as NotificationRecord))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
      if (txSnap) {
        setTokenTxs(
          txSnap.docs
            .map((d) => ({ id: d.id, ...d.data() } as TokenTransactionRecord))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    if (authReady && user) {
      void loadDashboard();
    } else if (authReady && !user) {
      navigate('/auth?next=/dashboard', { replace: true });
    }
  }, [authReady, user, loadDashboard, navigate]);

  const openSubmissionModal = (reg: RegistrationRecord) => {
    const existing = submissions.find((s) => s.registrationId === reg.id);
    setEditingReg(reg);
    setSubFeedback('');
    setSubForm({
      projectTitle: existing?.projectTitle || '',
      tagline: existing?.tagline || '',
      description: existing?.description || '',
      githubUrl: existing?.githubUrl || '',
      liveUrl: existing?.liveUrl || '',
      demoVideoUrl: existing?.demoVideoUrl || '',
      publicShowcaseConsent: existing?.publicShowcaseConsent || false,
    });
    setChecklist({
      sourceLink: Boolean(existing?.githubUrl),
      liveTested: Boolean(existing?.liveUrl),
      demoReady: Boolean(existing?.demoVideoUrl),
      showcaseReviewed: Boolean(existing?.publicShowcaseConsent),
    });
  };

  const handleSaveSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg || !user) return;
    if (!subForm.projectTitle.trim()) {
      setSubFeedback('Project title is required.');
      return;
    }
    const trimmedSource = subForm.githubUrl.trim();
    if (!trimmedSource || !isSafeHttpUrl(trimmedSource)) {
      setSubFeedback('Please provide a valid source code link (starting with https://, e.g. GitHub or GitLab repository).');
      return;
    }
    setSubSaving(true);
    setSubFeedback('');
    try {
      const subId = `sub_${editingReg.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const now = new Date().toISOString();
      const existing = submissions.find((s) => s.id === subId);

      const payload: Omit<SubmissionRecord, 'id'> = {
        registrationId: editingReg.id,
        userId: user.uid,
        hackathonId: editingReg.hackathonId,
        hackathonTitle: editingReg.hackathonTitle,
        tier: editingReg.tier,
        builderName: profile?.fullName || user.displayName || 'Builder',
        projectTitle: subForm.projectTitle.trim(),
        tagline: subForm.tagline.trim(),
        description: subForm.description.trim(),
        githubUrl: subForm.githubUrl.trim(),
        liveUrl: subForm.liveUrl.trim(),
        demoVideoUrl: subForm.demoVideoUrl.trim(),
        imageUrl: existing?.imageUrl || '',
        publicShowcaseConsent: subForm.publicShowcaseConsent,
        status: 'submitted',
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'submissions', subId), payload);
      await loadDashboard();
      setEditingReg(null);
    } catch (err) {
      console.error('Submission error:', err);
      setSubFeedback('Could not save submission. Ensure your registration is confirmed and payment verified.');
    } finally {
      setSubSaving(false);
    }
  };

  const handleJoinLiveSession = async (reg: RegistrationRecord) => {
    try {
      const snap = await getDoc(doc(db, 'hackathon_private', reg.hackathonId));
      if (!snap.exists() || !snap.data().meetingLink) {
        setMeetingInfo({
          title: reg.hackathonTitle,
          link: '',
          notes: 'The organizer has not published the meeting link yet. Check back closer to the kickoff window.',
        });
        return;
      }
      setMeetingInfo({
        title: reg.hackathonTitle,
        link: String(snap.data().meetingLink || ''),
        notes: String(snap.data().meetingNotes || ''),
      });
    } catch {
      setMeetingInfo({
        title: reg.hackathonTitle,
        link: '',
        notes: 'Unable to fetch the live meeting link right now.',
      });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfMessage('');
    setProfSaving(true);
    try {
      await saveProfile({
        fullName: profForm.fullName.trim(),
        phone: profForm.phone.trim(),
        dob: profForm.dob,
        collegeOrCompany: profForm.collegeOrCompany.trim(),
        city: profForm.city.trim(),
        country: profForm.country.trim(),
        isUnder18: false,
        guardianName: '',
        guardianConsent: false,
        publicShowcaseConsent: profForm.publicShowcaseConsent,
        profileComplete: Boolean(
          profForm.fullName.trim() && profForm.phone.trim() && profForm.city.trim()
        ),
      });
      setProfMessage('Profile saved successfully.');
      const next = searchParams.get('next');
      if (next && next.startsWith('/')) {
        navigate(next);
      }
    } catch {
      setProfMessage('Failed to save profile.');
    } finally {
      setProfSaving(false);
    }
  };

  const markNotificationRead = async (n: NotificationRecord) => {
    if (n.read) return;
    try {
      await updateDoc(doc(db, 'notifications', n.id), { read: true });
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    } catch {
      // Ignore
    }
  };

  if (!authReady || loading || !user) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 py-24 text-center text-[#94A0B4]">
        Loading Participant Dashboard...
      </div>
    );
  }

  const pendingPayments = registrations.filter(
    (r) => r.expectedFee > 0 && (r.paymentStatus === 'pending' || r.paymentStatus === 'submitted' || r.paymentStatus === 'rejected')
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <section className="bg-check-grid border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 lg:py-16 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#A3E635] mb-3">
              Dashboard
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Hi, {profile?.fullName || user.displayName || 'Builder'}
            </h1>
            <p className="mt-2 text-sm text-[#94A0B4]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link to="/admin">
                <Button variant="secondary" size="sm">Open Admin Panel</Button>
              </Link>
            )}
            <Button variant="outline" size="sm" onClick={() => void logout().then(() => navigate('/'))}>
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 lg:py-12">

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1218] rounded-lg border border-white/10 w-fit mb-10">
        {(
          [
            ['overview', 'Overview'],
            ['hackathons', `My Hackathons (${registrations.length})`],
            ['projects', `My Projects (${submissions.length})`],
            ['certificates', `Certificates (${certificates.length})`],
            ['notifications', `Notifications${unreadNotifs ? ` (${unreadNotifs})` : ''}`],
            ['profile', 'My Profile'],
          ] as [DashTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer',
              tab === id ? 'bg-[#A3E635] text-[#090C10] font-semibold' : 'text-[#94A0B4] hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {joinBanner && (
        <div className="mb-6 rounded-xl bg-[#A3E635]/10 border border-[#A3E635]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#ECFCCB]">
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-[#A3E635] shrink-0" aria-hidden="true" />
            {joinBanner}
          </span>
          <button
            type="button"
            onClick={() => setJoinBanner('')}
            className="text-xs text-[#A3E635] hover:text-white underline underline-offset-4 self-start sm:self-auto cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {!profile?.profileComplete && tab !== 'profile' && (
        <div className="mb-8 rounded-xl bg-amber-500/10 border border-amber-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-100">
          <span>Complete your builder profile (phone, city) for certificates and UPI registrations.</span>
          <Button size="sm" variant="secondary" onClick={() => setTab('profile')}>
            Complete Profile
          </Button>
        </div>
      )}

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <Card className="p-5 border-[#A3E635]/30">
              <div className="text-xs text-[#A3E635] inline-flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                Token Balance
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {Number(profile?.tokenBalance || 0)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6B7689]">1 Token = ₹1</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-[#6B7689]">Hackathons Joined</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {registrations.length}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-[#6B7689]">Pending Payments</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {pendingPayments}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-[#6B7689]">Projects Submitted</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {submissions.length}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-[#6B7689]">Certificates Earned</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {certificates.length}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-[#6B7689]">Badges Earned</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                {badges.length}
              </div>
            </Card>
          </div>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Token History</h2>
            {tokenTxs.length === 0 ? (
              <Card className="p-6 text-sm text-[#94A0B4]">
                No token transactions yet. When an admin grants you tokens (1 ₹ = 1 Token) or you spend tokens to join a hackathon, it appears here.
              </Card>
            ) : (
              <Card className="divide-y divide-white/[0.08] overflow-hidden">
                {tokenTxs.slice(0, 10).map((tx) => (
                  <div key={tx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="text-white font-medium capitalize">
                        {tx.type === 'grant' ? 'Tokens Granted' : tx.type === 'spend' ? 'Hackathon Registration' : 'Token Adjustment'}
                      </div>
                      <div className="text-xs text-[#94A0B4]">{tx.note}</div>
                    </div>
                    <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                      <div className={cn('font-semibold', tx.type === 'grant' ? 'text-[#A3E635]' : 'text-amber-300')}>
                        {tx.type === 'grant' ? `+${tx.amount}` : `-${tx.amount}`} tokens
                      </div>
                      <div className="text-[11px] text-[#6B7689]">Balance: {tx.balanceAfter}</div>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </section>

          {/* What Your Tokens Unlock */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold text-white">What Your Tokens Unlock</h2>
              <span className="text-xs font-mono tabular-nums text-[#A3E635]">
                Balance: {Number(profile?.tokenBalance || 0)} tokens (₹{Number(profile?.tokenBalance || 0)} value)
              </span>
            </div>
            {hackathons.filter((h) => h.entryFee > 0).length === 0 ? (
              <Card className="p-6 text-sm text-[#94A0B4]">
                No paid hackathons are currently listed.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {hackathons
                  .filter((h) => h.entryFee > 0)
                  .slice(0, 6)
                  .map((h) => {
                    const bal = Number(profile?.tokenBalance || 0);
                    const canJoin = bal >= h.entryFee;
                    const needed = Math.max(0, h.entryFee - bal);
                    const alreadyJoined = registrations.some((r) => r.hackathonId === h.id);
                    return (
                      <Card
                        key={h.id}
                        className={cn(
                          'p-5 flex flex-col justify-between gap-4',
                          canJoin && !alreadyJoined && 'border-[#A3E635]/35'
                        )}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#6B7689]">
                            <span>{h.tier}</span>
                            <span className="font-mono tabular-nums text-white">{h.entryFee} Tokens</span>
                          </div>
                          <h3 className="mt-1.5 text-base font-semibold text-white">{h.title}</h3>
                          <p className="mt-1 text-xs">
                            {alreadyJoined ? (
                              <span className="text-[#A3E635]">Already registered</span>
                            ) : canJoin ? (
                              <span className="text-[#A3E635]">
                                Ready to join · {bal - h.entryFee} {bal - h.entryFee === 1 ? 'token' : 'tokens'} left after joining
                              </span>
                            ) : (
                              <span className="text-[#94A0B4]">Need {needed} more tokens</span>
                            )}
                          </p>
                        </div>
                        <Link to={`/hackathons/${h.slug}`}>
                          <Button size="sm" variant={canJoin && !alreadyJoined ? 'primary' : 'outline'} className="w-full">
                            {alreadyJoined ? 'View Event' : canJoin ? 'Join Now' : 'View Details'}
                          </Button>
                        </Link>
                      </Card>
                    );
                  })}
              </div>
            )}
          </section>

          {/* Saved Hackathons */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-white inline-flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                Saved Hackathons ({savedHackathonIds.length})
              </h2>
              <Link to="/hackathons" className="text-xs text-[#A3E635] hover:text-white transition-colors">
                Browse all
              </Link>
            </div>
            {(() => {
              const savedEvents = hackathons.filter((h) => savedHackathonIds.includes(h.id));
              if (savedEvents.length === 0) {
                return (
                  <Card className="p-6 text-sm text-[#94A0B4]">
                    Bookmark hackathons in the directory to keep track of them here.
                  </Card>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedEvents.map((h) => (
                    <Card key={h.id} className="p-5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-xs text-[#6B7689]">
                          {h.tier} · {h.entryFee > 0 ? `${formatINR(h.entryFee)} / ${h.entryFee}T` : 'Free'}
                        </div>
                        <Link
                          to={`/hackathons/${h.slug}`}
                          className="block truncate text-base font-semibold text-white hover:text-[#A3E635] transition-colors mt-0.5"
                        >
                          {h.title}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={`/hackathons/${h.slug}`}>
                          <Button size="sm" variant="outline">Open</Button>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSavedHackathonIds(toggleSavedHackathon(h.id))}
                          className="p-2 rounded-lg border border-white/10 text-[#94A0B4] hover:text-white transition-colors cursor-pointer"
                          title="Remove bookmark"
                        >
                          <Bookmark className="w-3.5 h-3.5 fill-current text-[#A3E635]" aria-hidden="true" />
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              );
            })()}
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Badges</h2>
            </div>
            {badges.length === 0 ? (
              <Card className="p-6 text-sm text-[#94A0B4]">
                No badges earned yet. Complete verified hackathons and deployments to unlock official achievement badges.
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {badges.map((b) => (
                  <Card key={b.id} className="p-5 flex items-start gap-3">
                    <Award className="w-5 h-5 text-[#A3E635] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">{b.badgeName}</div>
                      <div className="text-xs text-[#94A0B4] mt-1">{b.reason}</div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <div className="flex flex-wrap gap-3">
            <Link to="/hackathons"><Button>Explore Hackathons</Button></Link>
            <Link to="/guide"><Button variant="outline">Open Beginner Guide</Button></Link>
          </div>
        </div>
      )}

      {/* My Hackathons Tab */}
      {tab === 'hackathons' && (
        <div className="space-y-4">
          {registrations.length === 0 ? (
            <Card className="p-10 text-center space-y-4">
              <h2 className="text-xl font-semibold text-white">No registrations yet</h2>
              <p className="text-sm text-[#94A0B4]">Browse active hackathons to start building.</p>
              <Link to="/hackathons"><Button size="sm">Browse Hackathons</Button></Link>
            </Card>
          ) : (
            registrations.map((reg) => {
              const hk = hackathons.find((h) => h.id === reg.hackathonId);
              const isConfirmed = reg.registrationStatus === 'confirmed';
              const countdown =
                hk && !Number.isNaN(new Date(hk.submissionDeadline).getTime())
                  ? formatDistanceToNow(new Date(hk.submissionDeadline), { addSuffix: true })
                  : '—';

              return (
                <Card key={reg.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4]">
                      <span>{reg.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{reg.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#A3E635]">{reg.paymentRef}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-white">{reg.hackathonTitle}</h3>
                    <div className="text-xs text-[#6B7689] space-x-3">
                      <span>Registration: <strong className="text-[#E2E8F0]">{reg.registrationStatus}</strong></span>
                      <span>Payment: <strong className="text-[#E2E8F0]">{reg.paymentStatus}</strong></span>
                      <span>Fee: <strong className="text-[#E2E8F0] font-mono">{formatINR(reg.expectedFee)}</strong></span>
                      <span>Submission deadline: <strong className="text-[#E2E8F0]">{countdown}</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {!isConfirmed && reg.expectedFee > 0 && (
                      <Button size="sm" onClick={() => navigate(`/payments/${reg.id}`)}>
                        {reg.paymentStatus === 'submitted' ? 'View Payment Status' : 'Complete UPI Payment'}
                      </Button>
                    )}
                    {isConfirmed && (
                      <Button size="sm" onClick={() => openSubmissionModal(reg)}>
                        {submissions.some((s) => s.registrationId === reg.id) ? 'Edit Submission' : 'Submit Project'}
                      </Button>
                    )}
                    {isConfirmed && reg.type === 'Live' && (
                      <Button size="sm" variant="secondary" onClick={() => void handleJoinLiveSession(reg)}>
                        <Video className="w-4 h-4" aria-hidden="true" />
                        Join Live Session
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* My Projects Tab */}
      {tab === 'projects' && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#94A0B4]">
              No project submissions yet. Once your hackathon registration is confirmed, submit your project from My Hackathons.
            </Card>
          ) : (
            submissions.map((sub) => (
              <Card key={sub.id} className="p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#94A0B4]">
                      {sub.hackathonTitle} · {sub.tier} · Status: <span className="text-[#A3E635] capitalize">{sub.status}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-white mt-1">{sub.projectTitle}</h3>
                    <p className="text-sm text-[#94A0B4] mt-1">{sub.tagline}</p>
                  </div>
                  {sub.weightedScore !== undefined && (
                    <div className="text-right">
                      <div className="text-xs text-[#6B7689]">Score</div>
                      <div className="font-mono text-2xl font-semibold text-white">{sub.weightedScore}/100</div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#A3E635]">
                  {isSafeHttpUrl(sub.liveUrl) && (
                    <a href={sub.liveUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                      Live Website
                    </a>
                  )}
                  {isSafeHttpUrl(sub.githubUrl) && (
                    <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                      Source Link
                    </a>
                  )}
                  {isSafeHttpUrl(sub.demoVideoUrl) && (
                    <a href={sub.demoVideoUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                      Demo Video
                    </a>
                  )}
                  <span className="text-[#6B7689]">
                    Public Showcase: {sub.publicShowcaseConsent ? 'Opted In' : 'Private'}
                  </span>
                </div>

                {sub.judgeFeedback && (
                  <div className="rounded-lg bg-[#090C10] border border-white/10 p-4 text-sm text-[#E2E8F0]">
                    <div className="text-xs text-[#A3E635] mb-1">Judge Feedback</div>
                    {sub.judgeFeedback}
                  </div>
                )}

                {sub.status !== 'evaluated' && (
                  <div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const reg = registrations.find((r) => r.id === sub.registrationId);
                        if (reg) openSubmissionModal(reg);
                      }}
                    >
                      Edit Submission
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {/* My Certificates Tab */}
      {tab === 'certificates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certificates.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#94A0B4] md:col-span-2">
              No certificates issued yet. Admins issue verified PDF certificates after event evaluation.
            </Card>
          ) : (
            certificates.map((cert) => (
              <Card key={cert.verificationId} className="p-5 space-y-4">
                <div className="rounded-xl bg-[#090C10] bg-check-grid-subtle border border-[#A3E635]/30 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold tracking-wider text-[#A3E635] uppercase">
                      {settings.brandName}
                    </span>
                    <span className="font-mono text-[#6B7689]">{cert.verificationId}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#94A0B4]">
                      {cert.certificateType}
                    </div>
                    <div className="text-lg font-semibold text-white">
                      {cert.participantName}
                    </div>
                    <div className="text-sm text-[#E2E8F0]">{cert.hackathonTitle}</div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 text-xs text-[#94A0B4]">
                    <span>{cert.rankLabel ? `${cert.rankLabel} · ` : ''}{cert.tier} Tier</span>
                    <span className="font-mono">{cert.issueDate}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Button size="sm" onClick={() => downloadCertificatePdf(cert, settings)}>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    Download PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const url = `${window.location.origin}/verify/${cert.verificationId}`;
                      void navigator.clipboard?.writeText(url);
                      setCopiedCertId(cert.verificationId);
                      window.setTimeout(() => setCopiedCertId(null), 2000);
                    }}
                  >
                    {copiedCertId === cert.verificationId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#A3E635]" aria-hidden="true" />
                        <span className="text-[#A3E635]">Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Verify Link
                      </>
                    )}
                  </Button>
                  <Link to={`/verify/${cert.verificationId}`}>
                    <Button size="sm" variant="ghost">
                      Verify
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Notifications Tab */}
      {tab === 'notifications' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#94A0B4]">
              No notifications yet. Payment decisions, result updates, and certificate notices appear here.
            </Card>
          ) : (
            notifications.map((n) => (
              <Card
                key={n.id}
                onClick={() => void markNotificationRead(n)}
                className={cn(
                  'p-5 cursor-pointer transition-colors',
                  !n.read && 'border-[#A3E635]/40 bg-[#A3E635]/[0.05]'
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Bell className="w-4 h-4 text-[#A3E635] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">{n.title}</div>
                      <p className="text-sm text-[#94A0B4] mt-1">{n.message}</p>
                      <div className="text-[11px] text-[#6B7689] mt-2">
                        {formatDate(n.createdAt)} · Email delivery: {n.emailDeliveryStatus === 'not_configured' ? 'In-app only (SMTP not configured)' : 'Queued'}
                      </div>
                    </div>
                  </div>
                  {!n.read && <span className="text-[11px] text-[#A3E635] shrink-0">Unread</span>}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <Card className="max-w-2xl p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-white mb-6">My builder profile</h2>
          {profMessage && (
            <div className="mb-5 rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 p-3 text-sm text-[#ECFCCB]">
              {profMessage}
            </div>
          )}
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pf-name">Full Name</Label>
                <Input
                  id="pf-name"
                  required
                  value={profForm.fullName}
                  onChange={(e) => setProfForm({ ...profForm, fullName: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="pf-phone">Phone Number</Label>
                <Input
                  id="pf-phone"
                  required
                  value={profForm.phone}
                  onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pf-dob">Date of Birth (Optional)</Label>
                <Input
                  id="pf-dob"
                  type="date"
                  value={profForm.dob}
                  onChange={(e) => setProfForm({ ...profForm, dob: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="pf-org">College or Company</Label>
                <Input
                  id="pf-org"
                  value={profForm.collegeOrCompany}
                  onChange={(e) => setProfForm({ ...profForm, collegeOrCompany: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pf-city">City</Label>
                <Input
                  id="pf-city"
                  required
                  value={profForm.city}
                  onChange={(e) => setProfForm({ ...profForm, city: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="pf-country">Country</Label>
                <Input
                  id="pf-country"
                  required
                  value={profForm.country}
                  onChange={(e) => setProfForm({ ...profForm, country: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-2 text-sm text-[#E2E8F0] cursor-pointer">
              <input
                type="checkbox"
                checked={profForm.publicShowcaseConsent}
                onChange={(e) => setProfForm({ ...profForm, publicShowcaseConsent: e.target.checked })}
                className="mt-1 accent-[#A3E635]"
              />
              <span>Default consent: allow my finished projects to be considered for the public Builder Showcase.</span>
            </label>

            <div className="pt-3">
              <Button type="submit" disabled={profSaving}>
                <Check className="w-4 h-4" aria-hidden="true" />
                {profSaving ? 'Saving Profile...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Submission Dialog */}
      <Dialog
        open={Boolean(editingReg)}
        onClose={() => setEditingReg(null)}
        title={editingReg ? `Submit Project — ${editingReg.hackathonTitle}` : 'Submit Project'}
      >
        <form onSubmit={handleSaveSubmission} className="space-y-4">
          {subFeedback && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-sm text-rose-200">
              {subFeedback}
            </div>
          )}
          <div>
            <Label htmlFor="sub-title">Project Title</Label>
            <Input
              id="sub-title"
              required
              value={subForm.projectTitle}
              onChange={(e) => setSubForm({ ...subForm, projectTitle: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="sub-tag">Short Tagline</Label>
            <Input
              id="sub-tag"
              value={subForm.tagline}
              onChange={(e) => setSubForm({ ...subForm, tagline: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="sub-desc">Description</Label>
            <Textarea
              id="sub-desc"
              value={subForm.description}
              onChange={(e) => setSubForm({ ...subForm, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sub-gh">Source Code Link (Required)</Label>
              <Input
                id="sub-gh"
                type="url"
                required
                placeholder="https://github.com/username/project"
                value={subForm.githubUrl}
                onChange={(e) => setSubForm({ ...subForm, githubUrl: e.target.value })}
              />
              <p className="mt-1 text-xs text-[#6B7689]">
                Share your public source code repository link (GitHub, GitLab, etc.).
              </p>
            </div>
            <div>
              <Label htmlFor="sub-live">Live Project URL</Label>
              <Input
                id="sub-live"
                type="url"
                placeholder="https://..."
                value={subForm.liveUrl}
                onChange={(e) => setSubForm({ ...subForm, liveUrl: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="sub-demo">Demo Video URL</Label>
            <Input
              id="sub-demo"
              type="url"
              placeholder="https://..."
              value={subForm.demoVideoUrl}
              onChange={(e) => setSubForm({ ...subForm, demoVideoUrl: e.target.value })}
            />
          </div>
          <label className="flex items-start gap-2.5 text-sm text-[#E2E8F0] cursor-pointer">
            <input
              type="checkbox"
              checked={subForm.publicShowcaseConsent}
              onChange={(e) => setSubForm({ ...subForm, publicShowcaseConsent: e.target.checked })}
              className="mt-1 accent-[#A3E635]"
            />
            <span>I grant explicit consent to display this project publicly in the Builder Showcase.</span>
          </label>
          <div className="rounded-lg bg-[#090C10] border border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">Pre-Submission Checklist</span>
              <span className="font-mono tabular-nums text-[#A3E635]">
                {Object.values(checklist).filter(Boolean).length}/4 ready
              </span>
            </div>
            {(
              [
                ['sourceLink', 'Source code link is public and accessible'],
                ['liveTested', 'Live project URL opens cleanly (if deployed)'],
                ['demoReady', 'Demo video plays properly (if provided)'],
                ['showcaseReviewed', 'Public showcase consent choice reviewed'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-xs text-[#94A0B4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist[key]}
                  onChange={(e) =>
                    setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="accent-[#A3E635]"
                />
                <span className={checklist[key] ? 'text-[#E2E8F0] line-through decoration-[#A3E635]/60' : ''}>
                  {label}
                </span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditingReg(null)}>Cancel</Button>
            <Button type="submit" disabled={subSaving}>
              {subSaving ? 'Saving...' : 'Save Submission'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Live Meeting Link Dialog */}
      <Dialog
        open={Boolean(meetingInfo)}
        onClose={() => setMeetingInfo(null)}
        title={meetingInfo ? `Live Session — ${meetingInfo.title}` : 'Live Session'}
      >
        <div className="space-y-4 text-sm text-[#94A0B4]">
          {meetingInfo?.notes && <p>{meetingInfo.notes}</p>}
          {meetingInfo?.link && isSafeHttpUrl(meetingInfo.link) ? (
            <a
              href={meetingInfo.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button className="w-full">
                Open Meeting Link
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Button>
            </a>
          ) : null}
        </div>
      </Dialog>
      </div>
    </div>
  );
}
