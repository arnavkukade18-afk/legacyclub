import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { useAuth } from '../contexts/AuthContext';
import { COURSES } from '../data/coursesData';

interface QuickItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  to: string;
}

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const navigate = useNavigate();
  const { hackathons, tiers, guideModules, builderHacks, showcase } = useSiteData();
  const { user, isAdmin } = useAuth();
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  React.useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const items = React.useMemo<QuickItem[]>(() => {
    const pages: QuickItem[] = [
      { id: 'p-home', group: 'Pages', label: 'Home', to: '/' },
      { id: 'p-level', group: 'Pages', label: 'Find Your Level Test', subtitle: '8 simple questions about AI, tools & websites', to: '/level-test' },
      { id: 'p-game', group: 'Pages', label: 'Play Flappy Bot', subtitle: '2D Flappy Bird mascot game', to: '/game' },
      { id: 'p-hk', group: 'Pages', label: 'Hackathons Directory', to: '/hackathons' },
      { id: 'p-lb', group: 'Pages', label: 'Leaderboard', subtitle: 'Winners & top builders', to: '/leaderboard' },
      { id: 'p-courses', group: 'Pages', label: 'Builder Courses', subtitle: 'Structured lessons + AI tutor', to: '/courses' },
      { id: 'p-vibe', group: 'Pages', label: 'AI Vibe Coding Guide', subtitle: 'Claude, Gemini, ChatGPT, Lovable, Emergent, Base44', to: '/vibe-coding' },
      { id: 'p-tiers', group: 'Pages', label: 'Competition Tiers', to: '/tiers' },
      { id: 'p-guide', group: 'Pages', label: 'Beginner Guide', to: '/guide' },
      { id: 'p-hacks', group: 'Pages', label: 'Builder Hacks', to: '/hacks' },
      { id: 'p-showcase', group: 'Pages', label: 'Builder Showcase', to: '/showcase' },
      { id: 'p-sponsors', group: 'Pages', label: 'Sponsors', to: '/sponsors' },
      { id: 'p-support', group: 'Pages', label: 'Support & Donations', to: '/support' },
      { id: 'p-verify', group: 'Pages', label: 'Verify Certificate', to: '/verify' },
      { id: 'p-contact', group: 'Pages', label: 'Contact', to: '/contact' },
      {
        id: 'p-dash',
        group: 'Account',
        label: user ? 'Participant Dashboard' : 'Sign In',
        to: user ? '/dashboard' : '/auth',
      },
    ];
    if (isAdmin) {
      pages.push({ id: 'p-admin', group: 'Account', label: 'Admin Console', to: '/admin' });
    }

    const hkItems: QuickItem[] = hackathons
      .filter((h) => h.published !== false && h.status !== 'Archived')
      .map((h) => ({
        id: `hk-${h.id}`,
        group: 'Hackathons',
        label: h.title,
        subtitle: `${h.tier} · ${h.entryFee > 0 ? `₹${h.entryFee} / ${h.entryFee} Tokens` : 'Free'}`,
        to: `/hackathons/${h.slug}`,
      }));

    const tierItems: QuickItem[] = tiers.map((t) => ({
      id: `t-${t.id}`,
      group: 'Tiers',
      label: t.name,
      subtitle: t.entryDisplay,
      to: `/hackathons?tier=${encodeURIComponent(t.slug)}`,
    }));

    const guideItems: QuickItem[] = guideModules.map((g) => ({
      id: `g-${g.id}`,
      group: 'Beginner Guide',
      label: `${g.number}. ${g.title}`,
      subtitle: `${g.durationMinutes} min read`,
      to: `/guide#${g.slug}`,
    }));

    const hackItems: QuickItem[] = builderHacks.map((bh) => ({
      id: `bh-${bh.id}`,
      group: 'Builder Hacks',
      label: `${bh.number}. ${bh.title}`,
      subtitle: bh.tierFocus,
      to: '/hacks',
    }));

    const projItems: QuickItem[] = showcase
      .filter((p) => p.publicShowcaseConsent)
      .map((p) => ({
        id: `sc-${p.id}`,
        group: 'Showcase',
        label: p.title,
        subtitle: `by ${p.builderName} · ${p.tier}`,
        to: `/showcase/${p.slug}`,
      }));

    const courseItems: QuickItem[] = COURSES.map((c) => ({
      id: `cr-${c.id}`,
      group: 'Courses',
      label: c.title,
      subtitle: `${c.level} · ${c.lessons.length} lessons · ${c.estimatedHours}`,
      to: `/courses/${c.slug}`,
    }));

    return [...pages, ...courseItems, ...hkItems, ...tierItems, ...guideItems, ...hackItems, ...projItems];
  }, [hackathons, tiers, guideModules, builderHacks, showcase, user, isAdmin]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q))
      )
      .slice(0, 16);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#0E1218] border border-white/[0.14] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#A3E635] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hackathons, guides, projects, or pages..."
            className="w-full h-14 bg-transparent text-sm text-white placeholder:text-[#6B7689] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close quick search"
            className="p-1.5 rounded-md text-[#94A0B4] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A0B4]">
              No matches for "{query}".
            </div>
          ) : (
            <div className="space-y-0.5">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{item.label}</div>
                    <div className="text-xs text-[#6B7689] truncate">
                      {item.group}
                      {item.subtitle ? ` · ${item.subtitle}` : ''}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6B7689] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-[#6B7689]">
          <span>Press Ctrl+K (or Cmd+K) anywhere to jump quickly</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
