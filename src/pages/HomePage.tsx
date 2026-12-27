import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ClipboardCheck, Gamepad2, Sparkles } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../data/platformData';
import { useSiteData } from '../contexts/SiteDataContext';
import { formatDate, formatINR } from '../lib/utils';
import { Button } from '../components/ui/button';
import { AccordionItem, Card } from '../components/ui/card';
import { MarqueeStrip } from '../components/MarqueeStrip';
import { MediaFrame, isCustomImageUrl } from '../components/MediaFrame';
import { MascotHero3D } from '../components/MascotHero3D';
import { VideoPlayer } from '../components/VideoPlayer';

const VIBE_TOOLS_SUMMARY = [
  { name: 'Claude', role: 'Deep coding & clean refactoring' },
  { name: 'Gemini', role: 'Fast reasoning & multimodal input' },
  { name: 'ChatGPT', role: 'Planning, tutoring & copywriting' },
  { name: 'Lovable', role: 'Prompt-to-full-stack UI apps' },
  { name: 'Emergent', role: 'Agentic end-to-end engineering' },
  { name: 'Base44', role: 'Rapid data-backed MVP builder' },
];

export function HomePage() {
  const navigate = useNavigate();
  const {
    settings,
    tiers,
    hackathons,
    guideModules,
    builderHacks,
    faqs,
    showcase,
    sponsorPackages,
    winners,
    videos,
  } = useSiteData();

  const publishedHackathons = hackathons.filter((h) => h.published !== false && h.status !== 'Archived');
  const totalPrizePool = publishedHackathons.reduce((sum, h) => sum + (Number(h.prizePool) || 0), 0);
  const optedInProjects = showcase.filter((p) => p.publicShowcaseConsent);
  const homepageVideos = videos.filter(
    (v) => v.published && v.videoUrl && (v.placement === 'homepage' || v.placement === 'both')
  );
  const hasHeroVideo = Boolean(settings.heroVideoUrl?.trim());

  return (
    <div className="hero-radial">
      {/* Live Admin Announcement Banner */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-[#A3E635]/10 border-b border-[#A3E635]/20 px-5 py-2.5 text-center text-sm text-[#ECFCCB]">
          {settings.announcementText}
        </div>
      )}

      {/* 1. Calm Architectural Hero with Interactive 3D Mascot */}
      <section className="relative bg-check-grid overflow-hidden">
        <div className="relative max-w-[1200px] mx-auto px-5 sm:px-8 pt-14 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 text-center lg:text-left">
              <p className="animate-fade-up font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#A3E635] mb-5">
                {settings.positioning}
              </p>
              <h1 className="animate-fade-up-delay-1 text-[clamp(2.5rem,5.2vw,4.35rem)] font-semibold leading-[1.06] tracking-tight text-white">
                {settings.tagline}
              </h1>
              <p className="animate-fade-up-delay-2 mt-6 text-base sm:text-lg leading-relaxed text-[#94A0B4] max-w-2xl mx-auto lg:mx-0">
                {settings.heroDescription}
              </p>
              <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <Button size="lg" onClick={() => navigate('/level-test')}>
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  Take Level Test
                </Button>
                <Button variant="secondary" size="lg" onClick={() => navigate('/hackathons')}>
                  Explore Hackathons
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button variant="outline" size="lg" onClick={() => navigate('/vibe-coding')}>
                  Vibe Coding
                </Button>
              </div>
            </div>

            {/* Interactive 3D Mascot Stage */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-[360px] aspect-square">
                <MascotHero3D className="w-full h-full" />
              </div>
              <Link
                to="/game"
                className="mt-1 inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#94A0B4] hover:text-[#A3E635] transition-colors"
              >
                <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                Play Flappy Bot
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-4xl mx-auto lg:mx-0 text-left">
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-white">
                {publishedHackathons.length}
              </div>
              <div className="mt-1 text-sm text-[#94A0B4]">Published Hackathons</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-white">
                {formatINR(totalPrizePool)}
              </div>
              <div className="mt-1 text-sm text-[#94A0B4]">Combined Prize Pool</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-white">
                {guideModules.length}
              </div>
              <div className="mt-1 text-sm text-[#94A0B4]">Beginner Guide Modules</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-white">
                {builderHacks.length}
              </div>
              <div className="mt-1 text-sm text-[#94A0B4]">Advanced Builder Hacks</div>
            </div>
          </div>

          <div className="mt-10 text-center">
            <a
              href="#vibe-coding"
              className="inline-flex flex-col items-center gap-1.5 text-[#94A0B4] hover:text-white transition-colors"
              aria-label="Scroll to overview"
            >
              <span className="font-mono text-[10px] tracking-[0.28em] uppercase">Scroll</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#A3E635]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Motion Strip directly below front page hero */}
      <MarqueeStrip />

      {/* Admin-Uploaded Front Page Video Showcase */}
      {(hasHeroVideo || homepageVideos.length > 0) && (
        <section className="py-14 lg:py-18 border-b border-white/[0.06]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-10">
            {hasHeroVideo && (
              <div className="space-y-4">
                <div className="max-w-2xl">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-2">
                    Featured Video
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                    {settings.heroVideoTitle || 'Inside Legacy Club'}
                  </h2>
                  {settings.heroVideoCaption && (
                    <p className="mt-2 text-sm sm:text-base text-[#94A0B4]">
                      {settings.heroVideoCaption}
                    </p>
                  )}
                </div>
                <VideoPlayer
                  url={settings.heroVideoUrl || ''}
                  title={settings.heroVideoTitle || 'Featured Legacy Club Video'}
                  className="border-white/15"
                />
              </div>
            )}

            {homepageVideos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {homepageVideos.map((vid) => (
                  <Card key={vid.id} className="p-4 sm:p-5 space-y-3 hover:border-white/20">
                    <VideoPlayer url={vid.videoUrl} title={vid.title} />
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-[#A3E635]">{vid.category || 'Video'}</span>
                        {vid.durationLabel && <span className="text-[#6B7689]">{vid.durationLabel}</span>}
                      </div>
                      <h3 className="text-lg font-semibold text-white">{vid.title}</h3>
                      {vid.description && (
                        <p className="text-sm text-[#94A0B4] leading-relaxed">{vid.description}</p>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Vibe Coding & Simple Level Test Spotlight */}
      <section id="vibe-coding" className="py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Vibe Coding Card */}
            <Card className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 border-white/[0.1] hover:border-white/20">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  AI Vibe Coding
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                  Build faster with the right AI stack
                </h2>
                <p className="text-sm sm:text-base text-[#94A0B4] leading-relaxed">
                  A plain-English guide showing students when to use core AI models and when to use high-end app builders — with copy-paste prompts and simple quality rules.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                  {VIBE_TOOLS_SUMMARY.map((tool) => (
                    <div
                      key={tool.name}
                      className="rounded-lg bg-[#090C10] border border-white/[0.08] px-3.5 py-2.5"
                    >
                      <div className="text-sm font-semibold text-white">{tool.name}</div>
                      <div className="text-[11px] text-[#6B7689] mt-0.5 leading-snug">{tool.role}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={() => navigate('/vibe-coding')}>
                  Open Vibe Coding Guide
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Link
                  to="/courses"
                  className="text-sm text-[#94A0B4] hover:text-white transition-colors px-2"
                >
                  Browse Courses
                </Link>
              </div>
            </Card>

            {/* Quick Level Test Card */}
            <Card className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 border-[#A3E635]/25 hover:border-[#A3E635]/45">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635]">
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  2-Minute Quiz
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                  Not sure which tier fits you?
                </h2>
                <p className="text-sm sm:text-base text-[#94A0B4] leading-relaxed">
                  Take 8 simple questions about AI, vibe coding tools, and website basics like domains, hosting, and GitHub. Find your level instantly and register.
                </p>
                <ul className="space-y-2 text-sm text-[#CBD5E1] pt-1">
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#A3E635] font-mono">—</span>
                    Simple AI & prompt basics
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#A3E635] font-mono">—</span>
                    Claude, ChatGPT, Gemini, Lovable & Base44
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#A3E635] font-mono">—</span>
                    Domains, hosting, GitHub & API safety
                  </li>
                </ul>
              </div>
              <Button size="lg" className="w-full" onClick={() => navigate('/level-test')}>
                Start Level Test
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </Card>
          </div>
        </div>
      </section>

      {/* 2. What is Legacy Club? */}
      <section id="what-is" className="py-16 lg:py-22 border-t border-white/[0.06]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <div className="h-0.5 w-16 section-accent-line mb-5" />
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                {settings.whatIsTitle}
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-5 text-base leading-relaxed text-[#94A0B4] max-w-[68ch]">
              <p>{settings.whatIsParagraph1}</p>
              <p>{settings.whatIsParagraph2}</p>
              <div className="pt-2 flex flex-wrap gap-6 text-sm text-white font-medium">
                <Link to="/level-test" className="underline underline-offset-4 decoration-[#A3E635] hover:text-[#BEF264] transition-colors">
                  Take Level Test
                </Link>
                <Link to="/vibe-coding" className="underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors">
                  AI Vibe Coding Guide
                </Link>
                <Link to="/courses" className="underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors">
                  Builder Courses
                </Link>
                <Link to="/game" className="underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors">
                  Play Flappy Bot
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three Competition Tiers */}
      <section className="border-t border-white/10 bg-[#0D1117] py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                Three competition tiers
              </h2>
              <p className="mt-3 text-[#94A0B4] max-w-2xl">
                Pick the tier that matches your level test score and start shipping real products.
              </p>
            </div>
            <Link
              to="/tiers"
              className="text-sm font-medium text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Compare all tiers
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tiers.map((tier, idx) => (
              <Card key={tier.id} className="p-6 flex flex-col justify-between hover:border-white/20">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#94A0B4] mb-4">
                    <span className="font-mono tabular-nums">0{idx + 1}</span>
                    <span className="font-mono tabular-nums text-[#A3E635]">{tier.entryDisplay}</span>
                  </div>
                  <h3 className="text-2xl font-semibold text-white">{tier.name}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#94A0B4]">
                    {tier.summary}
                  </p>
                  <ul className="mt-6 pt-5 border-t border-white/10 space-y-2.5 text-sm text-[#E2E8F0]">
                    {tier.benefits.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <span className="text-[#A3E635] mt-0.5 font-mono" aria-hidden="true">—</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-7">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => navigate(`/hackathons?tier=${tier.slug}`)}
                  >
                    View {tier.name} Hackathons
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works */}
      <section className="border-t border-white/10 py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <h2 className="text-3xl sm:text-4xl font-semibold text-white mb-12">
            How it works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.number} className="pt-5 border-t border-white/15">
                <div className="font-mono tabular-nums text-xs text-[#A3E635] mb-3">
                  {step.number}
                </div>
                <h3 className="text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A0B4]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Upcoming Hackathons */}
      <section className="border-t border-white/10 bg-[#0D1117] py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                Upcoming hackathons
              </h2>
              <p className="mt-3 text-[#94A0B4]">
                Browse Live and Passive sprints across Beginner, Medium, and Intermediate tiers.
              </p>
            </div>
            <Link
              to="/hackathons"
              className="text-sm font-medium text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Browse directory
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {publishedHackathons.slice(0, 6).map((hk) => (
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
                      <span>{hk.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hk.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hk.status}</span>
                      {hk.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#A3E635]">Demo</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-xl font-semibold text-white">{hk.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A0B4]">
                      {hk.shortDescription}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-[#6B7689]">Entry Fee</div>
                        <div className="font-mono tabular-nums text-white font-medium">
                          {formatINR(hk.entryFee)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#6B7689]">Deadline</div>
                        <div className="font-mono tabular-nums text-white">
                          {formatDate(hk.registrationDeadline)}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => navigate(`/hackathons/${hk.slug}`)}
                    >
                      View Details & Register
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Featured Projects */}
      <section className="border-t border-white/10 py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                Featured builder showcase
              </h2>
              <p className="mt-3 text-[#94A0B4] max-w-2xl">
                Only projects where the builder explicitly enabled public showcase consent are displayed.
              </p>
            </div>
            <Link
              to="/showcase"
              className="text-sm font-medium text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              View showcase
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {optedInProjects.slice(0, 3).map((project, idx) => (
              <Card
                key={project.id}
                className={
                  idx === 2
                    ? 'lg:col-span-6 overflow-hidden flex flex-col hover:border-white/20'
                    : 'lg:col-span-3 overflow-hidden flex flex-col hover:border-white/20'
                }
              >
                {isCustomImageUrl(project.image) && (
                  <MediaFrame
                    src={project.image}
                    alt={project.title}
                    aspectClassName={idx === 2 ? 'aspect-[16/9]' : 'aspect-[4/3]'}
                    className="rounded-none"
                  />
                )}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#94A0B4] mb-2">
                      <span>{project.tier}</span>
                      {project.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Sample</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{project.title}</h3>
                    <p className="mt-1.5 text-sm text-[#94A0B4] leading-relaxed">
                      {project.tagline}
                    </p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <Link
                      to={`/showcase/${project.slug}`}
                      className="text-sm font-medium text-[#A3E635] hover:text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      Inspect Project
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Community Achievements */}
      <section className="border-t border-white/10 bg-[#0D1117] py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                Verified community outcomes
              </h2>
              <p className="mt-3 text-[#94A0B4] leading-relaxed">
                All displayed achievements reflect real platform records—zero fabricated testimonials or inflated counts. Verify any issued certificate publicly by its unique code.
              </p>
              <Link to="/verify" className="inline-block mt-5">
                <Button variant="outline" size="sm">Verify a Certificate</Button>
              </Link>
            </div>
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
              <div className="p-5 rounded-xl bg-[#0E1218] border border-white/10">
                <div className="font-mono tabular-nums text-2xl font-medium text-white">
                  {publishedHackathons.length}
                </div>
                <div className="mt-1 text-xs text-[#94A0B4]">Live Events Listed</div>
              </div>
              <div className="p-5 rounded-xl bg-[#0E1218] border border-white/10">
                <div className="font-mono tabular-nums text-2xl font-medium text-white">
                  {winners.length}
                </div>
                <div className="mt-1 text-xs text-[#94A0B4]">Published Winners</div>
              </div>
              <div className="p-5 rounded-xl bg-[#0E1218] border border-white/10 col-span-2 sm:col-span-1">
                <div className="font-mono tabular-nums text-2xl font-medium text-white">
                  {optedInProjects.length}
                </div>
                <div className="mt-1 text-xs text-[#94A0B4]">Opt-In Showcase Projects</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Sponsorship Opportunities */}
      <section className="border-t border-white/10 py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                Partner with young builders
              </h2>
              <p className="mt-3 text-[#94A0B4] max-w-2xl">
                Support prizes, API credits, or custom problem tracks across Beginner, Medium, and Intermediate competitions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => navigate('/support')}>
                Support Legacy Club
              </Button>
              <Button size="sm" onClick={() => navigate('/sponsors')}>
                View Sponsor Packages
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {sponsorPackages.map((pkg) => (
              <div key={pkg.id} className="p-5 rounded-xl bg-[#0E1218] border border-white/10">
                <div className="text-xs text-[#6B7689] mb-1.5">{pkg.tierLabel}</div>
                <h3 className="text-lg font-semibold text-white">{pkg.name}</h3>
                <p className="mt-2 text-sm text-[#94A0B4] leading-relaxed">{pkg.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQs */}
      <section className="border-t border-white/10 bg-[#0D1117] py-20 lg:py-24">
        <div className="max-w-[820px] mx-auto px-5 sm:px-8">
          <h2 className="text-3xl sm:text-4xl font-semibold text-white mb-8">
            Frequently asked questions
          </h2>
          <div className="border-t border-white/10">
            {faqs.map((faq, idx) => (
              <AccordionItem key={faq.id} title={faq.question} defaultOpen={idx === 0}>
                {faq.answer}
              </AccordionItem>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
