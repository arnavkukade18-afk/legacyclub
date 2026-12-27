import { Link } from 'react-router-dom';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn } from '../lib/utils';

type LegalDocType = 'terms' | 'privacy' | 'refund';

export function LegalPage({ doc }: { doc: LegalDocType }) {
  const { settings } = useSiteData();

  const title =
    doc === 'terms'
      ? 'Terms and Conditions'
      : doc === 'privacy'
      ? 'Privacy Policy'
      : 'Refund Policy';

  const bodyText =
    doc === 'terms'
      ? settings.termsText
      : doc === 'privacy'
      ? settings.privacyText
      : settings.refundText;

  return (
    <div className="max-w-[820px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-wrap items-center gap-2 mb-10 text-sm">
        {(
          [
            { key: 'terms', label: 'Terms and Conditions', to: '/legal/terms' },
            { key: 'privacy', label: 'Privacy Policy', to: '/legal/privacy' },
            { key: 'refund', label: 'Refund Policy', to: '/legal/refund' },
          ] as const
        ).map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className={cn(
              'px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap',
              doc === item.key
                ? 'bg-[#141923] border-[#A3E635] text-white'
                : 'bg-[#0E1218] border-white/10 text-[#94A0B4] hover:text-white'
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <h1 className="text-3xl sm:text-4xl font-semibold text-white">{title}</h1>
      <div className="mt-8 space-y-5 text-sm sm:text-base text-[#94A0B4] leading-relaxed whitespace-pre-line">
        {bodyText}
      </div>

      <div className="mt-10 pt-6 border-t border-white/10 text-sm text-[#6B7689] space-y-1">
        <p>Contact: <a href={`mailto:${settings.contactEmail}`} className="text-white underline underline-offset-4">{settings.contactEmail}</a></p>
        <p>Legal Address: {settings.legalAddress}</p>
      </div>
    </div>
  );
}
