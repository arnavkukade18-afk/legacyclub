import { jsPDF } from 'jspdf';
import type { CertificateRecord, PaymentRecord, PlatformSettingsRecord } from '../types/db';

export function downloadCertificatePdf(
  cert: CertificateRecord,
  settings: PlatformSettingsRecord
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  // Dark obsidian background
  doc.setFillColor(6, 9, 19);
  doc.rect(0, 0, 297, 210, 'F');

  // Outer hairline border
  doc.setDrawColor(163, 230, 53);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, 273, 186);

  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(0.3);
  doc.rect(16, 16, 265, 178);

  // Brand Header
  doc.setTextColor(167, 139, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(settings.brandName.toUpperCase(), 148.5, 38, { align: 'center' });

  doc.setTextColor(166, 180, 204);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(settings.positioning, 148.5, 45, { align: 'center' });

  // Certificate Title
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  const heading =
    cert.certificateType === 'Winner'
      ? 'Certificate of Excellence'
      : cert.certificateType === 'Merit'
      ? 'Certificate of Merit'
      : 'Certificate of Participation';
  doc.text(heading, 148.5, 68, { align: 'center' });

  doc.setTextColor(166, 180, 204);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('This certificate is proudly presented to', 148.5, 84, { align: 'center' });

  // Recipient Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.text(cert.participantName, 148.5, 102, { align: 'center' });

  // Divider line
  doc.setDrawColor(163, 230, 53);
  doc.setLineWidth(0.6);
  doc.line(85, 108, 212, 108);

  // Event & Achievement details
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  const achievementLine = cert.rankLabel
    ? `for achieving ${cert.rankLabel} in ${cert.hackathonTitle} (${cert.tier} Tier)`
    : `for completing ${cert.hackathonTitle} (${cert.tier} Tier)`;
  doc.text(achievementLine, 148.5, 122, { align: 'center' });

  if (cert.projectTitle) {
    doc.setTextColor(163, 230, 53);
    doc.setFontSize(12);
    doc.text(`Project: ${cert.projectTitle}`, 148.5, 132, { align: 'center' });
  }

  // Footer verification block
  doc.setDrawColor(30, 41, 66);
  doc.setLineWidth(0.4);
  doc.line(30, 160, 267, 160);

  doc.setTextColor(166, 180, 204);
  doc.setFontSize(9);
  doc.text('ISSUED ON', 36, 170);
  doc.text('VERIFICATION ID', 148.5, 170, { align: 'center' });
  doc.text('VERIFY ONLINE', 261, 170, { align: 'right' });

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(cert.issueDate, 36, 177);
  doc.text(cert.verificationId, 148.5, 177, { align: 'center' });

  const verifyUrl = `${window.location.origin}/verify/${cert.verificationId}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(167, 139, 250);
  doc.text(verifyUrl, 261, 177, { align: 'right' });

  doc.save(`${settings.brandName.replace(/\s+/g, '-')}-${cert.verificationId}.pdf`);
}

export function downloadPaymentReceiptPdf(
  payment: PaymentRecord,
  settings: PlatformSettingsRecord
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(11, 16, 32);
  doc.rect(0, 0, 210, 42, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(settings.brandName, 18, 22);

  doc.setTextColor(163, 230, 53);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Official Payment Verification Receipt', 18, 30);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Status: ${payment.status.toUpperCase()}`, 18, 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const rows: [string, string][] = [
    ['Payment Reference', payment.paymentRef],
    ['Registration ID', payment.registrationId],
    ['Hackathon', payment.hackathonTitle],
    ['Tier', payment.tier],
    ['Participant', `${payment.participantName} (${payment.participantEmail})`],
    ['Amount (INR)', `INR ${payment.expectedAmount}`],
    ['Payee UPI ID', payment.payeeUpiId || settings.payeeUpiId],
    ['Submitted 12-Digit UTR', payment.utr],
    ['Verified At', payment.verifiedAt || 'Pending verification'],
    ['Admin Note', payment.adminNote || '—'],
  ];

  let y = 74;
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, 18, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(String(value), 80, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(18, y + 3.5, 192, y + 3.5);
    y += 12;
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Issued by ${settings.brandName} · ${settings.contactEmail} · ${settings.legalAddress}`,
    18,
    275
  );

  doc.save(`Receipt-${payment.paymentRef}.pdf`);
}
