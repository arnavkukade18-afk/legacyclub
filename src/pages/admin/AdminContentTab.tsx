import * as React from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminOps';
import { cn, sanitizeId } from '../../lib/utils';
import type {
  BuilderHack,
  CompetitionTier,
  FaqItem,
  GuideModule,
  ShowcaseProject,
  SponsorPackage,
  SponsorRecord,
  VideoTutorialRecord,
} from '../../types/db';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input, Label, Select, Textarea } from '../../components/ui/input';
import { VideoUploadField } from '../../components/admin/VideoUploadField';

interface Props {
  tiers: CompetitionTier[];
  guideModules: GuideModule[];
  builderHacks: BuilderHack[];
  faqs: FaqItem[];
  sponsors: SponsorRecord[];
  sponsorPackages: SponsorPackage[];
  showcase: ShowcaseProject[];
  videos: VideoTutorialRecord[];
  onRefresh: () => Promise<void>;
}

type CmsSection = 'videos' | 'tiers' | 'faqs' | 'guide' | 'hacks' | 'sponsors' | 'packages' | 'showcase';

export function AdminContentTab({
  tiers,
  guideModules,
  builderHacks,
  faqs,
  sponsors,
  sponsorPackages,
  showcase,
  videos,
  onRefresh,
}: Props) {
  const [section, setSection] = React.useState<CmsSection>('videos');
  const [statusMsg, setStatusMsg] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const [tierDrafts, setTierDrafts] = React.useState<CompetitionTier[]>(tiers);
  const [faqDrafts, setFaqDrafts] = React.useState<FaqItem[]>(faqs);
  const [guideDrafts, setGuideDrafts] = React.useState<GuideModule[]>(guideModules);
  const [hackDrafts, setHackDrafts] = React.useState<BuilderHack[]>(builderHacks);
  const [sponsorDrafts, setSponsorDrafts] = React.useState<SponsorRecord[]>(sponsors);
  const [pkgDrafts, setPkgDrafts] = React.useState<SponsorPackage[]>(sponsorPackages);
  const [showcaseDrafts, setShowcaseDrafts] = React.useState<ShowcaseProject[]>(showcase);
  const [videoDrafts, setVideoDrafts] = React.useState<VideoTutorialRecord[]>(videos);

  React.useEffect(() => setTierDrafts(tiers), [tiers]);
  React.useEffect(() => setFaqDrafts(faqs), [faqs]);
  React.useEffect(() => setGuideDrafts(guideModules), [guideModules]);
  React.useEffect(() => setHackDrafts(builderHacks), [builderHacks]);
  React.useEffect(() => setSponsorDrafts(sponsors), [sponsors]);
  React.useEffect(() => setPkgDrafts(sponsorPackages), [sponsorPackages]);
  React.useEffect(() => setShowcaseDrafts(showcase), [showcase]);
  React.useEffect(() => setVideoDrafts(videos), [videos]);

  const saveItem = async (col: string, id: string, data: Record<string, unknown>, label: string) => {
    setSaving(true);
    setStatusMsg('');
    try {
      await setDoc(doc(db, col, id), { ...data, updatedAt: new Date().toISOString() });
      await logAdminAction({
        action: `CMS_UPDATED_${col.toUpperCase()}`,
        entityType: col,
        entityId: id,
        summary: `Updated ${label} (${id}).`,
      });
      await onRefresh();
      setStatusMsg(`Saved ${label} live across the website.`);
    } catch (err) {
      console.error('CMS save failed:', err);
      setStatusMsg(`Failed to save ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (col: string, id: string, label: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, col, id));
      await logAdminAction({
        action: `CMS_DELETED_${col.toUpperCase()}`,
        entityType: col,
        entityId: id,
        summary: `Deleted ${label} (${id}).`,
      });
      await onRefresh();
      setStatusMsg(`Deleted ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Content Management (Edit Anything)</h2>
        <p className="text-sm text-[#94A0B4] mt-1">
          Every change saved here updates the live public website immediately with zero code edits.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1218] rounded-lg border border-white/10 w-fit">
        {(
          [
            ['videos', 'Videos (Home & Tutorials)'],
            ['tiers', 'Tiers'],
            ['faqs', 'FAQs'],
            ['guide', 'Beginner Guide'],
            ['hacks', 'Builder Hacks'],
            ['sponsors', 'Sponsors'],
            ['packages', 'Sponsor Packages'],
            ['showcase', 'Showcase'],
          ] as [CmsSection, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSection(id);
              setStatusMsg('');
            }}
            className={cn(
              'px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors',
              section === id ? 'bg-[#A3E635] text-[#090C10] font-semibold' : 'text-[#94A0B4] hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 px-4 py-2.5 text-sm text-[#ECFCCB]">
          {statusMsg}
        </div>
      )}

      {/* Videos Manager (Homepage & Tutorial Sections) */}
      {section === 'videos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#94A0B4]">
              Upload MP4/WebM/MOV files or paste YouTube/Vimeo/Loom links and place them on the Front Page, Tutorial sections, or both.
            </p>
            <Button
              size="sm"
              onClick={() =>
                setVideoDrafts([
                  {
                    id: `vid_${Date.now()}`,
                    title: 'New Video Tutorial',
                    description: '',
                    videoUrl: '',
                    placement: 'tutorial',
                    durationLabel: '',
                    category: 'Getting Started',
                    order: videoDrafts.length + 1,
                    published: true,
                    createdAt: new Date().toISOString(),
                  },
                  ...videoDrafts,
                ])
              }
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Video
            </Button>
          </div>

          {videoDrafts.length === 0 ? (
            <Card className="p-8 text-center space-y-2">
              <div className="text-base font-medium text-white">No videos uploaded yet</div>
              <p className="text-sm text-[#94A0B4]">
                Click &ldquo;Add Video&rdquo; above to upload a tutorial or front-page showcase video.
              </p>
            </Card>
          ) : (
            videoDrafts.map((vid, idx) => (
              <Card key={vid.id} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <Label>Video Title</Label>
                    <Input
                      value={vid.title}
                      placeholder="e.g., Build & Deploy Your First Site in 10 Minutes"
                      onChange={(e) => {
                        const next = [...videoDrafts];
                        next[idx] = { ...vid, title: e.target.value };
                        setVideoDrafts(next);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Where to Show</Label>
                    <Select
                      value={vid.placement}
                      onChange={(e) => {
                        const next = [...videoDrafts];
                        next[idx] = {
                          ...vid,
                          placement: e.target.value as VideoTutorialRecord['placement'],
                        };
                        setVideoDrafts(next);
                      }}
                    >
                      <option value="tutorial">Tutorial Sections (Courses & Guide)</option>
                      <option value="homepage">Front Page Only</option>
                      <option value="both">Both Front Page & Tutorials</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Duration (optional)</Label>
                    <Input
                      value={vid.durationLabel || ''}
                      placeholder="e.g., 6:40"
                      onChange={(e) => {
                        const next = [...videoDrafts];
                        next[idx] = { ...vid, durationLabel: e.target.value };
                        setVideoDrafts(next);
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <Label>Description</Label>
                    <Textarea
                      value={vid.description}
                      placeholder="Brief description of what builders will learn or see..."
                      className="min-h-[68px]"
                      onChange={(e) => {
                        const next = [...videoDrafts];
                        next[idx] = { ...vid, description: e.target.value };
                        setVideoDrafts(next);
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label>Category</Label>
                      <Input
                        value={vid.category || ''}
                        placeholder="e.g., Vibe Coding"
                        onChange={(e) => {
                          const next = [...videoDrafts];
                          next[idx] = { ...vid, category: e.target.value };
                          setVideoDrafts(next);
                        }}
                      />
                    </div>
                    <div>
                      <Label>Sort Order</Label>
                      <Input
                        type="number"
                        value={vid.order}
                        onChange={(e) => {
                          const next = [...videoDrafts];
                          next[idx] = { ...vid, order: Number(e.target.value) || 1 };
                          setVideoDrafts(next);
                        }}
                      />
                    </div>
                  </div>
                </div>

                <VideoUploadField
                  label="Upload Video or Paste Link"
                  folder="tutorials"
                  value={vid.videoUrl}
                  onChange={(url) => {
                    const next = [...videoDrafts];
                    next[idx] = { ...vid, videoUrl: url };
                    setVideoDrafts(next);
                  }}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                  <label className="flex items-center gap-2 text-xs text-[#E2E8F0]">
                    <input
                      type="checkbox"
                      checked={vid.published}
                      onChange={(e) => {
                        const next = [...videoDrafts];
                        next[idx] = { ...vid, published: e.target.checked };
                        setVideoDrafts(next);
                      }}
                      className="accent-[#A3E635]"
                    />
                    Published (visible on live website)
                  </label>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void deleteItem('video_tutorials', vid.id, vid.title)}
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      disabled={saving || !vid.title.trim() || !vid.videoUrl.trim()}
                      onClick={() =>
                        void saveItem(
                          'video_tutorials',
                          vid.id,
                          {
                            ...vid,
                            title: vid.title.trim(),
                            videoUrl: vid.videoUrl.trim(),
                          },
                          vid.title
                        )
                      }
                    >
                      Save Video
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tiers Editor */}
      {section === 'tiers' && (
        <div className="space-y-5">
          {tierDrafts.map((tier, idx) => (
            <Card key={tier.id} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Tier Name</Label>
                  <Input
                    value={tier.name}
                    onChange={(e) => {
                      const next = [...tierDrafts];
                      next[idx] = { ...tier, name: e.target.value };
                      setTierDrafts(next);
                    }}
                  />
                </div>
                <div>
                  <Label>Entry Display Label</Label>
                  <Input
                    value={tier.entryDisplay}
                    onChange={(e) => {
                      const next = [...tierDrafts];
                      next[idx] = { ...tier, entryDisplay: e.target.value };
                      setTierDrafts(next);
                    }}
                  />
                </div>
                <div>
                  <Label>Image URL/Path</Label>
                  <Input
                    value={tier.image}
                    onChange={(e) => {
                      const next = [...tierDrafts];
                      next[idx] = { ...tier, image: e.target.value };
                      setTierDrafts(next);
                    }}
                  />
                </div>
              </div>
              <div>
                <Label>Summary</Label>
                <Textarea
                  value={tier.summary}
                  className="min-h-[75px]"
                  onChange={(e) => {
                    const next = [...tierDrafts];
                    next[idx] = { ...tier, summary: e.target.value };
                    setTierDrafts(next);
                  }}
                />
              </div>
              <div>
                <Label>Benefits (1 per line)</Label>
                <Textarea
                  value={tier.benefits.join('\n')}
                  className="min-h-[90px]"
                  onChange={(e) => {
                    const next = [...tierDrafts];
                    next[idx] = { ...tier, benefits: e.target.value.split('\n').filter(Boolean) };
                    setTierDrafts(next);
                  }}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void saveItem('tiers', tier.id, { ...tier, order: idx + 1 }, `Tier ${tier.name}`)}
                >
                  Save {tier.name}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* FAQs Editor */}
      {section === 'faqs' && (
        <div className="space-y-4">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setFaqDrafts([
                ...faqDrafts,
                { id: `faq_${Date.now()}`, question: 'New Question?', answer: 'Answer text...' },
              ])
            }
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add FAQ
          </Button>
          {faqDrafts.map((faq, idx) => (
            <Card key={faq.id} className="p-5 space-y-3">
              <Input
                value={faq.question}
                onChange={(e) => {
                  const next = [...faqDrafts];
                  next[idx] = { ...faq, question: e.target.value };
                  setFaqDrafts(next);
                }}
              />
              <Textarea
                value={faq.answer}
                className="min-h-[80px]"
                onChange={(e) => {
                  const next = [...faqDrafts];
                  next[idx] = { ...faq, answer: e.target.value };
                  setFaqDrafts(next);
                }}
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void deleteItem('faqs', faq.id, faq.question)}
                >
                  <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void saveItem('faqs', faq.id, { ...faq }, 'FAQ')}
                >
                  Save FAQ
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Guide Modules Editor */}
      {section === 'guide' && (
        <div className="space-y-4">
          {guideDrafts.map((mod, idx) => (
            <Card key={mod.id} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={mod.number}
                  onChange={(e) => {
                    const next = [...guideDrafts];
                    next[idx] = { ...mod, number: e.target.value };
                    setGuideDrafts(next);
                  }}
                />
                <Input
                  value={mod.title}
                  onChange={(e) => {
                    const next = [...guideDrafts];
                    next[idx] = { ...mod, title: e.target.value };
                    setGuideDrafts(next);
                  }}
                />
                <Input
                  type="number"
                  value={mod.durationMinutes}
                  onChange={(e) => {
                    const next = [...guideDrafts];
                    next[idx] = { ...mod, durationMinutes: Number(e.target.value) };
                    setGuideDrafts(next);
                  }}
                />
              </div>
              <Textarea
                value={mod.intro}
                className="min-h-[70px]"
                onChange={(e) => {
                  const next = [...guideDrafts];
                  next[idx] = { ...mod, intro: e.target.value };
                  setGuideDrafts(next);
                }}
              />
              <Textarea
                value={mod.doneWhen}
                className="min-h-[60px]"
                onChange={(e) => {
                  const next = [...guideDrafts];
                  next[idx] = { ...mod, doneWhen: e.target.value };
                  setGuideDrafts(next);
                }}
              />
              <div className="pt-3 border-t border-white/[0.08] space-y-3">
                <div>
                  <Label>Module Tutorial Video Title (optional)</Label>
                  <Input
                    value={mod.videoTitle || ''}
                    placeholder={`Walkthrough: ${mod.title}`}
                    onChange={(e) => {
                      const next = [...guideDrafts];
                      next[idx] = { ...mod, videoTitle: e.target.value };
                      setGuideDrafts(next);
                    }}
                  />
                </div>
                <VideoUploadField
                  label="Attach Tutorial Video to This Module"
                  folder="guides"
                  value={mod.videoUrl || ''}
                  showPreview={false}
                  onChange={(url) => {
                    const next = [...guideDrafts];
                    next[idx] = { ...mod, videoUrl: url };
                    setGuideDrafts(next);
                  }}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void saveItem('guide_modules', mod.id, { ...mod }, mod.title)}
                >
                  Save Module
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Builder Hacks Editor */}
      {section === 'hacks' && (
        <div className="space-y-4">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setHackDrafts([
                ...hackDrafts,
                {
                  id: `hack_${Date.now()}`,
                  number: `0${hackDrafts.length + 1}`,
                  title: 'New Builder Hack',
                  tierFocus: 'Medium & Intermediate',
                  principle: 'Short principle.',
                  whyItMatters: 'Why it helps.',
                  exampleTitle: 'Practical Example',
                  exampleBody: 'Concrete scenario.',
                },
              ])
            }
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Builder Hack
          </Button>
          {hackDrafts.map((hack, idx) => (
            <Card key={hack.id} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={hack.number}
                  onChange={(e) => {
                    const next = [...hackDrafts];
                    next[idx] = { ...hack, number: e.target.value };
                    setHackDrafts(next);
                  }}
                />
                <Input
                  value={hack.title}
                  onChange={(e) => {
                    const next = [...hackDrafts];
                    next[idx] = { ...hack, title: e.target.value };
                    setHackDrafts(next);
                  }}
                />
                <Input
                  value={hack.principle}
                  onChange={(e) => {
                    const next = [...hackDrafts];
                    next[idx] = { ...hack, principle: e.target.value };
                    setHackDrafts(next);
                  }}
                />
              </div>
              <Textarea
                value={hack.exampleBody}
                className="min-h-[75px]"
                onChange={(e) => {
                  const next = [...hackDrafts];
                  next[idx] = { ...hack, exampleBody: e.target.value };
                  setHackDrafts(next);
                }}
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => void deleteItem('builder_hacks', hack.id, hack.title)}>
                  <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                </Button>
                <Button size="sm" disabled={saving} onClick={() => void saveItem('builder_hacks', hack.id, { ...hack }, hack.title)}>
                  Save Hack
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Sponsors Editor */}
      {section === 'sponsors' && (
        <div className="space-y-4">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setSponsorDrafts([
                ...sponsorDrafts,
                {
                  id: `sp_${Date.now()}`,
                  name: 'New Sponsor',
                  packageName: 'Track Sponsor',
                  description: 'Sponsor description.',
                  websiteUrl: 'https://example.com',
                  status: 'Confirmed',
                  isDemo: false,
                },
              ])
            }
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Sponsor
          </Button>
          {sponsorDrafts.map((sp, idx) => (
            <Card key={sp.id} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Input
                  value={sp.name}
                  placeholder="Sponsor name"
                  onChange={(e) => {
                    const next = [...sponsorDrafts];
                    next[idx] = { ...sp, name: e.target.value };
                    setSponsorDrafts(next);
                  }}
                />
                <Input
                  value={sp.packageName}
                  placeholder="Package"
                  onChange={(e) => {
                    const next = [...sponsorDrafts];
                    next[idx] = { ...sp, packageName: e.target.value };
                    setSponsorDrafts(next);
                  }}
                />
                <Input
                  value={sp.websiteUrl}
                  placeholder="https://..."
                  onChange={(e) => {
                    const next = [...sponsorDrafts];
                    next[idx] = { ...sp, websiteUrl: e.target.value };
                    setSponsorDrafts(next);
                  }}
                />
                <Select
                  value={sp.status}
                  onChange={(e) => {
                    const next = [...sponsorDrafts];
                    next[idx] = { ...sp, status: e.target.value as 'Confirmed' | 'Paid' };
                    setSponsorDrafts(next);
                  }}
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Paid">Paid</option>
                </Select>
              </div>
              <Textarea
                value={sp.description}
                className="min-h-[65px]"
                onChange={(e) => {
                  const next = [...sponsorDrafts];
                  next[idx] = { ...sp, description: e.target.value };
                  setSponsorDrafts(next);
                }}
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => void deleteItem('sponsors', sp.id, sp.name)}>
                  <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                </Button>
                <Button size="sm" disabled={saving} onClick={() => void saveItem('sponsors', sp.id, { ...sp }, sp.name)}>
                  Save Sponsor
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Sponsor Packages Editor */}
      {section === 'packages' && (
        <div className="space-y-4">
          {pkgDrafts.map((pkg, idx) => (
            <Card key={pkg.id} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={pkg.name}
                  onChange={(e) => {
                    const next = [...pkgDrafts];
                    next[idx] = { ...pkg, name: e.target.value };
                    setPkgDrafts(next);
                  }}
                />
                <Input
                  value={pkg.tierLabel}
                  onChange={(e) => {
                    const next = [...pkgDrafts];
                    next[idx] = { ...pkg, tierLabel: e.target.value };
                    setPkgDrafts(next);
                  }}
                />
                <Input
                  value={pkg.suggestedRange}
                  onChange={(e) => {
                    const next = [...pkgDrafts];
                    next[idx] = { ...pkg, suggestedRange: e.target.value };
                    setPkgDrafts(next);
                  }}
                />
              </div>
              <Textarea
                value={pkg.summary}
                className="min-h-[65px]"
                onChange={(e) => {
                  const next = [...pkgDrafts];
                  next[idx] = { ...pkg, summary: e.target.value };
                  setPkgDrafts(next);
                }}
              />
              <Textarea
                value={pkg.deliverables.join('\n')}
                className="min-h-[80px]"
                onChange={(e) => {
                  const next = [...pkgDrafts];
                  next[idx] = { ...pkg, deliverables: e.target.value.split('\n').filter(Boolean) };
                  setPkgDrafts(next);
                }}
              />
              <div className="flex justify-end">
                <Button size="sm" disabled={saving} onClick={() => void saveItem('sponsor_packages', pkg.id, { ...pkg }, pkg.name)}>
                  Save Package
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Showcase Editor */}
      {section === 'showcase' && (
        <div className="space-y-4">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setShowcaseDrafts([
                ...showcaseDrafts,
                {
                  id: `proj_${Date.now()}`,
                  slug: `project-${Date.now()}`,
                  title: 'New Showcase Project',
                  tagline: 'Short tagline.',
                  description: 'Project overview.',
                  builderName: 'Builder Name',
                  builderRole: 'Developer',
                  city: 'India',
                  hackathonSlug: 'beginner-website-challenge',
                  hackathonTitle: 'Beginner Website Challenge',
                  tier: 'Beginner',
                  image: '',
                  liveUrl: 'https://example.com',
                  githubUrl: 'https://github.com',
                  demoVideoUrl: 'https://example.com',
                  achievements: [],
                  badges: [],
                  publicShowcaseConsent: true,
                  isDemo: false,
                },
              ])
            }
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Showcase Entry
          </Button>
          {showcaseDrafts.map((proj, idx) => (
            <Card key={proj.id} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={proj.title}
                  onChange={(e) => {
                    const next = [...showcaseDrafts];
                    next[idx] = { ...proj, title: e.target.value, slug: sanitizeId(proj.slug || e.target.value) };
                    setShowcaseDrafts(next);
                  }}
                />
                <Input
                  value={proj.builderName}
                  onChange={(e) => {
                    const next = [...showcaseDrafts];
                    next[idx] = { ...proj, builderName: e.target.value };
                    setShowcaseDrafts(next);
                  }}
                />
                <Input
                  value={proj.tier}
                  onChange={(e) => {
                    const next = [...showcaseDrafts];
                    next[idx] = { ...proj, tier: e.target.value as ShowcaseProject['tier'] };
                    setShowcaseDrafts(next);
                  }}
                />
              </div>
              <Textarea
                value={proj.tagline}
                className="min-h-[60px]"
                onChange={(e) => {
                  const next = [...showcaseDrafts];
                  next[idx] = { ...proj, tagline: e.target.value };
                  setShowcaseDrafts(next);
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[#E2E8F0]">
                  <input
                    type="checkbox"
                    checked={proj.publicShowcaseConsent}
                    onChange={(e) => {
                      const next = [...showcaseDrafts];
                      next[idx] = { ...proj, publicShowcaseConsent: e.target.checked };
                      setShowcaseDrafts(next);
                    }}
                    className="accent-[#A3E635]"
                  />
                  Public showcase consent enabled
                </label>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => void deleteItem('showcase', proj.id, proj.title)}>
                    <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                  </Button>
                  <Button size="sm" disabled={saving} onClick={() => void saveItem('showcase', proj.id, { ...proj }, proj.title)}>
                    Save Project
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
