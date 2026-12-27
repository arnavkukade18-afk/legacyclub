import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Bot, Clock, Sparkles } from 'lucide-react';
import { COURSES } from '../data/coursesData';
import { useAiAssistant } from '../contexts/AiAssistantContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { getCompletedLessons } from '../lib/localPrefs';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { VideoPlayer } from '../components/VideoPlayer';

export function CoursesPage() {
  const [completed] = React.useState<string[]>(() => getCompletedLessons());
  const { openAssistant } = useAiAssistant();
  const { videos } = useSiteData();
  const tutorialVideos = React.useMemo(
    () =>
      videos.filter(
        (v) => v.published && v.videoUrl && (v.placement === 'tutorial' || v.placement === 'both')
      ),
    [videos]
  );

  const totalLessons = React.useMemo(
    () => COURSES.reduce((sum, c) => sum + c.lessons.length, 0),
    []
  );
  const completedCount = React.useMemo(
    () =>
      COURSES.reduce(
        (sum, c) => sum + c.lessons.filter((l) => completed.includes(l.id)).length,
        0
      ),
    [completed]
  );

  return (
    <div>
      <section className="bg-check-grid border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-3">
                Learning Tracks
              </p>
              <h1 className="text-4xl sm:text-5xl font-semibold text-white">
                Builder courses
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
                Practical, bite-sized courses taking you from HTML & CSS to shipping full-stack SaaS products — paired with an AI tutor in the bottom-right corner whenever you get stuck.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="rounded-xl bg-[#0E1218] border border-white/10 px-5 py-3.5 text-left">
                <div className="text-xs text-[#6B7689]">Your Progress</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-white mt-0.5">
                  {completedCount}/{totalLessons} lessons
                </div>
              </div>
              <Button
                size="lg"
                onClick={() =>
                  openAssistant({
                    context: { page: 'Courses Catalog' },
                    prompt: 'Help me pick the right Legacy Club course based on beginner web development.',
                  })
                }
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                Ask AI Tutor
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-10">
        {/* Featured Vibe Coding Guide Banner */}
        <Card className="p-6 sm:p-8 border-[#A3E635]/35 bg-[#0E1218] bg-check-grid-subtle flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#A3E635]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Featured Guide
            </div>
            <h2 className="text-2xl font-semibold text-white">
              Master AI Vibe Coding
            </h2>
            <p className="text-sm text-[#94A0B4] leading-relaxed">
              Learn how to build real products with Claude, Gemini, ChatGPT, Lovable, Emergent, and Base44 — with copy-paste prompts, workflow rules, and side-by-side comparisons.
            </p>
          </div>
          <Link to="/vibe-coding" className="shrink-0">
            <Button size="lg">
              Open Vibe Coding Guide
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>
        </Card>

        {/* Admin-Uploaded Tutorial Videos */}
        {tutorialVideos.length > 0 && (
          <section className="space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-1.5">
                Video Tutorials
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                Guided video walkthroughs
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

        {/* Course Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {COURSES.map((course) => {
            const done = course.lessons.filter((l) => completed.includes(l.id)).length;
            const pct = Math.round((done / course.lessons.length) * 100);
            return (
              <Card
                key={course.id}
                className="p-6 flex flex-col justify-between gap-6 hover:border-white/20"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#A3E635]">{course.level}</span>
                    <span className="inline-flex items-center gap-1.5 text-[#94A0B4]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {course.estimatedHours}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white leading-snug">
                      {course.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#94A0B4] leading-relaxed">
                      {course.shortDescription}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {course.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] font-mono text-[#CBD5E1] px-2 py-0.5 rounded bg-[#090C10] border border-white/[0.08]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#94A0B4]">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        {course.lessons.length} lessons
                      </span>
                      <span className="font-mono tabular-nums text-white">
                        {done}/{course.lessons.length} done
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#090C10] overflow-hidden border border-white/[0.06]">
                      <div
                        className="h-full bg-[#A3E635] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <Link to={`/courses/${course.slug}`} className="block">
                    <Button variant={done > 0 ? 'secondary' : 'primary'} size="sm" className="w-full">
                      {done === course.lessons.length
                        ? 'Review Course'
                        : done > 0
                        ? 'Continue Course'
                        : 'Start Course'}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>

        <p className="text-xs text-[#6B7689]">
          Lesson progress is saved locally in your browser. Use the AI Assistant orb in the bottom-right corner for instant explanations, code help, or quizzes while studying.
        </p>
      </div>
    </div>
  );
}
