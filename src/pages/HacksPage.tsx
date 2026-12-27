import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

export function HacksPage() {
  const { builderHacks } = useSiteData();

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
        <div className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Advanced builder hacks
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
            Field-tested habits for Medium and Intermediate participants building working applications and SaaS products under real deadlines.
          </p>
        </div>
        <Link to="/hackathons" className="shrink-0">
          <Button size="sm">
            Browse Hackathons
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {builderHacks.map((hack) => (
          <Card key={hack.id} className="p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#94A0B4] mb-3">
                <span className="font-mono tabular-nums text-[#A3E635]">{hack.number}</span>
                <span aria-hidden="true">·</span>
                <span>{hack.tierFocus}</span>
              </div>
              <h2 className="text-2xl font-semibold text-white">{hack.title}</h2>
              <p className="mt-2.5 text-base font-medium text-[#E2E8F0] leading-snug">
                {hack.principle}
              </p>
              <p className="mt-3 text-sm text-[#94A0B4] leading-relaxed">
                {hack.whyItMatters}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#090C10] border border-white/10">
              <div className="text-xs font-semibold text-[#A3E635] mb-1.5">
                {hack.exampleTitle}
              </div>
              <p className="text-sm text-[#94A0B4] leading-relaxed">
                {hack.exampleBody}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
