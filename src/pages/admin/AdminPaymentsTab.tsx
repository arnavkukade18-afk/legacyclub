import * as React from 'react';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import { Download, ExternalLink, Search } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logAdminAction, sendInAppNotification } from '../../lib/adminOps';
import { exportToCsv } from '../../lib/csvExport';
import { downloadPaymentReceiptPdf } from '../../lib/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { formatDateTime, formatINR, isSafeHttpUrl } from '../../lib/utils';
import type { PaymentRecord, PaymentStatus } from '../../types/db';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Dialog } from '../../components/ui/dialog';
import { Input, Label, Select, Textarea } from '../../components/ui/input';

interface Props {
  payments: PaymentRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminPaymentsTab({ payments, onRefresh }: Props) {
  const { user } = useAuth();
  const { settings } = useSiteData();

  const [statusFilter, setStatusFilter] = React.useState<'all' | PaymentStatus>('all');
  const [search, setSearch] = React.useState('');
  const [selected, setSelected] = React.useState<PaymentRecord | null>(null);
  const [adminNote, setAdminNote] = React.useState('');
  const [refundAmount, setRefundAmount] = React.useState('');
  const [refundReason, setRefundReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');

  const filtered = React.useMemo(() => {
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.utr.toLowerCase().includes(q) ||
          p.paymentRef.toLowerCase().includes(q) ||
          p.participantEmail.toLowerCase().includes(q) ||
          p.participantName.toLowerCase().includes(q) ||
          p.hackathonTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, statusFilter, search]);

  const openActionModal = (payment: PaymentRecord) => {
    setSelected(payment);
    setAdminNote(payment.adminNote || '');
    setRefundAmount(String(payment.refundAmount ?? payment.expectedAmount));
    setRefundReason(payment.refundReason || '');
    setFeedback('');
  };

  const handleDecision = async (decision: 'verified' | 'rejected' | 'refunded') => {
    if (!selected || !user) return;
    setBusy(true);
    setFeedback('');
    try {
      const now = new Date().toISOString();
      const batch = writeBatch(db);

      const paymentUpdates: Partial<PaymentRecord> = {
        status: decision,
        adminNote: adminNote.trim().slice(0, 500),
        updatedAt: now,
      };

      if (decision === 'verified') {
        paymentUpdates.verifiedBy = user.uid;
        paymentUpdates.verifiedAt = now;
        batch.update(doc(db, 'registrations', selected.registrationId), {
          paymentStatus: 'verified',
          registrationStatus: 'confirmed',
          updatedAt: now,
        });
      } else if (decision === 'rejected') {
        batch.update(doc(db, 'registrations', selected.registrationId), {
          paymentStatus: 'rejected',
          registrationStatus: 'pending_payment',
          updatedAt: now,
        });
      } else if (decision === 'refunded') {
        const parsedRefund = Number(refundAmount);
        paymentUpdates.refundAmount =
          Number.isFinite(parsedRefund) && parsedRefund >= 0 ? parsedRefund : selected.expectedAmount;
        paymentUpdates.refundReason = refundReason.trim().slice(0, 500);
        paymentUpdates.refundedAt = now;
        batch.update(doc(db, 'registrations', selected.registrationId), {
          paymentStatus: 'refunded',
          registrationStatus: 'cancelled',
          updatedAt: now,
        });
      }

      batch.update(doc(db, 'payments', selected.id), paymentUpdates);
      await batch.commit();

      await sendInAppNotification({
        userId: selected.userId,
        title:
          decision === 'verified'
            ? `Payment Verified — ${selected.hackathonTitle}`
            : decision === 'rejected'
            ? `Payment Rejected — ${selected.hackathonTitle}`
            : `Refund Recorded — ${selected.hackathonTitle}`,
        message:
          decision === 'verified'
            ? `Your UTR ${selected.utr} for ${formatINR(selected.expectedAmount)} has been manually verified. Your registration is confirmed.`
            : decision === 'rejected'
            ? `Your UTR ${selected.utr} could not be verified. Reason: ${adminNote.trim() || 'Check statement and resubmit.'}`
            : `A refund of ${formatINR(paymentUpdates.refundAmount || 0)} has been recorded. Reason: ${refundReason.trim() || 'Admin refund'}.`,
        type: `payment_${decision}`,
      });

      await logAdminAction({
        action: `PAYMENT_${decision.toUpperCase()}`,
        entityType: 'payment',
        entityId: selected.id,
        summary: `Marked payment ${selected.paymentRef} (UTR ${selected.utr}, ${formatINR(selected.expectedAmount)}) as ${decision}.`,
      });

      await onRefresh();
      setSelected(null);
    } catch (err) {
      console.error('Payment decision failed:', err);
      setFeedback('Could not update payment status. Please check permissions and retry.');
    } finally {
      setBusy(false);
    }
  };

  const handleReleaseUtr = async (payment: PaymentRecord) => {
    if (!user) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        adminNote: `${payment.adminNote ? payment.adminNote + ' · ' : ''}UTR noted for review`,
        updatedAt: new Date().toISOString(),
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const verifiedTotal = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.expectedAmount) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Payments to verify</h2>
          <p className="text-sm text-[#94A0B4] mt-1">
            Manual bank/FamPay statement verification. {pendingCount} pending · Verified revenue:{' '}
            <span className="font-mono text-white">{formatINR(verifiedTotal)}</span>
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            exportToCsv(
              'legacy-club-payments.csv',
              filtered.map((p) => ({
                paymentId: p.id,
                registrationId: p.registrationId,
                hackathon: p.hackathonTitle,
                participant: p.participantName,
                email: p.participantEmail,
                amountINR: p.expectedAmount,
                utr: p.utr,
                paymentRef: p.paymentRef,
                status: p.status,
                submittedAt: p.submittedAt,
                verifiedAt: p.verifiedAt || '',
                adminNote: p.adminNote || '',
              }))
            )
          }
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B7689] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <Input
            placeholder="Search by 12-digit UTR, ref, participant, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
          className="sm:w-48"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="refunded">Refunded</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-[#94A0B4]">
          No payment records match the current filter.
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/10">
              <tr>
                <th className="py-3.5 px-4 font-medium">Participant</th>
                <th className="py-3.5 px-4 font-medium">Hackathon</th>
                <th className="py-3.5 px-4 font-medium">Amount</th>
                <th className="py-3.5 px-4 font-medium">UTR / Ref</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((p) => (
                <tr key={p.id} className="bg-[#090C10]">
                  <td className="py-3.5 px-4">
                    <div className="text-white font-medium">{p.participantName}</div>
                    <div className="text-xs text-[#6B7689]">{p.participantEmail}</div>
                  </td>
                  <td className="py-3.5 px-4 text-[#94A0B4]">
                    <div>{p.hackathonTitle}</div>
                    <div className="text-xs text-[#6B7689]">{formatDateTime(p.submittedAt)}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                    {formatINR(p.expectedAmount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-mono text-white">{p.utr}</div>
                    <div className="font-mono text-xs text-[#6B7689]">{p.paymentRef}</div>
                  </td>
                  <td className="py-3.5 px-4 capitalize text-[#E2E8F0] whitespace-nowrap">
                    {p.status}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                    <Button size="sm" variant="secondary" onClick={() => openActionModal(p)}>
                      Review
                    </Button>
                    {p.status === 'verified' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadPaymentReceiptPdf(p, settings)}
                      >
                        Receipt
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Verify Payment — ${selected.paymentRef}` : 'Verify Payment'}
        description="Compare this 12-digit UTR against your bank or FamPay statement before approving."
      >
        {selected && (
          <div className="space-y-4 text-sm">
            {feedback && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-rose-200">
                {feedback}
              </div>
            )}
            <dl className="grid grid-cols-2 gap-3 bg-[#090C10] rounded-lg p-4 border border-white/10">
              <div>
                <dt className="text-xs text-[#6B7689]">Participant</dt>
                <dd className="text-white">{selected.participantName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Expected Amount</dt>
                <dd className="font-mono text-white font-semibold">{formatINR(selected.expectedAmount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">12-Digit UTR</dt>
                <dd className="font-mono text-[#A3E635]">{selected.utr}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Current Status</dt>
                <dd className="capitalize text-white">{selected.status}</dd>
              </div>
            </dl>

            {selected.screenshotUrl && isSafeHttpUrl(selected.screenshotUrl) && (
              <a
                href={selected.screenshotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#A3E635] underline underline-offset-4"
              >
                Open Attached Payment Screenshot
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}

            <div>
              <Label htmlFor="adm-pay-note">Internal Verification Note / Rejection Reason</Label>
              <Textarea
                id="adm-pay-note"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Confirmed in FamPay statement on..."
                className="min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <div>
                <Label htmlFor="adm-ref-amt">Refund Amount (INR)</Label>
                <Input
                  id="adm-ref-amt"
                  type="number"
                  min={0}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="adm-ref-reason">Refund Reason</Label>
                <Input
                  id="adm-ref-reason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Duplicate payment..."
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-white/10">
              <div className="flex gap-2">
                <Button size="sm" disabled={busy} onClick={() => void handleDecision('verified')}>
                  Approve Payment
                </Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleDecision('rejected')}>
                  Reject
                </Button>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => void handleDecision('refunded')}>
                  Record Refund
                </Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void handleReleaseUtr(selected)}>
                  Flag Note
                </Button>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
