import { Link } from 'react-router-dom';
import { useSiteData } from '../contexts/SiteDataContext';

export function Footer() {
  const { settings } = useSiteData();

  return (
    <footer className="border-t border-white/[0.08] bg-[#090C10]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.08]">
          <div className="md:col-span-5 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-white"
            >
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded bg-[#A3E635] flex items-center justify-center shrink-0"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M2 12H6V8H10V4H14V14H2V12Z" fill="#090C10" />
                </svg>
              </span>
              <span>{settings.brandName}</span>
            </Link>
            <p className="text-sm text-[#94A0B4] max-w-sm leading-relaxed">
              {settings.positioning} A builder community and hackathon ecosystem for young developers, designers, and aspiring founders.
            </p>
            <p className="text-sm text-[#6B7689]">
              Contact:{' '}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="text-[#E2E8F0] hover:text-white underline underline-offset-4 transition-colors"
              >
                {settings.contactEmail}
              </a>
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2.5 text-sm text-[#94A0B4]">
              <li><Link to="/level-test" className="hover:text-white transition-colors">Find Your Level Test</Link></li>
              <li><Link to="/hackathons" className="hover:text-white transition-colors">Hackathons</Link></li>
              <li><Link to="/game" className="hover:text-white transition-colors">Flappy Bot Game</Link></li>
              <li><Link to="/leaderboard" className="hover:text-white transition-colors">Leaderboard</Link></li>
              <li><Link to="/tiers" className="hover:text-white transition-colors">Competition Tiers</Link></li>
              <li><Link to="/showcase" className="hover:text-white transition-colors">Builder Showcase</Link></li>
              <li><Link to="/verify" className="hover:text-white transition-colors">Verify Certificate</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Resources</h3>
            <ul className="space-y-2.5 text-sm text-[#94A0B4]">
              <li><Link to="/courses" className="hover:text-white transition-colors">Builder Courses</Link></li>
              <li><Link to="/vibe-coding" className="hover:text-white transition-colors">AI Vibe Coding Guide</Link></li>
              <li><Link to="/guide" className="hover:text-white transition-colors">Beginner Guide</Link></li>
              <li><Link to="/hacks" className="hover:text-white transition-colors">Builder Hacks</Link></li>
              <li><Link to="/sponsors" className="hover:text-white transition-colors">Sponsors</Link></li>
              <li><Link to="/support" className="hover:text-white transition-colors">Support & Donations</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Legal & Account</h3>
            <ul className="space-y-2.5 text-sm text-[#94A0B4]">
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link to="/legal/terms" className="hover:text-white transition-colors">Terms and Conditions</Link></li>
              <li><Link to="/legal/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/legal/refund" className="hover:text-white transition-colors">Refund Policy</Link></li>
            </ul>
            <p className="text-xs text-[#6B7689] pt-2">{settings.legalAddress}</p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B7689]">
          <p>
            © {new Date().getFullYear()} {settings.brandName}. {settings.tagline}
          </p>
          <p>
            <Link to="/dashboard" className="hover:text-white transition-colors">Participant Dashboard</Link>
            <span className="mx-2" aria-hidden="true">·</span>
            <Link to="/admin" className="hover:text-white transition-colors">Admin Console</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
