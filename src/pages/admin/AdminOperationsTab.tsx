import * as React from 'react';
import { Link } from 'react-router-dom';
import { deleteDoc, doc, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import { Award, Coins, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logAdminAction, sendInAppNotification } from '../../lib/adminOps';
import { exportToCsv } from '../../lib/csvExport';
import { downloadCertificatePdf } from '../../lib/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  cn,
  formatDate,
  formatDateTime,
  generateVerificationId,
  isSafeHttpUrl,
  sanitizeId,
} from '../../lib/utils';
import type {
  ActivityLogRecord,
  CertificateRecord,
  HackathonRecord,
  InquiryRecord,
  SubmissionRecord,
  TeamRecord,
  TokenTransactionRecord,
  UserProfile,
  WinnerRecord,
} from '../../types/db';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Dialog } from '../../components/ui/dialog';
import { Input, Label, Select, Textarea } from '../../components/ui/input';

interface Props {
  section: 'participants' | 'submissions' | 'certificates' | 'teams' | 'inquiries' | 'logs';
  profiles: UserProfile[];
  submissions: SubmissionRecord[];
  certificates: CertificateRecord[];
  teams: TeamRecord[];
  winners: WinnerRecord[];
  hackathons: HackathonRecord[];
  sponsorInquiries: InquiryRecord[];
  contactInquiries: InquiryRecord[];
  logs: ActivityLogRecord[];
  tokenTransactions: TokenTransactionRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminOperationsTab({
  section,
  profiles,
  submissions,
  certificates,
  teams,
  winners,
  hackathons,
  sponsorInquiries,
  contactInquiries,
  logs,
  tokenTransactions,
  onRefresh,
}: Props) {
  const { user } = useAuth();
  const { settings, badges } = useSiteData();

  const [search, setSearch] = React.useState('');
  const [message, setMessage] = React.useState('');

  // Judging modal state
  const [judgingSub, setJudgingSub] = React.useState<SubmissionRecord | null>(null);
  const [scoreInputs, setScoreInputs] = React.useState<Record<string, number>>({});
  const [judgeFeedback, setJudgeFeedback] = React.useState('');
  const [rankLabel, setRankLabel] = React.useState('');
  const [prizeReward, setPrizeReward] = React.useState('');

  // Certificate issue modal
  const [certForm, setCertForm] = React.useState({
    userId: '',
    participantName: '',
    hackathonId: hackathons[0]?.id || '',
    projectTitle: '',
    certificateType: 'Participation' as CertificateRecord['certificateType'],
    rankLabel: '',
  });

  // Badge award state
  const [badgeUserId, setBadgeUserId] = React.useState('');
  const [badgeId, setBadgeId] = React.useState(badges[0]?.id || 'first-hackathon');
  const [badgeReason, setBadgeReason] = React.useState('');

  // Team creation state
  const [teamName, setTeamName] = React.useState('');
  const [teamHackId, setTeamHackId] = React.useState(hackathons[0]?.id || '');
  const [teamLeaderEmail, setTeamLeaderEmail] = React.useState('');
  const [teamMembersText, setTeamMembersText] = React.useState('');

  // Token grant/deduct state
  const [tokenTarget, setTokenTarget] = React.useState<UserProfile | null>(null);
  const [tokenMode, setTokenMode] = React.useState<'grant' | 'deduct'>('grant');
  const [tokenAmount, setTokenAmount] = React.useState('100');
  const [tokenNote, setTokenNote] = React.useState('');
  const [tokenBusy, setTokenBusy] = React.useState(false);

  const openTokenModal = (participant: UserProfile) => {
    setTokenTarget(participant);
    setTokenMode('grant');
    setTokenAmount('100');
    setTokenNote('');
  };

  const handleAdjustTokens = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenTarget || !user) return;
    const amt = Math.floor(Number(tokenAmount));
    if (!Number.isFinite(amt) || amt <= 0) {
      setMessage('Enter a whole number of tokens greater than 0.');
      return;
    }
    setTokenBusy(true);
    try {
      const now = new Date().toISOString();
      const txId = `tx_adm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let newBalance = 0;

      await runTransaction(db, async (tx) => {
        const profRef = doc(db, 'profiles', tokenTarget.uid);
        const profSnap = await tx.get(profRef);
        if (!profSnap.exists()) throw new Error('Profile not found.');
        const currentBal = Number(profSnap.data().tokenBalance || 0);
        if (tokenMode === 'deduct' && currentBal < amt) {
          throw new Error(`Cannot deduct ${amt} tokens. Participant only has ${currentBal} tokens.`);
        }
        newBalance = tokenMode === 'grant' ? currentBal + amt : currentBal - amt;

        tx.update(profRef, {
          tokenBalance: newBalance,
          updatedAt: now,
        });
        tx.set(doc(db, 'token_transactions', txId), {
          id: txId,
          userId: tokenTarget.uid,
          participantName: tokenTarget.fullName,
          participantEmail: tokenTarget.email,
          type: tokenMode,
          amount: amt,
          balanceAfter: newBalance,
          note:
            tokenNote.trim().slice(0, 400) ||
            (tokenMode === 'grant' ? 'Admin token grant (₹1 = 1 Token)' : 'Admin token adjustment'),
          createdBy: user.uid,
          createdAt: now,
        });
      });

      await sendInAppNotification({
        userId: tokenTarget.uid,
        title:
          tokenMode === 'grant'
            ? `Received ${amt} Legacy Tokens`
            : `${amt} Legacy Tokens Deducted`,
        message:
          tokenMode === 'grant'
            ? `An admin granted you ${amt} tokens (worth ₹${amt}). Your new balance is ${newBalance} tokens. You can use tokens to join eligible hackathons.`
            : `An admin adjusted your balance by -${amt} tokens. Your new balance is ${newBalance} tokens.${tokenNote.trim() ? ` Note: ${tokenNote.trim()}` : ''}`,
        type: 'token_adjustment',
      });

      await logAdminAction({
        action: tokenMode === 'grant' ? 'TOKENS_GRANTED' : 'TOKENS_DEDUCTED',
        entityType: 'profile',
        entityId: tokenTarget.uid,
        summary: `${tokenMode === 'grant' ? 'Granted' : 'Deducted'} ${amt} tokens (₹${amt}) for ${tokenTarget.email}. New balance: ${newBalance}.`,
      });

      setMessage(
        `${tokenMode === 'grant' ? 'Granted' : 'Deducted'} ${amt} tokens for ${tokenTarget.fullName}. New balance: ${newBalance} tokens.`
      );
      setTokenTarget(null);
      await onRefresh();
    } catch (err) {
      console.error('Token update failed:', err);
      setMessage(err instanceof Error ? err.message : 'Failed to update tokens.');
    } finally {
      setTokenBusy(false);
    }
  };

  const openJudge = (sub: SubmissionRecord) => {
    setJudgingSub(sub);
    setScoreInputs(sub.criteriaScores || {});
    setJudgeFeedback(sub.judgeFeedback || '');
    setRankLabel(sub.rankLabel || '');
    setPrizeReward('');
  };

  const handleSaveEvaluation = async (publishAsWinner: boolean) => {
    if (!judgingSub || !user) return;
    const hk = hackathons.find((h) => h.id === judgingSub.hackathonId);
    const criteria = hk?.judgingCriteria || [];
    let weightedTotal = 0;
    if (criteria.length) {
      const totalWeight = criteria.reduce((s, c) => s + c.weightPercent, 0) || 100;
      const sum = criteria.reduce((s, c) => {
        const raw = Number(scoreInputs[c.id] ?? 0);
        const clamped = Math.max(0, Math.min(100, raw));
        return s + clamped * c.weightPercent;
      }, 0);
      weightedTotal = Math.round((sum / totalWeight) * 10) / 10;
    }

    const now = new Date().toISOString();
    await updateDoc(doc(db, 'submissions', judgingSub.id), {
      criteriaScores: scoreInputs,
      weightedScore: weightedTotal,
      judgeFeedback: judgeFeedback.trim(),
      rankLabel: rankLabel.trim(),
      status: 'evaluated',
      updatedAt: now,
    });

    if (publishAsWinner && rankLabel.trim()) {
      const winId = `win_${judgingSub.hackathonId}_${judgingSub.id}`;
      await setDoc(doc(db, 'winners', winId), {
        id: winId,
        hackathonId: judgingSub.hackathonId,
        hackathonTitle: judgingSub.hackathonTitle,
        submissionId: judgingSub.id,
        userId: judgingSub.userId,
        participantName: judgingSub.builderName,
        projectTitle: judgingSub.projectTitle,
        rankLabel: rankLabel.trim(),
        prizeReward: prizeReward.trim(),
        publishedAt: now,
      });
      await sendInAppNotification({
        userId: judgingSub.userId,
        title: `Result Published — ${rankLabel.trim()}!`,
        message: `"${judgingSub.projectTitle}" received ${rankLabel.trim()} in ${judgingSub.hackathonTitle} (Score: ${weightedTotal}/100).`,
        type: 'result_published',
      });
    }

    await logAdminAction({
      action: publishAsWinner ? 'WINNER_PUBLISHED' : 'SUBMISSION_EVALUATED',
      entityType: 'submission',
      entityId: judgingSub.id,
      summary: `Evaluated "${judgingSub.projectTitle}" (${weightedTotal}/100)${rankLabel ? ` · ${rankLabel}` : ''}.`,
    });

    await onRefresh();
    setJudgingSub(null);
    setMessage(`Saved evaluation for "${judgingSub.projectTitle}" (${weightedTotal}/100).`);
  };

  const handlePromoteShowcase = async (sub: SubmissionRecord) => {
    if (!sub.publicShowcaseConsent) {
      setMessage('Cannot publish: this builder did not grant public showcase consent.');
      return;
    }
    const id = `proj_${sub.id}`;
    await setDoc(doc(db, 'showcase', id), {
      id,
      slug: sanitizeId(`${sub.projectTitle}-${sub.id.slice(-4)}`),
      title: sub.projectTitle,
      tagline: sub.tagline || sub.description.slice(0, 140),
      description: sub.description,
      builderName: sub.builderName,
      builderRole: 'Community Builder',
      city: 'India',
      hackathonSlug: hackathons.find((h) => h.id === sub.hackathonId)?.slug || '',
      hackathonTitle: sub.hackathonTitle,
      tier: sub.tier,
      image: sub.imageUrl || '',
      liveUrl: sub.liveUrl || '',
      githubUrl: sub.githubUrl || '',
      demoVideoUrl: sub.demoVideoUrl || '',
      achievements: sub.rankLabel ? [sub.rankLabel] : ['Verified Submission'],
      badges: ['First Hackathon'],
      publicShowcaseConsent: true,
      isDemo: false,
      updatedAt: new Date().toISOString(),
    });
    await logAdminAction({
      action: 'SHOWCASE_PROMOTED',
      entityType: 'showcase',
      entityId: id,
      summary: `Published "${sub.projectTitle}" to public Builder Showcase.`,
    });
    await onRefresh();
    setMessage(`Published "${sub.projectTitle}" to Builder Showcase.`);
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const hk = hackathons.find((h) => h.id === certForm.hackathonId);
    if (!hk || !certForm.participantName.trim()) return;

    // Duplicate prevention check
    const duplicate = certificates.find(
      (c) =>
        !c.revoked &&
        c.userId === certForm.userId &&
        c.hackathonId === certForm.hackathonId &&
        c.certificateType === certForm.certificateType
    );
    if (duplicate) {
      setMessage(`Duplicate blocked: certificate ${duplicate.verificationId} already exists for this participant & event type.`);
      return;
    }

    const verificationId = generateVerificationId();
    const record: CertificateRecord = {
      verificationId,
      userId: certForm.userId.trim() || 'manual',
      participantName: certForm.participantName.trim(),
      hackathonId: hk.id,
      hackathonTitle: hk.title,
      tier: hk.tier,
      projectTitle: certForm.projectTitle.trim(),
      certificateType: certForm.certificateType,
      rankLabel: certForm.rankLabel.trim(),
      issueDate: formatDate(new Date().toISOString()),
      revoked: false,
      issuedBy: user.uid,
    };

    await setDoc(doc(db, 'certificates', verificationId), record);
    if (record.userId !== 'manual') {
      await sendInAppNotification({
        userId: record.userId,
        title: `Certificate Issued — ${hk.title}`,
        message: `Your ${record.certificateType} certificate (${verificationId}) is ready to download from My Certificates.`,
        type: 'certificate_issued',
      });
    }
    await logAdminAction({
      action: 'CERTIFICATE_ISSUED',
      entityType: 'certificate',
      entityId: verificationId,
      summary: `Issued ${record.certificateType} certificate ${verificationId} to ${record.participantName} for ${hk.title}.`,
    });
    setCertForm({ ...certForm, participantName: '', projectTitle: '', rankLabel: '' });
    await onRefresh();
    setMessage(`Issued certificate ${verificationId}.`);
  };

  const handleAwardBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeUserId) return;
    const def = badges.find((b) => b.id === badgeId);
    if (!def) return;
    const id = `pb_${badgeUserId.slice(0, 12)}_${def.id}`;
    await setDoc(doc(db, 'participant_badges', id), {
      userId: badgeUserId,
      badgeId: def.id,
      badgeName: def.name,
      reason: badgeReason.trim() || def.description,
      awardedAt: new Date().toISOString(),
    });
    await logAdminAction({
      action: 'BADGE_AWARDED',
      entityType: 'participant_badge',
      entityId: id,
      summary: `Awarded badge "${def.name}" to user ${badgeUserId}.`,
    });
    setBadgeReason('');
    setMessage(`Awarded "${def.name}" badge.`);
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const hk = hackathons.find((h) => h.id === teamHackId);
    if (!hk || !teamName.trim()) return;
    const id = `team_${Date.now()}`;
    await setDoc(doc(db, 'teams', id), {
      name: teamName.trim(),
      hackathonId: hk.id,
      hackathonTitle: hk.title,
      leaderUid: user?.uid || '',
      leaderName: teamLeaderEmail.trim(),
      memberEmails: teamMembersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
      updatedAt: new Date().toISOString(),
    });
    await logAdminAction({
      action: 'TEAM_CREATED',
      entityType: 'team',
      entityId: id,
      summary: `Created team "${teamName.trim()}" for ${hk.title}.`,
    });
    setTeamName('');
    setTeamLeaderEmail('');
    setTeamMembersText('');
    await onRefresh();
    setMessage('Team created.');
  };

  const updateInquiryStatus = async (
    col: 'sponsor_inquiries' | 'contact_inquiries',
    id: string,
    status: InquiryRecord['status']
  ) => {
    await updateDoc(doc(db, col, id), { status });
    await logAdminAction({
      action: 'INQUIRY_STATUS_UPDATED',
      entityType: col,
      entityId: id,
      summary: `Updated inquiry ${id} to ${status}.`,
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 px-4 py-2.5 text-sm text-[#ECFCCB]">
          {message}
        </div>
      )}

      {/* Participants */}
      {section === 'participants' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">Participants & Tokens ({profiles.length})</h2>
              <p className="text-xs text-[#94A0B4] mt-1">1 Token = ₹1 · Grant tokens directly to any participant profile.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToCsv(
                  'legacy-club-participants.csv',
                  profiles.map((p) => ({
                    uid: p.uid,
                    fullName: p.fullName,
                    email: p.email,
                    phone: p.phone,
                    collegeOrCompany: p.collegeOrCompany,
                    city: p.city,
                    country: p.country,
                    tokenBalance: Number(p.tokenBalance || 0),
                    role: p.role,
                  }))
                )
              }
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
          <Input
            placeholder="Search by name, email, college, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md"
          />
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/10">
                <tr>
                  <th className="py-3 px-4 font-medium">Name / Email</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Organization</th>
                  <th className="py-3 px-4 font-medium">Location</th>
                  <th className="py-3 px-4 font-medium">Tokens</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {profiles
                  .filter((p) => {
                    if (!search.trim()) return true;
                    const q = search.toLowerCase();
                    return (
                      p.fullName.toLowerCase().includes(q) ||
                      p.email.toLowerCase().includes(q) ||
                      p.city.toLowerCase().includes(q) ||
                      p.collegeOrCompany.toLowerCase().includes(q)
                    );
                  })
                  .map((p) => (
                    <tr key={p.uid} className="bg-[#090C10]">
                      <td className="py-3 px-4">
                        <div className="text-white font-medium">{p.fullName}</div>
                        <div className="text-xs text-[#6B7689]">{p.email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#E2E8F0]">{p.phone || '—'}</td>
                      <td className="py-3 px-4 text-[#94A0B4]">{p.collegeOrCompany || '—'}</td>
                      <td className="py-3 px-4 text-[#94A0B4]">{[p.city, p.country].filter(Boolean).join(', ') || '—'}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#A3E635] font-semibold">
                        {Number(p.tokenBalance || 0)}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#94A0B4]">{p.role}</td>
                      <td className="py-3 px-4 text-right">
                        <Button size="sm" variant="secondary" onClick={() => openTokenModal(p)}>
                          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                          Manage Tokens
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* Token Transaction Ledger */}
          <div className="space-y-3 pt-4">
            <h3 className="text-lg font-semibold text-white">Recent Token Ledger ({tokenTransactions.length})</h3>
            {tokenTransactions.length === 0 ? (
              <Card className="p-6 text-sm text-[#94A0B4]">No token grants or redemptions yet.</Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">When</th>
                      <th className="py-2.5 px-4 font-medium">Participant</th>
                      <th className="py-2.5 px-4 font-medium">Type</th>
                      <th className="py-2.5 px-4 font-medium">Amount</th>
                      <th className="py-2.5 px-4 font-medium">Balance After</th>
                      <th className="py-2.5 px-4 font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {tokenTransactions.map((tx) => (
                      <tr key={tx.id} className="bg-[#090C10]">
                        <td className="py-2.5 px-4 font-mono text-[#6B7689] whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="py-2.5 px-4 text-white">
                          {tx.participantName || tx.participantEmail || tx.userId}
                        </td>
                        <td className="py-2.5 px-4 capitalize text-[#94A0B4]">{tx.type}</td>
                        <td className={cn('py-2.5 px-4 font-mono tabular-nums font-medium', tx.type === 'grant' ? 'text-[#A3E635]' : 'text-amber-300')}>
                          {tx.type === 'grant' ? `+${tx.amount}` : `-${tx.amount}`}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#E2E8F0]">{tx.balanceAfter}</td>
                        <td className="py-2.5 px-4 text-[#94A0B4]">{tx.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Submissions & Judging */}
      {section === 'submissions' && (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold text-white">Submissions & judging ({submissions.length})</h2>
          {submissions.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#94A0B4]">
              No project submissions yet.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {submissions.map((sub) => (
                <Card key={sub.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-[#94A0B4]">
                      {sub.hackathonTitle} · {sub.tier} · By <span className="text-white">{sub.builderName}</span> · Status: <span className="text-[#A3E635] capitalize">{sub.status}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-white">{sub.projectTitle}</h3>
                    <div className="flex flex-wrap gap-3 text-xs text-[#A3E635]">
                      {isSafeHttpUrl(sub.liveUrl) && (
                        <a href={sub.liveUrl} target="_blank" rel="noopener noreferrer" className="underline">Live</a>
                      )}
                      {isSafeHttpUrl(sub.githubUrl) && (
                        <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="underline">Source</a>
                      )}
                      {isSafeHttpUrl(sub.demoVideoUrl) && (
                        <a href={sub.demoVideoUrl} target="_blank" rel="noopener noreferrer" className="underline">Demo</a>
                      )}
                      {sub.weightedScore !== undefined && (
                        <span className="font-mono text-white">Score: {sub.weightedScore}/100</span>
                      )}
                      {sub.rankLabel && <span className="text-emerald-300">{sub.rankLabel}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button size="sm" variant="secondary" onClick={() => openJudge(sub)}>
                      Evaluate & Rank
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!sub.publicShowcaseConsent}
                      onClick={() => void handlePromoteShowcase(sub)}
                    >
                      {sub.publicShowcaseConsent ? 'Feature in Showcase' : 'No Public Consent'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {winners.length > 0 && (
            <div className="pt-4 space-y-3">
              <h3 className="text-lg font-semibold text-white">Published Winners</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {winners.map((w) => (
                  <Card key={w.id} className="p-4">
                    <div className="text-xs text-[#A3E635]">{w.rankLabel}</div>
                    <div className="font-semibold text-white mt-0.5">{w.projectTitle}</div>
                    <div className="text-xs text-[#94A0B4]">{w.participantName} · {w.hackathonTitle}</div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Certificates & Badges */}
      {section === 'certificates' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-semibold text-white">Issue verified certificate</h2>
              <form onSubmit={handleIssueCertificate} className="space-y-3">
                <div>
                  <Label>Select Participant (Optional for UID link)</Label>
                  <Select
                    value={certForm.userId}
                    onChange={(e) => {
                      const p = profiles.find((x) => x.uid === e.target.value);
                      setCertForm({
                        ...certForm,
                        userId: e.target.value,
                        participantName: p?.fullName || certForm.participantName,
                      });
                    }}
                  >
                    <option value="">Manual entry / Select user...</option>
                    {profiles.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.fullName} ({p.email})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Recipient Name</Label>
                    <Input
                      required
                      value={certForm.participantName}
                      onChange={(e) => setCertForm({ ...certForm, participantName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select
                      value={certForm.certificateType}
                      onChange={(e) =>
                        setCertForm({
                          ...certForm,
                          certificateType: e.target.value as CertificateRecord['certificateType'],
                        })
                      }
                    >
                      <option value="Participation">Participation</option>
                      <option value="Winner">Winner</option>
                      <option value="Merit">Merit</option>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Hackathon</Label>
                  <Select
                    value={certForm.hackathonId}
                    onChange={(e) => setCertForm({ ...certForm, hackathonId: e.target.value })}
                  >
                    {hackathons.map((hk) => (
                      <option key={hk.id} value={hk.id}>
                        {hk.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Project Title (Optional)</Label>
                    <Input
                      value={certForm.projectTitle}
                      onChange={(e) => setCertForm({ ...certForm, projectTitle: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Rank Label (Optional)</Label>
                    <Input
                      placeholder="1st Place"
                      value={certForm.rankLabel}
                      onChange={(e) => setCertForm({ ...certForm, rankLabel: e.target.value })}
                    />
                  </div>
                </div>
                <Button type="submit" size="sm">Issue Certificate</Button>
              </form>
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-semibold text-white">Award achievement badge</h2>
              <form onSubmit={handleAwardBadge} className="space-y-3">
                <div>
                  <Label>Participant</Label>
                  <Select required value={badgeUserId} onChange={(e) => setBadgeUserId(e.target.value)}>
                    <option value="">Select participant...</option>
                    {profiles.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.fullName} ({p.email})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Badge</Label>
                  <Select value={badgeId} onChange={(e) => setBadgeId(e.target.value)}>
                    {badges.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Achievement Reason</Label>
                  <Input
                    value={badgeReason}
                    onChange={(e) => setBadgeReason(e.target.value)}
                    placeholder="Verified submission in Beginner Challenge"
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary">
                  <Award className="w-4 h-4" aria-hidden="true" />
                  Award Badge
                </Button>
              </form>
            </Card>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Issued Certificates ({certificates.length})</h3>
            {certificates.map((cert) => (
              <Card key={cert.verificationId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-[#A3E635]">
                    {cert.verificationId} · {cert.certificateType} {cert.revoked ? '· REVOKED' : ''}
                  </div>
                  <div className="text-white font-medium">
                    {cert.participantName} — {cert.hackathonTitle}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => downloadCertificatePdf(cert, settings)}>
                    PDF
                  </Button>
                  <Link to={`/verify/${cert.verificationId}`}>
                    <Button size="sm" variant="ghost">
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      Verify
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await updateDoc(doc(db, 'certificates', cert.verificationId), {
                        revoked: !cert.revoked,
                      });
                      await onRefresh();
                    }}
                  >
                    {cert.revoked ? 'Restore' : 'Revoke'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Teams */}
      {section === 'teams' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="text-xl font-semibold text-white">Create team</h2>
            <form onSubmit={handleCreateTeam} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <Label>Team Name</Label>
                <Input required value={teamName} onChange={(e) => setTeamName(e.target.value)} />
              </div>
              <div>
                <Label>Hackathon</Label>
                <Select value={teamHackId} onChange={(e) => setTeamHackId(e.target.value)}>
                  {hackathons.map((hk) => (
                    <option key={hk.id} value={hk.id}>{hk.title}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Leader Email</Label>
                <Input value={teamLeaderEmail} onChange={(e) => setTeamLeaderEmail(e.target.value)} />
              </div>
              <div>
                <Label>Members (comma emails)</Label>
                <Input value={teamMembersText} onChange={(e) => setTeamMembersText(e.target.value)} />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <Button size="sm" type="submit">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create Team
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((t) => (
              <Card key={t.id} className="p-5 flex justify-between gap-4">
                <div>
                  <div className="text-xs text-[#A3E635]">{t.hackathonTitle}</div>
                  <div className="text-lg font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-[#94A0B4] mt-1">
                    Leader: {t.leaderName || '—'} · Members: {(t.memberEmails || []).join(', ') || 'None'}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'teams', t.id));
                    await onRefresh();
                  }}
                >
                  <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Inquiries */}
      {section === 'inquiries' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Sponsor Inquiries ({sponsorInquiries.length})</h2>
            {sponsorInquiries.map((inq) => (
              <Card key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#A3E635]">{inq.packageName} · {formatDateTime(inq.createdAt)}</div>
                  <div className="font-semibold text-white">{inq.organization} ({inq.name})</div>
                  <div className="text-xs text-[#6B7689]">{inq.email}</div>
                  <p className="text-sm text-[#94A0B4] pt-1">{inq.message}</p>
                </div>
                <Select
                  value={inq.status}
                  onChange={(e) => void updateInquiryStatus('sponsor_inquiries', inq.id, e.target.value as InquiryRecord['status'])}
                  className="sm:w-40"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Closed">Closed</option>
                </Select>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Contact Messages ({contactInquiries.length})</h2>
            {contactInquiries.map((inq) => (
              <Card key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#94A0B4]">{formatDateTime(inq.createdAt)}</div>
                  <div className="font-semibold text-white">{inq.subject || 'Contact Inquiry'} — {inq.name}</div>
                  <div className="text-xs text-[#6B7689]">{inq.email}</div>
                  <p className="text-sm text-[#94A0B4] pt-1">{inq.message}</p>
                </div>
                <Select
                  value={inq.status}
                  onChange={(e) => void updateInquiryStatus('contact_inquiries', inq.id, e.target.value as InquiryRecord['status'])}
                  className="sm:w-40"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Closed">Closed</option>
                </Select>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Immutable Activity Logs */}
      {section === 'logs' && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-white">Activity Logs (Immutable Audit Trail)</h2>
          <div className="space-y-2.5">
            {logs.length === 0 ? (
              <Card className="p-8 text-center text-sm text-[#94A0B4]">
                No admin actions recorded yet.
              </Card>
            ) : (
              logs.map((log) => (
                <Card key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <span className={cn('font-mono text-xs text-[#A3E635] mr-2')}>{log.action}</span>
                    <span className="text-white">{log.summary}</span>
                    <div className="text-xs text-[#6B7689] mt-0.5">{log.adminEmail}</div>
                  </div>
                  <div className="font-mono text-xs text-[#6B7689] whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Weighted Judging Dialog */}
      <Dialog
        open={Boolean(judgingSub)}
        onClose={() => setJudgingSub(null)}
        title={judgingSub ? `Evaluate — ${judgingSub.projectTitle}` : 'Evaluate Submission'}
      >
        {judgingSub && (() => {
          const hk = hackathons.find((h) => h.id === judgingSub.hackathonId);
          const criteria = hk?.judgingCriteria || [];
          return (
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-sm">
              <div className="space-y-3">
                {criteria.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-white font-medium">{c.name} ({c.weightPercent}%)</div>
                      <div className="text-xs text-[#6B7689]">{c.description}</div>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      className="w-24 font-mono"
                      value={scoreInputs[c.id] ?? 0}
                      onChange={(e) =>
                        setScoreInputs({ ...scoreInputs, [c.id]: Number(e.target.value) })
                      }
                    />
                  </div>
                ))}
              </div>
              <div>
                <Label>Judge Feedback</Label>
                <Textarea
                  value={judgeFeedback}
                  onChange={(e) => setJudgeFeedback(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Rank / Award (Optional)</Label>
                  <Input
                    placeholder="1st Place"
                    value={rankLabel}
                    onChange={(e) => setRankLabel(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Prize Reward (Optional)</Label>
                  <Input
                    placeholder="₹5,000"
                    value={prizeReward}
                    onChange={(e) => setPrizeReward(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-white/10">
                <Button size="sm" variant="secondary" onClick={() => void handleSaveEvaluation(false)}>
                  Save Score Only
                </Button>
                <Button size="sm" onClick={() => void handleSaveEvaluation(true)}>
                  Save & Publish Winner
                </Button>
              </div>
            </div>
          );
        })()}
      </Dialog>

      {/* Manage Tokens Dialog */}
      <Dialog
        open={Boolean(tokenTarget)}
        onClose={() => setTokenTarget(null)}
        title={tokenTarget ? `Manage Tokens — ${tokenTarget.fullName}` : 'Manage Tokens'}
        description={tokenTarget ? `${tokenTarget.email} · Current Balance: ${Number(tokenTarget.tokenBalance || 0)} tokens (₹${Number(tokenTarget.tokenBalance || 0)})` : ''}
      >
        {tokenTarget && (
          <form onSubmit={handleAdjustTokens} className="space-y-4">
            <div className="flex items-center gap-1 p-1 bg-[#090C10] rounded-lg border border-white/10 w-fit">
              <button
                type="button"
                onClick={() => setTokenMode('grant')}
                className={cn(
                  'px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors',
                  tokenMode === 'grant' ? 'bg-[#A3E635] text-[#090C10] font-semibold' : 'text-[#94A0B4] hover:text-white'
                )}
              >
                Give Tokens (+)
              </button>
              <button
                type="button"
                onClick={() => setTokenMode('deduct')}
                className={cn(
                  'px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors',
                  tokenMode === 'deduct' ? 'bg-rose-500 text-white font-semibold' : 'text-[#94A0B4] hover:text-white'
                )}
              >
                Deduct Tokens (-)
              </button>
            </div>
            <div>
              <Label htmlFor="tok-amount">Token Amount (1 Token = ₹1)</Label>
              <Input
                id="tok-amount"
                type="number"
                min={1}
                step={1}
                required
                value={tokenAmount}
                onChange={(e) => setTokenAmount(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="tok-note">Reason / Note (Optional)</Label>
              <Input
                id="tok-note"
                placeholder="e.g., Winner reward, referral bonus, manual top-up"
                value={tokenNote}
                onChange={(e) => setTokenNote(e.target.value)}
              />
            </div>
            <div className="rounded-lg bg-[#090C10] border border-white/10 p-3 text-xs text-[#94A0B4] flex justify-between">
              <span>Preview new balance</span>
              <span className="font-mono text-[#A3E635] font-semibold">
                {Math.max(
                  0,
                  tokenMode === 'grant'
                    ? Number(tokenTarget.tokenBalance || 0) + (Math.floor(Number(tokenAmount)) || 0)
                    : Number(tokenTarget.tokenBalance || 0) - (Math.floor(Number(tokenAmount)) || 0)
                )}{' '}
                tokens
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setTokenTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={tokenBusy}>
                {tokenBusy
                  ? 'Updating...'
                  : tokenMode === 'grant'
                  ? `Give ${Math.floor(Number(tokenAmount)) || 0} Tokens`
                  : `Deduct ${Math.floor(Number(tokenAmount)) || 0} Tokens`}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
