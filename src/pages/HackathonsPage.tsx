import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Calendar, Users } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { cn, formatDate, formatINR } from '../lib/utils';
import { getSavedHackathons, toggleSavedHackathon } from '../lib/localPrefs';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';

export function HackathonsPage() {
  const navigate = useNavigate();
  const { hackathons } = useSiteData();
  const [savedIds, setSavedIds] = React.useState<string[]>(() => getSavedHackathons());

  const published = React.useMemo(
    () => hackathons.filter((h) => h.published !== false && h.status !== 'Archived'),
    [hackathons]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">
          Hackathon directory
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Browse Live and Passive sprints across all three competition tiers.
        </p>
      </div>

      {published.length === 0 ? (
        <Card className="p-12 text-center">
          <h2 className="text-xl font-semibold text-white">No hackathons published yet</h2>
          <p className="mt-2 text-sm text-[#94A0B4]">
            Check back soon for upcoming Legacy Club events.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {published.map((hk) => (
            <Card key={hk.id} className="overflow-hidden flex flex-col hover:border-white/20">
              {isCustomImageUrl(hk.bannerImage) && (
                <MediaFrame
                  src={hk.bannerImage}
                  alt={hk.title}
                  aspectClassName="aspect-[16/10]"
                  className="rounded-none"
                />
              )}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-3">
                    <span className="text-[#E2E8F0]">{hk.tier}</span>
                    <span aria-hidden="true">·</span>
                    <span>{hk.type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E2E8F0]">{hk.status}</span>
                    {hk.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A3E635]">Demo</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold text-white">{hk.title}</h2>
                  <p className="mt-2 text-sm text-[#94A0B4] leading-relaxed">
                    {hk.shortDescription}
                  </p>

                  <div className="mt-5 pt-5 border-t border-white/10 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6B7689]">Entry Fee</span>
                      <span className="font-mono tabular-nums font-medium text-white">
                        {hk.entryFee > 0 ? `${formatINR(hk.entryFee)} · ${hk.entryFee}T` : 'Free'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6B7689]">Prize Pool</span>
                      <span className="font-mono tabular-nums text-white">
                        {formatINR(hk.prizePool)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#6B7689]">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        Deadline
                      </span>
                      <span className="font-mono tabular-nums text-[#E2E8F0]">
                        {formatDate(hk.registrationDeadline)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#6B7689]">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        Limit
                      </span>
                      <span className="font-mono tabular-nums text-[#E2E8F0]">
                        {hk.maxParticipants} builders
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2">
                  <Button
                    className="flex-1"
                    size="sm"
                    onClick={() => navigate(`/hackathons/${hk.slug}`)}
                  >
                    View Details & Register
                  </Button>
                  <Button
                    variant={savedIds.includes(hk.id) ? 'secondary' : 'outline'}
                    size="sm"
                    aria-label={savedIds.includes(hk.id) ? 'Remove bookmark' : 'Save hackathon'}
                    onClick={() => setSavedIds(toggleSavedHackathon(hk.id))}
                  >
                    <Bookmark
                      className={cn(
                        'w-4 h-4',
                        savedIds.includes(hk.id) && 'text-[#A3E635] fill-[#A3E635]'
                      )}
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
