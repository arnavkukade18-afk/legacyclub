import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Check, Copy, ExternalLink, Github, Heart, PlayCircle } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn, isSafeHttpUrl } from '../lib/utils';
import {
  getLikedProjects,
  getSavedProjects,
  toggleLikedProject,
  toggleSavedProject,
} from '../lib/localPrefs';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';

export function ShowcaseDetailPage() {
  const { slug } = useParams();
  const { showcase } = useSiteData();
  const [savedIds, setSavedIds] = React.useState<string[]>(() => getSavedProjects());
  const [likedIds, setLikedIds] = React.useState<string[]>(() => getLikedProjects());
  const [copiedLink, setCopiedLink] = React.useState(false);
  const project = showcase.find((p) => p.slug === slug && p.publicShowcaseConsent);

  if (!project) {
    return (
      <div className="max-w-[820px] mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="text-3xl font-semibold text-white">Project profile unavailable</h1>
        <p className="mt-3 text-[#94A0B4]">
          This project does not exist or its builder has not enabled public showcase visibility.
        </p>
        <Link to="/showcase" className="inline-block mt-6">
          <Button variant="secondary">Back to Showcase</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <Link
        to="/showcase"
        className="inline-flex items-center gap-2 text-sm text-[#94A0B4] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Builder Showcase
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          {isCustomImageUrl(project.image) && (
            <MediaFrame
              src={project.image}
              alt={project.title}
              aspectClassName="aspect-[16/10]"
              className="border border-white/10"
            />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-3">
              <span>{project.tier} Tier</span>
              <span aria-hidden="true">·</span>
              <span>{project.hackathonTitle}</span>
              {project.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A3E635]">Sample Showcase Entry</span>
                </>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white">{project.title}</h1>
            <p className="mt-3 text-lg text-[#E2E8F0]">{project.tagline}</p>
            <p className="mt-4 text-base leading-relaxed text-[#94A0B4]">
              {project.description}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setLikedIds(toggleLikedProject(project.id))}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                  likedIds.includes(project.id)
                    ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                    : 'border-white/10 bg-[#0E1218] text-[#94A0B4] hover:text-white'
                )}
              >
                <Heart
                  className={cn('w-3.5 h-3.5', likedIds.includes(project.id) && 'fill-current')}
                  aria-hidden="true"
                />
                {likedIds.includes(project.id) ? 'Appreciated' : 'Appreciate'}
              </button>
              <button
                type="button"
                onClick={() => setSavedIds(toggleSavedProject(project.id))}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                  savedIds.includes(project.id)
                    ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                    : 'border-white/10 bg-[#0E1218] text-[#94A0B4] hover:text-white'
                )}
              >
                <Bookmark
                  className={cn('w-3.5 h-3.5', savedIds.includes(project.id) && 'fill-current')}
                  aria-hidden="true"
                />
                {savedIds.includes(project.id) ? 'Saved' : 'Save Project'}
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(window.location.href);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E1218] px-3.5 py-2 text-xs font-medium text-[#94A0B4] hover:text-white transition-colors cursor-pointer"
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

        <aside className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Builder & Event</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-[#6B7689]">Builder</dt>
                <dd className="text-white text-right">{project.builderName}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-[#6B7689]">Location</dt>
                <dd className="text-white text-right">{project.city}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-[#6B7689]">Hackathon</dt>
                <dd className="text-right">
                  <Link
                    to={`/hackathons/${project.hackathonSlug}`}
                    className="text-[#A3E635] hover:text-white underline underline-offset-4"
                  >
                    {project.hackathonTitle}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B7689]">Tier</dt>
                <dd className="text-white text-right">{project.tier}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Project links</h2>
            <div className="space-y-2.5 pt-1">
              {isSafeHttpUrl(project.liveUrl) && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#090C10] border border-white/10 text-sm text-white hover:border-white/25 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                    Live Website
                  </span>
                  <span className="text-xs text-[#6B7689]">External</span>
                </a>
              )}
              {isSafeHttpUrl(project.githubUrl) && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#090C10] border border-white/10 text-sm text-white hover:border-white/25 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="w-4 h-4 text-[#94A0B4]" aria-hidden="true" />
                    Source Code
                  </span>
                  <span className="text-xs text-[#6B7689]">External</span>
                </a>
              )}
              {isSafeHttpUrl(project.demoVideoUrl) && (
                <a
                  href={project.demoVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#090C10] border border-white/10 text-sm text-white hover:border-white/25 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <PlayCircle className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                    Demo Video
                  </span>
                  <span className="text-xs text-[#6B7689]">External</span>
                </a>
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Achievements & Badges</h2>
            <div className="space-y-2 text-sm text-[#94A0B4]">
              {project.achievements.map((ach) => (
                <div key={ach} className="text-white">{ach}</div>
              ))}
              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#A3E635]">
                {project.badges.map((badge, i) => (
                  <span key={badge}>
                    {i > 0 && <span className="text-[#6B7689] mr-3" aria-hidden="true">·</span>}
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
