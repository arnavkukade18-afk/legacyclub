import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { buildHackathonUpiUri, formatINR } from '../lib/utils';
import { downloadPaymentReceiptPdf } from '../lib/pdfGenerator';
import type { PaymentRecord, RegistrationRecord } from '../types/db';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input, Label } from '../components/ui/input';

export function PaymentPage() {
  const { registrationId } = useParams();
  const { user, profile, authReady, isAdmin, refreshProfile } = useAuth();
  const { settings } = useSiteData();

  const [registration, setRegistration] = React.useState<RegistrationRecord | null>(null);
  const [latestPayment, setLatestPayment] = React.useState<PaymentRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');

  const [qrDataUrl, setQrDataUrl] = React.useState('');
  const [copied, setCopied] = React.useState(false);

  const [utr, setUtr] = React.useState('');
  const [screenshotFile, setScreenshotFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  const [submitSuccess, setSubmitSuccess] = React.useState('');

  const loadPaymentData = React.useCallback(async () => {
    if (!registrationId || !user) return;
    setLoading(true);
    setLoadError('');
    try {
      const regSnap = await getDoc(doc(db, 'registrations', registrationId));
      if (!regSnap.exists()) {
        setLoadError('Registration record not found.');
        setLoading(false);
        return;
      }
      const reg = { id: regSnap.id, ...regSnap.data() } as RegistrationRecord;
      if (reg.userId !== user.uid && !isAdmin) {
        setLoadError('You do not have permission to view this payment record.');
        setLoading(false);
        return;
      }
      setRegistration(reg);

      const pQuery = query(
        collection(db, 'payments'),
        where('registrationId', '==', registrationId),
        where('userId', '==', reg.userId),
        limit(5)
      );
      const pSnap = await getDocs(pQuery);
      if (!pSnap.empty) {
        const list = pSnap.docs
          .map((d) => ({ id: d.id, ...d.data() } as PaymentRecord))
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
        setLatestPayment(list[0]);
      } else {
        setLatestPayment(null);
      }
    } catch (err) {
      console.error('Failed to load payment info:', err);
      setLoadError('Unable to load payment details. Please sign in and try again.');
    } finally {
      setLoading(false);
    }
  }, [registrationId, user, isAdmin]);

  React.useEffect(() => {
    if (authReady && user) {
      void loadPaymentData();
    } else if (authReady && !user) {
      setLoading(false);
    }
  }, [authReady, user, loadPaymentData]);

  // Dynamic UPI URI built strictly from latest Settings + authoritative DB expectedFee + unique paymentRef
  const upiUri = React.useMemo(() => {
    if (!registration) return '';
    return buildHackathonUpiUri({
      payeeUpiId: settings.payeeUpiId,
      payeeName: settings.payeeName,
      amount: registration.expectedFee,
      currency: settings.currency,
      paymentRef: registration.paymentRef,
    });
  }, [registration, settings.payeeUpiId, settings.payeeName, settings.currency]);

  React.useEffect(() => {
    if (!upiUri || !registration || registration.expectedFee <= 0) return;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 300,
      margin: 2,
      color: { dark: '#090C10', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [upiUri, registration]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.payeeUpiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registration || !user) return;
    setSubmitError('');
    setSubmitSuccess('');

    const cleanUtr = utr.trim();
    if (!/^[0-9]{12}$/.test(cleanUtr)) {
      setSubmitError('Please enter an exact 12-digit numeric UTR / UPI reference number.');
      return;
    }

    if (screenshotFile) {
      if (!screenshotFile.type.startsWith('image/')) {
        setSubmitError('Screenshot must be an image file (PNG, JPG, or WebP).');
        return;
      }
      if (screenshotFile.size > 4 * 1024 * 1024) {
        setSubmitError('Screenshot must be under 4 MB.');
        return;
      }
    }

    setSubmitting(true);
    try {
      // Pre-check duplicate UTR claim
      const claimRef = doc(db, 'utr_claims', cleanUtr);
      const claimSnap = await getDoc(claimRef);
      if (claimSnap.exists()) {
        setSubmitError(
          'This 12-digit UTR has already been submitted. Duplicate UTR entries are rejected automatically.'
        );
        setSubmitting(false);
        return;
      }

      const paymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let screenshotUrl = '';

      if (screenshotFile) {
        try {
          const storageRef = ref(
            storage,
            `payment_screenshots/${user.uid}/${paymentId}_${screenshotFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
          );
          await uploadBytes(storageRef, screenshotFile);
          screenshotUrl = await getDownloadURL(storageRef);
        } catch (uploadErr) {
          console.warn('Screenshot upload skipped/failed:', uploadErr);
          // Do not block valid UTR submission if Storage CORS/bucket rules require manual setup
          screenshotUrl = '';
        }
      }

      const now = new Date().toISOString();
      const paymentPayload: Omit<PaymentRecord, 'id'> = {
        registrationId: registration.id,
        userId: user.uid,
        hackathonId: registration.hackathonId,
        hackathonTitle: registration.hackathonTitle,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        tier: registration.tier,
        expectedAmount: registration.expectedFee,
        utr: cleanUtr,
        paymentRef: registration.paymentRef,
        payeeUpiId: settings.payeeUpiId,
        screenshotUrl,
        status: 'pending',
        adminNote: '',
        submittedAt: now,
        updatedAt: now,
      };

      // Atomic batch: create payment + lock unique UTR claim + mark registration submitted
      const batch = writeBatch(db);
      batch.set(claimRef, {
        utr: cleanUtr,
        userId: user.uid,
        paymentId,
        registrationId: registration.id,
        createdAt: now,
      });
      batch.set(doc(db, 'payments', paymentId), paymentPayload);
      batch.update(doc(db, 'registrations', registration.id), {
        paymentStatus: 'submitted',
        updatedAt: now,
      });
      await batch.commit();

      setLatestPayment({ id: paymentId, ...paymentPayload });
      setRegistration({ ...registration, paymentStatus: 'submitted', updatedAt: now });
      setUtr('');
      setScreenshotFile(null);
      setSubmitSuccess(
        'UTR submitted successfully for manual verification. Access will unlock after an administrator confirms receipt against bank/FamPay statements.'
      );
    } catch (err) {
      console.error('Payment submission error:', err);
      setSubmitError(
        'Could not submit payment. Verify your 12-digit UTR has not been used before and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayWithTokens = async () => {
    if (!registration || !user) return;
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const txId = `tx_reg_${registration.id}`;
      const now = new Date().toISOString();
      let paidFee = 0;
      let remainingBal = 0;
      await runTransaction(db, async (tx) => {
        const regRef = doc(db, 'registrations', registration.id);
        const profRef = doc(db, 'profiles', user.uid);
        const txRef = doc(db, 'token_transactions', txId);

        const [regSnap, profSnap] = await Promise.all([tx.get(regRef), tx.get(profRef)]);
        if (!regSnap.exists()) throw new Error('Registration not found.');
        if (!profSnap.exists()) throw new Error('Profile not found.');

        const regData = regSnap.data() as RegistrationRecord;
        const fee = Number(regData.expectedFee);
        if (fee <= 0) throw new Error('No fee required for this registration.');
        if (regData.paymentStatus !== 'pending' && regData.paymentStatus !== 'rejected') {
          throw new Error('This registration is already paid or under review.');
        }

        const currentBal = Number(profSnap.data().tokenBalance ?? 0);
        if (!Number.isFinite(currentBal) || currentBal < fee) {
          throw new Error(`Insufficient tokens (${currentBal} available, ${fee} required).`);
        }

        const nextBal = currentBal - fee;
        paidFee = fee;
        remainingBal = nextBal;

        tx.set(txRef, {
          id: txId,
          userId: user.uid,
          participantName: regData.participantName,
          participantEmail: regData.participantEmail,
          type: 'spend',
          amount: fee,
          balanceAfter: nextBal,
          registrationId: registration.id,
          hackathonId: regData.hackathonId,
          hackathonTitle: regData.hackathonTitle,
          note: `Paid entry fee for ${regData.hackathonTitle} (1 Token = ₹1)`,
          createdBy: user.uid,
          createdAt: now,
        });

        tx.update(regRef, {
          paymentStatus: 'verified',
          paymentMethod: 'tokens',
          tokensSpent: fee,
          registrationStatus: 'confirmed',
          updatedAt: now,
        });

        tx.update(profRef, {
          tokenBalance: nextBal,
          lastTokenTxId: txId,
          updatedAt: now,
        });
      });

      setRegistration({
        ...registration,
        paymentStatus: 'verified',
        paymentMethod: 'tokens',
        tokensSpent: paidFee || registration.expectedFee,
        registrationStatus: 'confirmed',
        updatedAt: now,
      });
      await refreshProfile();
      setSubmitSuccess(
        `Paid ${paidFee} ${paidFee === 1 ? 'token' : 'tokens'} successfully! You're confirmed with ${remainingBal} ${remainingBal === 1 ? 'token' : 'tokens'} remaining.`
      );
    } catch (err) {
      console.error('Token payment error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setSubmitError('Could not redeem tokens right now. Please verify your balance and try again.');
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Could not complete token payment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="max-w-[900px] mx-auto px-5 py-24 text-center text-[#94A0B4]">
        Loading payment checkout...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[600px] mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="text-3xl font-semibold text-white">Sign in required</h1>
        <p className="text-[#94A0B4]">Sign in to access your registration payment QR and UTR submission form.</p>
        <Link to={`/auth?next=${encodeURIComponent(`/payments/${registrationId || ''}`)}`}>
          <Button>Sign In</Button>
        </Link>
      </div>
    );
  }

  if (loadError || !registration) {
    return (
      <div className="max-w-[600px] mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-white">{loadError || 'Registration unavailable'}</h1>
        <Link to="/dashboard">
          <Button variant="secondary">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const canSubmitUtr =
    registration.expectedFee > 0 &&
    (registration.paymentStatus === 'pending' || registration.paymentStatus === 'rejected');

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-[#94A0B4] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Dashboard
      </Link>

      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-semibold text-white">
          Dynamic UPI Payment
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#94A0B4]">
          Scan the unique QR code generated strictly for your registration, complete the transfer, and submit your 12-digit UTR for manual verification.
        </p>
      </div>

      {/* Status Notice Banner */}
      {latestPayment && (
        <div
          className={`mb-8 rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            latestPayment.status === 'verified'
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-100'
              : latestPayment.status === 'rejected'
              ? 'bg-rose-500/10 border-rose-400/30 text-rose-100'
              : latestPayment.status === 'refunded'
              ? 'bg-sky-500/10 border-sky-400/30 text-sky-100'
              : 'bg-amber-500/10 border-amber-400/30 text-amber-100'
          }`}
        >
          <div className="space-y-1 text-sm">
            <div className="font-semibold capitalize">
              Payment Status: {latestPayment.status}
            </div>
            <div>
              Submitted UTR: <span className="font-mono">{latestPayment.utr}</span> · Ref:{' '}
              <span className="font-mono">{latestPayment.paymentRef}</span>
            </div>
            {latestPayment.adminNote && (
              <div className="text-xs opacity-90">Reviewer Note: {latestPayment.adminNote}</div>
            )}
          </div>
          {latestPayment.status === 'verified' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => downloadPaymentReceiptPdf(latestPayment, settings)}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Receipt PDF
            </Button>
          )}
        </div>
      )}

      {submitSuccess && (
        <div className="mb-8 rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4 text-sm text-emerald-100">
          {submitSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Dynamic QR Card */}
        <Card className="lg:col-span-5 p-6 sm:p-8 text-center space-y-5">
          <div>
            <div className="text-xs text-[#A3E635] mb-1">Exact Amount Payable</div>
            <div className="font-mono tabular-nums text-4xl font-semibold text-white">
              {formatINR(registration.expectedFee)}
            </div>
          </div>

          <div className="mx-auto w-[250px] h-[250px] rounded-xl bg-white p-3 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Dynamic UPI QR for ${registration.hackathonTitle} (${registration.paymentRef})`}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-600">Generating dynamic QR...</span>
            )}
          </div>

          <dl className="text-left space-y-2.5 text-sm border-t border-white/10 pt-4">
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7689]">Payee Name</dt>
              <dd className="text-white font-medium">{settings.payeeName}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7689]">Payee UPI ID</dt>
              <dd className="font-mono text-white break-all">{settings.payeeUpiId}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7689]">Payment Ref</dt>
              <dd className="font-mono text-[#A3E635] break-all">{registration.paymentRef}</dd>
            </div>
          </dl>

          <div className="space-y-2.5">
            <Button variant="outline" size="sm" className="w-full" onClick={handleCopyUpi}>
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                  UPI ID Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  Copy UPI ID
                </>
              )}
            </Button>
            <a href={upiUri} className="block w-full">
              <Button className="w-full">
                Pay with UPI App
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Button>
            </a>
          </div>

          <p className="text-[11px] leading-relaxed text-[#6B7689]">
            Opening your UPI app or scanning this QR does NOT automatically confirm payment. Always submit your 12-digit UTR for manual verification.
          </p>
        </Card>

        {/* Right: Summary + Instructions + UTR Form */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Registration summary</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#6B7689]">Hackathon</dt>
                <dd className="text-white font-medium mt-0.5">{registration.hackathonTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Tier</dt>
                <dd className="text-white mt-0.5">{registration.tier}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Participant</dt>
                <dd className="text-white mt-0.5">{registration.participantName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Registration ID</dt>
                <dd className="font-mono text-xs text-[#E2E8F0] mt-1 break-all">{registration.id}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">How to complete payment</h2>
            <ol className="space-y-2 text-sm text-[#94A0B4] list-decimal list-inside">
              <li>Scan the dynamic QR code or tap Pay with UPI App.</li>
              <li>Confirm recipient ({settings.payeeName}) and exact amount ({formatINR(registration.expectedFee)}).</li>
              <li>Complete the payment inside your UPI app.</li>
              <li>Open your transaction details and copy the 12-digit UTR / reference number.</li>
              <li>Enter the 12-digit UTR below (and attach an optional screenshot).</li>
              <li>Submit for manual verification by Legacy Club admins.</li>
            </ol>
          </Card>

          {canSubmitUtr && (
            <Card className="p-5 border-[#A3E635]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                <div className="font-medium text-white inline-flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                  Pay with Legacy Tokens (1 ₹ = 1 Token)
                </div>
                <p className="text-xs text-[#94A0B4]">
                  Your balance:{' '}
                  <span className="font-mono text-[#A3E635] font-semibold">
                    {Number(profile?.tokenBalance || 0)} tokens
                  </span>{' '}
                  · Fee:{' '}
                  <span className="font-mono text-white">{registration.expectedFee} tokens</span>
                  {Number(profile?.tokenBalance || 0) >= registration.expectedFee && (
                    <>
                      {' '}
                      · Remaining after payment:{' '}
                      <span className="font-mono text-white font-semibold">
                        {Number(profile?.tokenBalance || 0) - registration.expectedFee}{' '}
                        {Number(profile?.tokenBalance || 0) - registration.expectedFee === 1 ? 'token' : 'tokens'}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <Button
                size="sm"
                disabled={submitting || Number(profile?.tokenBalance || 0) < registration.expectedFee}
                onClick={handlePayWithTokens}
              >
                {Number(profile?.tokenBalance || 0) >= registration.expectedFee
                  ? `Pay ${registration.expectedFee} Tokens`
                  : 'Insufficient Tokens'}
              </Button>
            </Card>
          )}

          {canSubmitUtr ? (
            <Card className="p-6 space-y-5">
              <div className="flex items-start gap-2.5 text-sm text-amber-200/90">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Duplicate UTR submissions are blocked automatically at the database level.</span>
              </div>

              {submitError && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-sm text-rose-200">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmitPayment} className="space-y-4">
                <div>
                  <Label htmlFor="utr-input">12-Digit UTR / Reference Number</Label>
                  <Input
                    id="utr-input"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="e.g., 436129845710"
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    className="font-mono tracking-wider"
                    required
                  />
                  <p className="mt-1 text-xs text-[#6B7689]">
                    Must be exactly 12 digits ({utr.length}/12).
                  </p>
                </div>

                <div>
                  <Label htmlFor="screenshot-input">Payment Screenshot (Optional, max 4 MB)</Label>
                  <label
                    htmlFor="screenshot-input"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg bg-[#090C10] border border-dashed border-white/20 hover:border-white/35 text-sm text-[#94A0B4] cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {screenshotFile ? screenshotFile.name : 'Choose payment receipt screenshot (PNG/JPG)'}
                    </span>
                  </label>
                  <input
                    id="screenshot-input"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                  />
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? 'Submitting UTR...' : 'Submit Payment for Verification'}
                </Button>
              </form>
            </Card>
          ) : (
            <Card className="p-6 text-sm text-[#94A0B4]">
              {registration.paymentStatus === 'submitted'
                ? 'Your UTR is queued for manual verification against bank/FamPay statements. You will receive an in-app notification once an administrator approves or reviews it.'
                : registration.paymentStatus === 'verified'
                ? 'Payment verified! You now have full access to this hackathon inside your Participant Dashboard.'
                : 'No further UTR submission is required for this registration.'}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
