import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Database, ShieldAlert } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn, formatINR } from '../lib/utils';
import type {
  ActivityLogRecord,
  AdminRecord,
  CertificateRecord,
  InquiryRecord,
  PaymentRecord,
  SubmissionRecord,
  TeamRecord,
  TokenTransactionRecord,
  UserProfile,
} from '../types/db';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { AdminPaymentsTab } from './admin/AdminPaymentsTab';
import { AdminHackathonsTab } from './admin/AdminHackathonsTab';
import { AdminContentTab } from './admin/AdminContentTab';
import { AdminOperationsTab } from './admin/AdminOperationsTab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';

type AdminTab =
  | 'overview'
  | 'payments'
  | 'hackathons'
  | 'content'
  | 'participants'
  | 'submissions'
  | 'certificates'
  | 'teams'
  | 'inquiries'
  | 'logs'
  | 'settings';

export function AdminPage() {
  const { user, profile, isAdmin, authReady } = useAuth();
  const site = useSiteData();
  const navigate = useNavigate();

  const [tab, setTab] = React.useState<AdminTab>('overview');
  const [profiles, setProfiles] = React.useState<UserProfile[]>([]);
  const [payments, setPayments] = React.useState<PaymentRecord[]>([]);
  const [submissions, setSubmissions] = React.useState<SubmissionRecord[]>([]);
  const [certificates, setCertificates] = React.useState<CertificateRecord[]>([]);
  const [teams, setTeams] = React.useState<TeamRecord[]>([]);
  const [sponsorInquiries, setSponsorInquiries] = React.useState<InquiryRecord[]>([]);
  const [contactInquiries, setContactInquiries] = React.useState<InquiryRecord[]>([]);
  const [logs, setLogs] = React.useState<ActivityLogRecord[]>([]);
  const [tokenTransactions, setTokenTransactions] = React.useState<TokenTransactionRecord[]>([]);
  const [admins, setAdmins] = React.useState<AdminRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadAdminData = React.useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [
        profSnap,
        paySnap,
        subSnap,
        certSnap,
        teamSnap,
        spiSnap,
        ctiSnap,
        logSnap,
        tokenTxSnap,
        admSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'profiles'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'payments'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'submissions'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'certificates'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'teams'), limit(100))).catch(() => null),
        getDocs(query(collection(db, 'sponsor_inquiries'), limit(100))).catch(() => null),
        getDocs(query(collection(db, 'contact_inquiries'), limit(100))).catch(() => null),
        getDocs(query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(100))).catch(() => null),
        getDocs(query(collection(db, 'token_transactions'), orderBy('createdAt', 'desc'), limit(100))).catch(() => null),
        getDocs(query(collection(db, 'admins'), limit(50))).catch(() => null),
      ]);

      if (profSnap) setProfiles(profSnap.docs.map((d) => d.data() as UserProfile));
      if (paySnap) {
        setPayments(
          paySnap.docs
            .map((d) => ({ id: d.id, ...d.data() } as PaymentRecord))
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        );
      }
      if (subSnap) setSubmissions(subSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SubmissionRecord)));
      if (certSnap) setCertificates(certSnap.docs.map((d) => d.data() as CertificateRecord));
      if (teamSnap) setTeams(teamSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TeamRecord)));
      if (spiSnap) setSponsorInquiries(spiSnap.docs.map((d) => ({ id: d.id, ...d.data() } as InquiryRecord)));
      if (ctiSnap) setContactInquiries(ctiSnap.docs.map((d) => ({ id: d.id, ...d.data() } as InquiryRecord)));
      if (logSnap) setLogs(logSnap.docs.map((d) => ({ id: d.id, ...d.data() } as ActivityLogRecord)));
      if (tokenTxSnap) setTokenTransactions(tokenTxSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TokenTransactionRecord)));
      if (admSnap) setAdmins(admSnap.docs.map((d) => d.data() as AdminRecord));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  React.useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAdminData]);

  const refreshAll = async () => {
    await Promise.all([site.refreshSiteData(), loadAdminData()]);
  };

  if (!authReady) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 py-24 text-center text-[#94A0B4]">
        Verifying admin permissions...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[540px] mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="text-3xl font-semibold text-white">Admin sign-in required</h1>
        <p className="text-[#94A0B4]">
          Sign in with an authorized administrator account to manage Legacy Club.
        </p>
        <Button onClick={() => navigate('/auth?next=/admin')}>Sign In</Button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-[560px] mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" aria-hidden="true" />
        <h1 className="text-3xl font-semibold text-white">Access restricted</h1>
        <p className="text-sm text-[#94A0B4]">
          Your account ({user.email}) is not listed as an administrator. Database security rules enforce admin access strictly on the backend.
        </p>
        <Link to="/dashboard"><Button variant="secondary">Go to Participant Dashboard</Button></Link>
      </div>
    );
  }

  const verifiedRevenue = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.expectedAmount) || 0), 0);
  const pendingPayments = payments.filter((p) => p.status === 'pending').length;
  const openInquiries =
    sponsorInquiries.filter((i) => i.status !== 'Closed').length +
    contactInquiries.filter((i) => i.status !== 'Closed').length;

  const navItems: [AdminTab, string][] = [
    ['overview', 'Overview'],
    ['payments', `Payments (${pendingPayments})`],
    ['hackathons', 'Hackathons'],
    ['content', 'Edit Site Content'],
    ['participants', 'Participants'],
    ['submissions', 'Judging & Winners'],
    ['certificates', 'Certificates & Badges'],
    ['teams', 'Teams'],
    ['inquiries', `Inquiries (${openInquiries})`],
    ['logs', 'Activity Logs'],
    ['settings', 'Settings & UPI'],
  ];

  return (
    <div>
      <section className="bg-check-grid border-b border-white/[0.08]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 lg:py-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#A3E635] mb-2">
              {profile?.designation || 'Platform Administrator'} · {user.email}
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              {site.settings.brandName} Admin Console
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/"><Button variant="outline" size="sm">View Live Site</Button></Link>
            <Link to="/dashboard"><Button variant="secondary" size="sm">Participant View</Button></Link>
          </div>
        </div>
      </section>

      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 lg:py-10">

      {site.isUsingSeedFallback && (
        <div className="mb-8 rounded-xl bg-amber-500/10 border border-amber-400/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-amber-100">
            <strong>First-time setup:</strong> Initialize the default Settings, 3 hackathons, tiers, guides, hacks, FAQs, and sponsors in Firestore so you can edit everything live and accept real participant registrations.
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              await site.seedInitialCmsToFirestore();
              await refreshAll();
            }}
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            Initialize Database
          </Button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1218] rounded-lg border border-white/10 mb-8">
        {navItems.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer',
              tab === id ? 'bg-[#A3E635] text-[#090C10] font-semibold' : 'text-[#94A0B4] hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#94A0B4]">Loading admin data...</div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Verified Revenue</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {formatINR(verifiedRevenue)}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Pending Payments</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-amber-300">
                    {pendingPayments}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Participants</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {profiles.length}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Hackathons</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {site.hackathons.length}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Submissions</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {submissions.length}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#6B7689]">Open Inquiries</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {openInquiries}
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-6 space-y-3">
                  <h2 className="text-lg font-semibold text-white">Verify Payments</h2>
                  <p className="text-sm text-[#94A0B4]">
                    Review submitted 12-digit UTRs, approve access, reject mismatches, or record refunds.
                  </p>
                  <Button size="sm" onClick={() => setTab('payments')}>
                    Open Queue ({pendingPayments})
                  </Button>
                </Card>
                <Card className="p-6 space-y-3">
                  <h2 className="text-lg font-semibold text-white">Edit Any Content</h2>
                  <p className="text-sm text-[#94A0B4]">
                    Modify tiers, guides, builder hacks, FAQs, sponsors, packages, and showcase items live.
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => setTab('content')}>
                    Open CMS Editor
                  </Button>
                </Card>
                <Card className="p-6 space-y-3">
                  <h2 className="text-lg font-semibold text-white">UPI & Brand Settings</h2>
                  <p className="text-sm text-[#94A0B4]">
                    Current UPI: <span className="font-mono text-white">{site.settings.payeeUpiId}</span>
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setTab('settings')}>
                    Edit Settings
                  </Button>
                </Card>
              </div>
            </div>
          )}

          {tab === 'payments' && <AdminPaymentsTab payments={payments} onRefresh={refreshAll} />}
          {tab === 'hackathons' && (
            <AdminHackathonsTab hackathons={site.hackathons} onRefresh={refreshAll} />
          )}
          {tab === 'content' && (
            <AdminContentTab
              tiers={site.tiers}
              guideModules={site.guideModules}
              builderHacks={site.builderHacks}
              faqs={site.faqs}
              sponsors={site.sponsors}
              sponsorPackages={site.sponsorPackages}
              showcase={site.showcase}
              videos={site.videos}
              onRefresh={refreshAll}
            />
          )}
          {(tab === 'participants' ||
            tab === 'submissions' ||
            tab === 'certificates' ||
            tab === 'teams' ||
            tab === 'inquiries' ||
            tab === 'logs') && (
            <AdminOperationsTab
              section={tab}
              profiles={profiles}
              submissions={submissions}
              certificates={certificates}
              teams={teams}
              winners={site.winners}
              hackathons={site.hackathons}
              sponsorInquiries={sponsorInquiries}
              contactInquiries={contactInquiries}
              logs={logs}
              tokenTransactions={tokenTransactions}
              onRefresh={refreshAll}
            />
          )}
          {tab === 'settings' && <AdminSettingsTab admins={admins} onRefresh={refreshAll} />}
        </>
      )}
      </div>
    </div>
  );
}
