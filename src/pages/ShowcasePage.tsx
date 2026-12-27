import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Heart } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn } from '../lib/utils';
import {
  getLikedProjects,
  getSavedProjects,
  toggleLikedProject,
  toggleSavedProject,
} from '../lib/localPrefs';
import { Card } from '../components/ui/card';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';

export function ShowcasePage() {
  const { showcase } = useSiteData();
  const [savedIds, setSavedIds] = React.useState<string[]>(() => getSavedProjects());
  const [likedIds, setLikedIds] = React.useState<string[]>(() => getLikedProjects());

  const consentedProjects = React.useMemo(
    () => showcase.filter((p) => p.publicShowcaseConsent),
    [showcase]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">
          Builder showcase
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Public project profiles shared by builders who have explicitly enabled showcase consent.
        </p>
      </div>

      {consentedProjects.length === 0 ? (
        <Card className="p-12 text-center">
          <h2 className="text-xl font-semibold text-white">No public projects yet</h2>
          <p className="mt-2 text-sm text-[#94A0B4]">
            Opted-in hackathon submissions appear here once published.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {consentedProjects.map((project) => {
            const liked = likedIds.includes(project.id);
            const saved = savedIds.includes(project.id);
            return (
              <Card key={project.id} className="overflow-hidden flex flex-col hover:border-white/20">
                {isCustomImageUrl(project.image) && (
                  <MediaFrame
                    src={project.image}
                    alt={project.title}
                    aspectClassName="aspect-[4/3]"
                    className="rounded-none"
                  />
                )}
                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-2.5">
                      <span>{project.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.hackathonTitle}</span>
                      {project.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#A3E635]">Sample</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-xl font-semibold text-white">{project.title}</h2>
                    <p className="mt-2 text-sm text-[#94A0B4] leading-relaxed">
                      {project.tagline}
                    </p>
                    <p className="mt-3 text-xs text-[#6B7689]">
                      {project.builderName} · {project.city}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                    <Link
                      to={`/showcase/${project.slug}`}
                      className="text-sm font-medium text-[#A3E635] hover:text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      View Project
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={liked ? 'Remove appreciation' : 'Appreciate project'}
                        onClick={() => setLikedIds(toggleLikedProject(project.id))}
                        className={cn(
                          'p-2 rounded-lg border transition-colors cursor-pointer',
                          liked
                            ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                            : 'border-white/10 text-[#94A0B4] hover:text-white'
                        )}
                      >
                        <Heart className={cn('w-3.5 h-3.5', liked && 'fill-current')} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={saved ? 'Remove bookmark' : 'Save project'}
                        onClick={() => setSavedIds(toggleSavedProject(project.id))}
                        className={cn(
                          'p-2 rounded-lg border transition-colors cursor-pointer',
                          saved
                            ? 'bg-[#A3E635]/15 border-[#A3E635]/40 text-[#A3E635]'
                            : 'border-white/10 text-[#94A0B4] hover:text-white'
                        )}
                      >
                        <Bookmark className={cn('w-3.5 h-3.5', saved && 'fill-current')} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
