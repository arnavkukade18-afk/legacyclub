import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { Button } from '../components/ui/button';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';

export function TiersPage() {
  const navigate = useNavigate();
  const { tiers } = useSiteData();

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-14">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">
          Competition tiers
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Three structured tracks designed to move builders progressively from a first static website to full-stack SaaS software.
        </p>
      </div>

      <div className="space-y-10">
        {tiers.map((tier, idx) => {
          const hasImage = isCustomImageUrl(tier.image);
          return (
            <section
              key={tier.id}
              className="rounded-xl bg-[#0E1218] border border-white/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              {hasImage && (
                <div className="lg:col-span-5">
                  <MediaFrame
                    src={tier.image}
                    alt={`${tier.name} competition tier workspace`}
                    aspectClassName="aspect-[4/3] lg:aspect-auto lg:h-full min-h-[240px]"
                    className="rounded-none"
                  />
                </div>
              )}
              <div className={`${hasImage ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between gap-6`}>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-3">
                  <span className="font-mono tabular-nums">Tier 0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#A3E635]">
                    Default Entry: {tier.entryDisplay}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                  {tier.name}
                </h2>
                <p className="mt-3 text-[#94A0B4] leading-relaxed">{tier.summary}</p>
                <p className="mt-2 text-sm text-[#6B7689]">
                  Best suited for: <span className="text-[#E2E8F0]">{tier.audience}</span>
                </p>

                <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3">Included Benefits</h3>
                    <ul className="space-y-2 text-sm text-[#94A0B4]">
                      {tier.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3">Typical Deliverables</h3>
                    <ul className="space-y-2 text-sm text-[#94A0B4]">
                      {tier.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <span className="text-[#A3E635] font-mono" aria-hidden="true">—</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button onClick={() => navigate(`/hackathons?tier=${tier.slug}`)}>
                  Explore {tier.name} Events
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                {tier.slug === 'Beginner' ? (
                  <Button variant="outline" onClick={() => navigate('/guide')}>
                    Open Beginner Guide
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => navigate('/hacks')}>
                    View Builder Hacks
                  </Button>
                )}
              </div>
            </div>
          </section>
          );
        })}
      </div>
    </div>
  );
}
