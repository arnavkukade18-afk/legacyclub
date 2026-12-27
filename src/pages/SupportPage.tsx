import * as React from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { buildDonationUpiUri } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

export function SupportPage() {
  const { settings } = useSiteData();
  const [qrDataUrl, setQrDataUrl] = React.useState<string>('');
  const [qrError, setQrError] = React.useState<string>('');
  const [copied, setCopied] = React.useState(false);

  const donationUri = React.useMemo(
    () =>
      buildDonationUpiUri({
        payeeUpiId: settings.payeeUpiId,
        payeeName: settings.payeeName,
        currency: settings.currency,
        note: `${settings.brandName} General Donation`,
      }),
    [settings.payeeUpiId, settings.payeeName, settings.currency, settings.brandName]
  );

  React.useEffect(() => {
    let active = true;
    QRCode.toDataURL(donationUri, {
      width: 280,
      margin: 2,
      color: { dark: '#090C10', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) {
          setQrError('');
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (active) setQrError('Could not render donation QR code in this browser.');
      });
    return () => {
      active = false;
    };
  }, [donationUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.payeeUpiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">
          Support {settings.brandName}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Help keep beginner guides open, student hackathons affordable, and mentorship accessible for first-time builders.
        </p>
      </div>

      <div
        role="note"
        className="mb-10 rounded-xl bg-amber-500/10 border border-amber-400/30 p-5 flex items-start gap-3.5"
      >
        <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm sm:text-base font-semibold text-amber-100">
            For general donations and sponsorships only. Not for hackathon registration.
          </p>
          <p className="text-sm text-amber-200/80 leading-relaxed">
            Never use this static donation QR to pay a hackathon entry fee. Paid hackathon registrations generate their own dedicated QR code with the exact fee and a unique payment reference.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-semibold text-white">Why your support helps</h2>
            <p className="text-sm sm:text-base text-[#94A0B4] leading-relaxed">
              Voluntary contributions help fund platform infrastructure, domain and hosting renewals, beginner learning material, and prizes for student builders.
            </p>
            <ul className="space-y-2.5 text-sm text-[#E2E8F0] pt-2">
              <li className="flex items-start gap-2.5">
                <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                <span>Keeping the Beginner Guide and Builder Hacks free for every visitor</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                <span>Supporting prizes and recognition for student hackathon cohorts</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                <span>Sustaining public Showcase pages and certificate verification</span>
              </li>
            </ul>
          </Card>

          <Card className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Become a sponsor</h2>
              <p className="mt-1 text-sm text-[#94A0B4]">
                Looking for track branding, API credit distribution, or merchandise partnerships?
              </p>
            </div>
            <Link to="/sponsors" className="shrink-0">
              <Button variant="secondary">View Packages</Button>
            </Link>
          </Card>
        </div>

        <Card className="lg:col-span-5 p-6 sm:p-8 text-center space-y-5">
          <div>
            <div className="text-xs text-[#A3E635] mb-1">General Community Support</div>
            <h2 className="text-xl font-semibold text-white">Static Donation QR</h2>
          </div>

          <div className="mx-auto w-[236px] h-[236px] rounded-xl bg-white p-3 flex items-center justify-center">
            {qrError ? (
              <p className="text-xs text-slate-700 px-3">{qrError}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Donation UPI QR code for ${settings.payeeName}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-600">Generating QR...</span>
            )}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="text-[#6B7689]">Payee Name</div>
            <div className="font-medium text-white">{settings.payeeName}</div>
            <div className="pt-2 text-[#6B7689]">UPI ID (Live from Settings)</div>
            <div className="font-mono text-white break-all">{settings.payeeUpiId}</div>
          </div>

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

          <p className="text-xs leading-relaxed text-amber-200/85 pt-3 border-t border-white/10">
            For general donations and sponsorships only. Not for hackathon registration.
          </p>
        </Card>
      </div>
    </div>
  );
}
