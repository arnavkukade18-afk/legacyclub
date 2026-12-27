import * as React from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';

export function LeaderboardPage() {
  const { winners, showcase } = useSiteData();

  const builderStandings = React.useMemo(() => {
    const map = new Map<
      string,
      { name: string; wins: number; events: string[]; latestRank: string; rewards: string[] }
    >();
    winners.forEach((w) => {
      const key = w.userId || w.participantName;
      const existing = map.get(key) || {
        name: w.participantName,
        wins: 0,
        events: [],
        latestRank: w.rankLabel,
        rewards: [],
      };
      existing.wins += 1;
      existing.events.push(w.hackathonTitle);
      if (w.prizeReward) existing.rewards.push(w.prizeReward);
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
  }, [winners]);

  const featuredBuilders = React.useMemo(
    () => showcase.filter((p) => p.publicShowcaseConsent),
    [showcase]
  );

  return (
    <div>
      <section className="bg-check-grid border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-18">
          <p className="text-xs font-semibold tracking-wider text-[#A3E635] mb-3">
            Leaderboard
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Hall of Builders & Winners
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#94A0B4] max-w-2xl leading-relaxed">
            Real competition outcomes published directly from completed hackathons and opted-in Builder Showcase projects.
          </p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 space-y-12">
        {/* Official Winners Table */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-white">Published Winners ({winners.length})</h2>
          </div>
          {winners.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <Trophy className="w-8 h-8 text-[#A3E635] mx-auto" aria-hidden="true" />
              <p className="text-sm text-[#94A0B4]">
                No official winners have been published yet. Compete in an upcoming hackathon to claim the first spot.
              </p>
              <Link to="/hackathons">
                <Button size="sm">Explore Hackathons</Button>
              </Link>
            </Card>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Builder</th>
                    <th className="py-3 px-4 font-medium">Project</th>
                    <th className="py-3 px-4 font-medium">Hackathon</th>
                    <th className="py-3 px-4 font-medium text-right">Prize</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {winners.map((w) => (
                    <tr key={w.id} className="bg-[#090C10]">
                      <td className="py-3.5 px-4 font-semibold text-[#A3E635] whitespace-nowrap">
                        {w.rankLabel}
                      </td>
                      <td className="py-3.5 px-4 text-white font-medium">{w.participantName}</td>
                      <td className="py-3.5 px-4 text-[#E2E8F0]">{w.projectTitle}</td>
                      <td className="py-3.5 px-4 text-[#94A0B4]">{w.hackathonTitle}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                        {w.prizeReward || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Top Repeat Winners (only shown if real winners exist) */}
        {builderStandings.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Top Builders by Published Wins</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {builderStandings.map((b, idx) => (
                <Card key={b.name} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-[#A3E635] mb-1">#{idx + 1}</div>
                    <div className="text-lg font-semibold text-white">{b.name}</div>
                    <div className="text-xs text-[#94A0B4] mt-1">{b.events.join(' · ')}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-2xl font-semibold text-white">
                      {b.wins}
                    </div>
                    <div className="text-[11px] text-[#6B7689]">
                      {b.wins === 1 ? 'Win' : 'Wins'}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Featured Showcase Builders */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-white">
              Showcased Builders ({featuredBuilders.length})
            </h2>
            <Link to="/showcase" className="text-sm text-[#A3E635] hover:underline underline-offset-4">
              Browse Full Showcase
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredBuilders.map((proj) => (
              <Link key={proj.id} to={`/showcase/${proj.slug}`} className="block">
                <Card className="p-5 h-full hover:border-white/25 transition-colors space-y-2">
                  <div className="text-xs text-[#94A0B4]">
                    {proj.tier} · {proj.city}
                  </div>
                  <div className="text-lg font-semibold text-white">{proj.builderName}</div>
                  <div className="text-sm text-[#A3E635]">{proj.title}</div>
                  <p className="text-xs text-[#94A0B4] line-clamp-2">{proj.tagline}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
