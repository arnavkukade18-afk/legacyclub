import * as React from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { VideoPlayer } from '../components/VideoPlayer';

const STORAGE_KEY = 'legacy_club_guide_progress_v1';

interface GuideProgressState {
  checkedIds: string[];
  completedModuleIds: string[];
}

function loadLocalProgress(): GuideProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { checkedIds: [], completedModuleIds: [] };
    const parsed = JSON.parse(raw) as Partial<GuideProgressState>;
    return {
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds : [],
      completedModuleIds: Array.isArray(parsed.completedModuleIds)
        ? parsed.completedModuleIds
        : [],
    };
  } catch {
    return { checkedIds: [], completedModuleIds: [] };
  }
}

export function GuidePage() {
  const { guideModules, videos } = useSiteData();
  const { user } = useAuth();
  const [activeId, setActiveId] = React.useState(guideModules[0]?.id || 'guide-01');
  const [progress, setProgress] = React.useState<GuideProgressState>(loadLocalProgress);
  const [syncedLabel, setSyncedLabel] = React.useState('Saved in this browser');
  const tutorialVideos = React.useMemo(
    () =>
      videos.filter(
        (v) => v.published && v.videoUrl && (v.placement === 'tutorial' || v.placement === 'both')
      ),
    [videos]
  );

  React.useEffect(() => {
    if (!user) {
      setSyncedLabel('Sign in to sync progress across devices');
      return;
    }
    let active = true;
    getDoc(doc(db, 'guide_progress', user.uid))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data() as Partial<GuideProgressState>;
          setProgress({
            checkedIds: Array.isArray(d.checkedIds) ? d.checkedIds : [],
            completedModuleIds: Array.isArray(d.completedModuleIds) ? d.completedModuleIds : [],
          });
          setSyncedLabel('Synced to your account');
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user]);

  const persistProgress = React.useCallback(
    async (next: GuideProgressState) => {
      setProgress(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      if (user) {
        try {
          await setDoc(doc(db, 'guide_progress', user.uid), {
            checkedIds: next.checkedIds.slice(0, 120),
            completedModuleIds: next.completedModuleIds.slice(0, 40),
            updatedAt: new Date().toISOString(),
          });
          setSyncedLabel('Synced to your account');
        } catch {
          setSyncedLabel('Saved locally (sync pending)');
        }
      }
    },
    [user]
  );

  const activeIndex = Math.max(
    0,
    guideModules.findIndex((m) => m.id === activeId)
  );
  const activeModule = guideModules[activeIndex] ?? guideModules[0];
  if (!activeModule) return null;

  const isCompleted = progress.completedModuleIds.includes(activeModule.id);
  const completionPercent = guideModules.length
    ? Math.round((progress.completedModuleIds.length / guideModules.length) * 100)
    : 0;

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Beginner guide
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
            Practical modules taking you from your first hackathon brief to a live, deployed website. {syncedLabel}.
          </p>
        </div>

        <Link to="/hacks" className="shrink-0">
          <Button variant="outline" size="sm">
            Advanced Builder Hacks
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <div className="rounded-xl bg-[#0E1218] border border-white/10 p-5 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3 text-sm mb-2">
            <span className="font-medium text-white">Your progress</span>
            <span className="font-mono tabular-nums text-[#A3E635]">
              {progress.completedModuleIds.length}/{guideModules.length} modules ({completionPercent}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#1E2942] overflow-hidden">
            <div
              className="h-full bg-[#A3E635] transition-all duration-200"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
        {(progress.completedModuleIds.length > 0 || progress.checkedIds.length > 0) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void persistProgress({ checkedIds: [], completedModuleIds: [] })}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Progress
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 space-y-2" aria-label="Guide modules">
          {guideModules.map((mod) => {
            const done = progress.completedModuleIds.includes(mod.id);
            const selected = mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveId(mod.id)}
                className={cn(
                  'w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-3',
                  selected
                    ? 'bg-[#141923] border-[#A3E635] text-white'
                    : 'bg-[#0E1218] border-white/10 text-[#94A0B4] hover:text-white hover:border-white/20'
                )}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="font-mono tabular-nums text-[#A3E635]">{mod.number}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{mod.durationMinutes} min</span>
                  </div>
                  <div className="text-sm font-medium">{mod.title}</div>
                </div>
                {done && (
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#A3E635]/15 text-[#A3E635] shrink-0 mt-0.5"
                    aria-label="Completed"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <Card className="lg:col-span-8 p-6 sm:p-8 space-y-8">
          <div className="pb-6 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-3">
              <span className="font-mono tabular-nums">Module {activeModule.number}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Estimated {activeModule.durationMinutes} minutes
              </span>
              {isCompleted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A3E635]">Completed</span>
                </>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white">
              {activeModule.title}
            </h2>
            <p className="mt-3 text-base text-[#94A0B4] leading-relaxed">
              {activeModule.intro}
            </p>
          </div>

          {activeModule.videoUrl && (
            <section className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#A3E635]">
                {activeModule.videoTitle || 'Video Walkthrough'}
              </div>
              <VideoPlayer
                url={activeModule.videoUrl}
                title={activeModule.videoTitle || activeModule.title}
                className="border-white/15"
              />
            </section>
          )}

          <section>
            <h3 className="text-lg font-semibold text-white mb-4">Step-by-step instructions</h3>
            <ol className="space-y-3">
              {activeModule.steps.map((step, idx) => (
                <li key={step} className="flex items-start gap-3.5 text-sm sm:text-base text-[#E2E8F0]">
                  <span className="font-mono tabular-nums text-xs text-[#A3E635] mt-1 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-xl bg-[#090C10] border border-white/10 p-5">
            <h3 className="text-sm font-semibold text-white mb-2">
              {activeModule.practicalExample.title}
            </h3>
            <p className="text-sm text-[#94A0B4] leading-relaxed">
              {activeModule.practicalExample.body}
            </p>
          </section>

          <section>
            <h3 className="text-lg font-semibold text-white mb-4">Checkpoints</h3>
            <div className="space-y-2.5">
              {activeModule.checkpoints.map((cp) => {
                const checked = progress.checkedIds.includes(cp.id);
                return (
                  <label
                    key={cp.id}
                    className={cn(
                      'flex items-start gap-3 p-3.5 rounded-lg border transition-colors cursor-pointer',
                      checked
                        ? 'bg-[#A3E635]/10 border-[#A3E635]/35 text-white'
                        : 'bg-[#090C10] border-white/10 text-[#94A0B4] hover:border-white/20'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const checkedIds = checked
                          ? progress.checkedIds.filter((id) => id !== cp.id)
                          : [...progress.checkedIds, cp.id];
                        void persistProgress({ ...progress, checkedIds });
                      }}
                      className="mt-1 w-4 h-4 accent-[#A3E635] shrink-0"
                    />
                    <span className="text-sm leading-relaxed">{cp.text}</span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className="pt-6 border-t border-white/10">
            <h3 className="text-sm font-semibold text-[#A3E635] mb-1.5">Done When</h3>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">{activeModule.doneWhen}</p>
          </section>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <Button
              variant={isCompleted ? 'secondary' : 'primary'}
              onClick={() => {
                const completedModuleIds = isCompleted
                  ? progress.completedModuleIds.filter((id) => id !== activeModule.id)
                  : [...progress.completedModuleIds, activeModule.id];
                void persistProgress({ ...progress, completedModuleIds });
              }}
            >
              {isCompleted ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Completed (Click to Undo)
                </>
              ) : (
                'Mark Module Complete'
              )}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={activeIndex === 0}
                onClick={() => setActiveId(guideModules[activeIndex - 1].id)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={activeIndex === guideModules.length - 1}
                onClick={() => setActiveId(guideModules[activeIndex + 1].id)}
              >
                Next Module
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {tutorialVideos.length > 0 && (
        <section className="mt-16 pt-12 border-t border-white/[0.08] space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-2">
              Video Tutorials
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white">
              Watch step-by-step walkthroughs
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tutorialVideos.map((vid) => (
              <Card key={vid.id} className="p-4 sm:p-5 space-y-3 hover:border-white/20">
                <VideoPlayer url={vid.videoUrl} title={vid.title} />
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-[#A3E635]">{vid.category || 'Tutorial'}</span>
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
        </section>
      )}
    </div>
  );
}
