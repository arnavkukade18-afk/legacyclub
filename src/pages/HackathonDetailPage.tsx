import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CalendarPlus,
  Check,
  Coins,
  Copy,
  Trophy,
  Users,
} from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { cn, formatDate, formatINR, generatePaymentRef } from '../lib/utils';
import { downloadHackathonIcs } from '../lib/calendar';
import { getSavedHackathons, toggleSavedHackathon } from '../lib/localPrefs';
import type { RegistrationRecord } from '../types/db';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Countdown } from '../components/Countdown';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';

export function HackathonDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { hackathons, winners, settings } = useSiteData();
  const { user, profile, refreshProfile } = useAuth();

  const [existingReg, setExistingReg] = React.useState<RegistrationRecord | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [savedIds, setSavedIds] = React.useState<string[]>(() => getSavedHackathons());
  const [copiedLink, setCopiedLink] = React.useState(false);

  const hackathon = hackathons.find((h) => h.slug === slug);
  const eventWinners = React.useMemo(
    () => (hackathon ? winners.filter((w) => w.hackathonId === hackathon.id) : []),
    [winners, hackathon]
  );

  React.useEffect(() => {
    if (!user || !hackathon) {
      setExistingReg(null);
      return;
    }
    let active = true;
    const check = async () => {
      try {
        const q = query(
          collection(db, 'registrations'),
          where('userId', '==', user.uid),
          where('hackathonId', '==', hackathon.id),
          limit(1)
        );
        const snap = await getDocs(q);
        if (active) {
          setExistingReg(
            snap.empty
              ? null
              : ({ id: snap.docs[0].id, ...snap.docs[0].data() } as RegistrationRecord)
          );
        }
      } catch {
        // Ignore if not yet permitted
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, [user, hackathon]);

  if (!hackathon) {
    return (
      <div className="max-w-[820px] mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="text-3xl font-semibold text-white">Hackathon not found</h1>
        <p className="mt-3 text-[#94A0B4]">
          This event listing may have been moved or removed.
        </p>
        <Link to="/hackathons" className="inline-block mt-6">
          <Button variant="secondary">Back to Directory</Button>
        </Link>
      </div>
    );
  }

  const handleRegister = async () => {
    setError('');
    if (!user) {
      navigate(`/auth?next=${encodeURIComponent(`/hackathons/${hackathon.slug}`)}`);
      return;
    }
    if (profile && !profile.profileComplete) {
      navigate(`/dashboard?tab=profile&next=${encodeURIComponent(`/hackathons/${hackathon.slug}`)}`);
      return;
    }
    if (existingReg) {
      if (existingReg.expectedFee > 0 && existingReg.paymentStatus !== 'verified') {
        navigate(`/payments/${existingReg.id}`);
      } else {
        navigate('/dashboard');
      }
      return;
    }

    setBusy(true);
    try {
      // Retrieve live authoritative fee from Firestore before creating registration.
      const hkSnap = await getDoc(doc(db, 'hackathons', hackathon.id));
      if (!hkSnap.exists()) {
        setError('This hackathon has not yet been published to the live database. Ask an admin to initialize platform data in the Admin Panel.');
        setBusy(false);
        return;
      }

      const authoritativeFee = Number(hkSnap.data().entryFee ?? hackathon.entryFee);
      const isFree = authoritativeFee <= 0;
      const regId = `reg_${hackathon.id}_${user.uid.slice(0, 12)}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const now = new Date().toISOString();
      const paymentRef = generatePaymentRef(hackathon.tier);

      const newReg: RegistrationRecord = {
        id: regId,
        userId: user.uid,
        participantName: profile?.fullName || user.displayName || 'Builder',
        participantEmail: user.email || '',
        hackathonId: hackathon.id,
        hackathonSlug: hackathon.slug,
        hackathonTitle: hackathon.title,
        tier: hackathon.tier,
        type: hackathon.type,
        expectedFee: authoritativeFee,
        paymentRef,
        paymentStatus: isFree ? 'not_required' : 'pending',
        registrationStatus: isFree ? 'confirmed' : 'pending_payment',
        createdAt: now,
        updatedAt: now,
      };

      const { id: _id, ...payload } = newReg;
      await setDoc(doc(db, 'registrations', regId), payload);
      setExistingReg(newReg);

      if (isFree) {
        navigate('/dashboard');
      } else {
        navigate(`/payments/${regId}`);
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not complete registration. Please ensure your profile is complete and verified.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterWithTokens = async () => {
    setError('');
    if (!user) {
      navigate(`/auth?next=${encodeURIComponent(`/hackathons/${hackathon.slug}`)}`);
      return;
    }

    setBusy(true);
    try {
      const regId = `reg_${hackathon.id}_${user.uid.slice(0, 12)}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const txId = `tx_reg_${regId}`;
      const now = new Date().toISOString();
      const paymentRef = generatePaymentRef(hackathon.tier);
      let confirmedReg: RegistrationRecord | null = null;
      let paidFee = 0;
      let remainingBal = 0;

      await runTransaction(db, async (tx) => {
        const hkRef = doc(db, 'hackathons', hackathon.id);
        const profRef = doc(db, 'profiles', user.uid);
        const regRef = doc(db, 'registrations', regId);
        const txRef = doc(db, 'token_transactions', txId);

        const [hkSnap, profSnap, regSnap] = await Promise.all([
          tx.get(hkRef),
          tx.get(profRef),
          tx.get(regRef),
        ]);

        if (!hkSnap.exists()) {
          throw new Error('This hackathon has not yet been published to the live database.');
        }
        const rawFee = Number(hkSnap.data().entryFee ?? 0);
        const fee = Math.max(0, rawFee);
        if (fee <= 0) {
          throw new Error('This hackathon is free — use the standard register button.');
        }
        if (!profSnap.exists()) {
          throw new Error('Your account profile is still initializing. Please try again in a moment.');
        }
        const profData = profSnap.data();
        const currentBal = Number(profData.tokenBalance ?? 0);
        if (!Number.isFinite(currentBal) || currentBal < fee) {
          throw new Error(
            `Insufficient tokens. You have ${currentBal} ${currentBal === 1 ? 'token' : 'tokens'}, but this hackathon requires ${fee} ${fee === 1 ? 'token' : 'tokens'}.`
          );
        }

        const participantName = String(profData.fullName || user.displayName || user.email?.split('@')[0] || 'Builder');
        const participantEmail = String(profData.email || user.email || '');
        const nextBal = currentBal - fee;
        paidFee = fee;
        remainingBal = nextBal;

        if (regSnap.exists()) {
          const existingData = regSnap.data() as RegistrationRecord;
          if (existingData.registrationStatus === 'confirmed') {
            throw new Error('You are already registered and confirmed for this hackathon.');
          }
          if (existingData.paymentStatus !== 'pending' && existingData.paymentStatus !== 'rejected') {
            throw new Error('Your registration already has a pending payment under review.');
          }
          tx.update(regRef, {
            paymentStatus: 'verified',
            paymentMethod: 'tokens',
            tokensSpent: fee,
            registrationStatus: 'confirmed',
            updatedAt: now,
          });
          confirmedReg = {
            ...existingData,
            id: regId,
            paymentStatus: 'verified',
            paymentMethod: 'tokens',
            tokensSpent: fee,
            registrationStatus: 'confirmed',
            updatedAt: now,
          };
        } else {
          const payload: Omit<RegistrationRecord, 'id'> = {
            userId: user.uid,
            participantName,
            participantEmail,
            hackathonId: hackathon.id,
            hackathonSlug: hackathon.slug,
            hackathonTitle: hackathon.title,
            tier: hackathon.tier,
            type: hackathon.type,
            expectedFee: fee,
            paymentRef,
            paymentStatus: 'verified',
            paymentMethod: 'tokens',
            tokensSpent: fee,
            registrationStatus: 'confirmed',
            createdAt: now,
            updatedAt: now,
          };
          tx.set(regRef, payload);
          confirmedReg = { id: regId, ...payload };
        }

        tx.set(txRef, {
          id: txId,
          userId: user.uid,
          participantName,
          participantEmail,
          type: 'spend',
          amount: fee,
          balanceAfter: nextBal,
          registrationId: regId,
          hackathonId: hackathon.id,
          hackathonTitle: hackathon.title,
          note: `Entry fee for ${hackathon.title} (1 Token = ₹1)`,
          createdBy: user.uid,
          createdAt: now,
        });

        tx.update(profRef, {
          tokenBalance: nextBal,
          lastTokenTxId: txId,
          updatedAt: now,
        });
      });

      if (confirmedReg) setExistingReg(confirmedReg);
      await refreshProfile();
      navigate('/dashboard', {
        state: {
          tokenJoinMessage: `You're in! Paid ${paidFee} ${paidFee === 1 ? 'token' : 'tokens'} for ${hackathon.title}. Remaining balance: ${remainingBal} ${remainingBal === 1 ? 'token' : 'tokens'}.`,
        },
      });
    } catch (err) {
      console.error('Token registration error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setError('Could not redeem tokens right now. Make sure your account has enough tokens and try again.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not redeem tokens for registration. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <Link
        to="/hackathons"
        className="inline-flex items-center gap-2 text-sm text-[#94A0B4] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        All Hackathons
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch mb-14">
        <div
          className={cn(
            'flex flex-col justify-between gap-6',
            isCustomImageUrl(hackathon.bannerImage) ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl'
          )}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-4">
              <span>{hackathon.tier} Tier</span>
              <span aria-hidden="true">·</span>
              <span>{hackathon.type} Format</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#E2E8F0]">{hackathon.status}</span>
              {hackathon.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A3E635]">Demo Listing</span>
                </>
              )}
            </div>
            <h1 className="text-3xl sm:text-5xl font-semibold text-white leading-tight">
              {hackathon.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
              {hackathon.fullDescription}
            </p>
          </div>

          <div className="space-y-3">
            {error && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 text-sm text-rose-200">
                {error}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {hackathon.entryFee > 0 &&
              user &&
              (!existingReg ||
                existingReg.paymentStatus === 'pending' ||
                existingReg.paymentStatus === 'rejected') &&
              Number(profile?.tokenBalance || 0) >= hackathon.entryFee ? (
                <>
                  <Button size="lg" disabled={busy} onClick={handleRegisterWithTokens}>
                    <Coins className="w-4 h-4" aria-hidden="true" />
                    {busy ? 'Processing...' : `Join with ${hackathon.entryFee} Tokens`}
                  </Button>
                  <Button variant="secondary" size="lg" disabled={busy} onClick={handleRegister}>
                    {existingReg ? 'Continue to UPI Payment' : `Pay via UPI (${formatINR(hackathon.entryFee)})`}
                  </Button>
                </>
              ) : (
                <Button size="lg" disabled={busy} onClick={handleRegister}>
                  {busy
                    ? 'Preparing Registration...'
                    : existingReg
                    ? existingReg.registrationStatus === 'confirmed'
                      ? 'Open in Dashboard'
                      : 'Continue to UPI Payment'
                    : hackathon.entryFee > 0
                    ? `Register (${formatINR(hackathon.entryFee)} / ${hackathon.entryFee} Tokens)`
                    : 'Register (Free)'}
                </Button>
              )}
              <Link to={hackathon.tier === 'Beginner' ? '/guide' : '/hacks'}>
                <Button variant="outline" size="lg">
                  {hackathon.tier === 'Beginner' ? 'Read Beginner Guide' : 'Read Builder Hacks'}
                </Button>
              </Link>
            </div>
            {user && hackathon.entryFee > 0 && (!existingReg || existingReg.registrationStatus !== 'confirmed') && (
              <p className="text-xs text-[#94A0B4]">
                Your token balance:{' '}
                <span className="font-mono text-[#A3E635] font-semibold">
                  {Number(profile?.tokenBalance || 0)} tokens
                </span>{' '}
                (1 ₹ = 1 Token)
                {Number(profile?.tokenBalance || 0) >= hackathon.entryFee
                  ? ` · ${Number(profile?.tokenBalance || 0) - hackathon.entryFee} ${
                      Number(profile?.tokenBalance || 0) - hackathon.entryFee === 1 ? 'token' : 'tokens'
                    } remaining after registration.`
                  : ` · Need ${hackathon.entryFee - Number(profile?.tokenBalance || 0)} more tokens to join with tokens.`}
              </p>
            )}
            {existingReg && (
              <p className="text-xs text-[#A3E635]">
                Existing registration: {existingReg.paymentRef} · Status:{' '}
                {existingReg.paymentMethod === 'tokens'
                  ? `Confirmed (${existingReg.tokensSpent} Tokens)`
                  : existingReg.paymentStatus}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSavedIds(toggleSavedHackathon(hackathon.id))}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  savedIds.includes(hackathon.id)
                    ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                    : 'border-white/10 bg-[#0E1218] text-[#94A0B4] hover:text-white'
                )}
              >
                <Bookmark
                  className={cn('w-3.5 h-3.5', savedIds.includes(hackathon.id) && 'fill-current')}
                  aria-hidden="true"
                />
                {savedIds.includes(hackathon.id) ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => downloadHackathonIcs(hackathon, settings.brandName)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E1218] px-3 py-1.5 text-xs font-medium text-[#94A0B4] hover:text-white transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Add to Calendar (.ics)
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(window.location.href);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E1218] px-3 py-1.5 text-xs font-medium text-[#94A0B4] hover:text-white transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#A3E635]" aria-hidden="true" />
                    <span className="text-[#A3E635]">Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Share Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {isCustomImageUrl(hackathon.bannerImage) && (
          <div className="lg:col-span-5">
            <MediaFrame
              src={hackathon.bannerImage}
              alt={hackathon.title}
              aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[240px]"
              className="border border-white/10"
            />
          </div>
        )}
      </div>

      {/* Metadata Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 p-6 rounded-xl bg-[#0E1218] border border-white/10 mb-14">
        <div>
          <div className="text-xs text-[#6B7689] mb-1">Entry Fee</div>
          <div className="font-mono tabular-nums text-xl font-medium text-white">
            {hackathon.entryFee > 0
              ? `${formatINR(hackathon.entryFee)} · ${hackathon.entryFee} Tokens`
              : 'Free'}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7689] mb-1 inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            Prize Pool
          </div>
          <div className="font-mono tabular-nums text-xl font-medium text-white">
            {formatINR(hackathon.prizePool)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7689] mb-1 inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Registration Deadline
          </div>
          <div className="font-mono tabular-nums text-lg text-white">
            {formatDate(hackathon.registrationDeadline)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7689] mb-1 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            Team & Cap
          </div>
          <div className="text-sm font-medium text-white mt-1">
            {hackathon.teamSizeLabel} · {hackathon.maxParticipants} max
          </div>
        </div>
      </div>

      {/* Live Countdown */}
      {(() => {
        const regMs = new Date(hackathon.registrationDeadline).getTime();
        const subMs = new Date(hackathon.submissionDeadline).getTime();
        const now = Date.now();
        const showReg = Number.isFinite(regMs) && regMs > now;
        const target = showReg
          ? hackathon.registrationDeadline
          : Number.isFinite(subMs) && subMs > now
          ? hackathon.submissionDeadline
          : '';
        if (!target) return null;
        return (
          <Card className="p-5 sm:p-6 mb-14 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="text-xs font-semibold tracking-wider text-[#A3E635] uppercase">
                Live Countdown
              </div>
              <p className="text-sm text-[#94A0B4] mt-1">
                {showReg
                  ? 'Time remaining before registration closes.'
                  : 'Time remaining before final submissions close.'}
              </p>
            </div>
            <Countdown
              targetDate={target}
              label={showReg ? 'Registration closes in' : 'Submissions close in'}
              className="w-full sm:w-auto sm:min-w-[280px]"
            />
          </Card>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-12">
          {eventWinners.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold text-white mb-4">Published winners</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {eventWinners.map((w) => (
                  <Card key={w.id} className="p-5 border-[#A3E635]/35">
                    <div className="text-xs text-[#A3E635]">{w.rankLabel}</div>
                    <div className="mt-1 text-lg font-semibold text-white">{w.projectTitle}</div>
                    <div className="text-sm text-[#94A0B4]">{w.participantName}</div>
                    {w.prizeReward && (
                      <div className="mt-2 font-mono text-sm text-white">{w.prizeReward}</div>
                    )}
                  </Card>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-2xl font-semibold text-white mb-4">What to expect</h2>
            <ul className="space-y-3">
              {hackathon.highlights.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm sm:text-base text-[#94A0B4]">
                  <Check className="w-4 h-4 text-[#A3E635] shrink-0 mt-1" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-white mb-4">Prizes</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {hackathon.prizes.map((prize) => (
                <Card key={prize.place} className="p-5">
                  <div className="text-xs text-[#6B7689]">{prize.place}</div>
                  <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-white">
                    {prize.reward}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#94A0B4]">{prize.details}</p>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-white mb-4">Judging criteria</h2>
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-4 font-medium">Criterion</th>
                    <th className="py-3.5 px-4 font-medium">Description</th>
                    <th className="py-3.5 px-4 font-medium text-right whitespace-nowrap">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {hackathon.judgingCriteria.map((c) => (
                    <tr key={c.id} className="bg-[#090C10]">
                      <td className="py-3.5 px-4 font-medium text-white whitespace-nowrap">{c.name}</td>
                      <td className="py-3.5 px-4 text-[#94A0B4]">{c.description}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white whitespace-nowrap">
                        {c.weightPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Schedule</h2>
            <ul className="space-y-4">
              {hackathon.schedule.map((row) => (
                <li key={row.label} className="pb-3 border-b border-white/10 last:border-b-0 last:pb-0">
                  <div className="text-sm font-medium text-white">{row.label}</div>
                  <div className="mt-0.5 text-xs font-mono tabular-nums text-[#94A0B4]">
                    {row.time}
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-white mb-3">Submission fields</h2>
            <ul className="space-y-2 text-sm text-[#94A0B4]">
              {hackathon.requiredSubmissionFields.map((field) => (
                <li key={field} className="flex items-start gap-2">
                  <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                  <span>{field}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-white mb-3">Eligibility</h2>
            <ul className="space-y-2 text-sm text-[#94A0B4]">
              {hackathon.eligibility.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
