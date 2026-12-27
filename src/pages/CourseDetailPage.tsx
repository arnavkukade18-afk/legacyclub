import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { COURSES } from '../data/coursesData';
import { useAiAssistant } from '../contexts/AiAssistantContext';
import { getCompletedLessons, toggleCompletedLesson } from '../lib/localPrefs';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

export function CourseDetailPage() {
  const { slug } = useParams();
  const course = COURSES.find((c) => c.slug === slug);
  const { openAssistant, setContext } = useAiAssistant();

  const [completed, setCompleted] = React.useState<string[]>(() => getCompletedLessons());
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [slug]);

  const lesson = course?.lessons[activeIndex];

  React.useEffect(() => {
    if (course && lesson) {
      setContext({
        courseTitle: course.title,
        lessonTitle: `${lesson.number}. ${lesson.title}`,
        lessonSummary: lesson.summary,
      });
    }
    return () => setContext(null);
  }, [course, lesson, setContext]);

  if (!course || !lesson) {
    return (
      <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="text-3xl font-semibold text-white">Course not found</h1>
        <p className="mt-3 text-[#94A0B4]">
          This learning track may have been moved or does not exist.
        </p>
        <Link to="/courses" className="inline-block mt-6">
          <Button variant="secondary">Back to Courses</Button>
        </Link>
      </div>
    );
  }

  const completedInCourse = course.lessons.filter((l) => completed.includes(l.id)).length;
  const pct = Math.round((completedInCourse / course.lessons.length) * 100);
  const isDone = completed.includes(lesson.id);

  const handleToggleDone = (id: string) => {
    setCompleted(toggleCompletedLesson(id));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <Link
        to="/courses"
        className="inline-flex items-center gap-2 text-sm text-[#94A0B4] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        All Courses
      </Link>

      <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4] mb-3">
            <span className="font-mono text-[#A3E635]">{course.level} Track</span>
            <span aria-hidden="true">·</span>
            <span>{course.lessons.length} lessons</span>
            <span aria-hidden="true">·</span>
            <span>{course.estimatedHours}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white">{course.title}</h1>
          <p className="mt-3 text-sm sm:text-base text-[#94A0B4] leading-relaxed">
            {course.outcome}
          </p>
        </div>

        <div className="w-full lg:w-64 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94A0B4]">Course progress</span>
            <span className="font-mono tabular-nums text-[#A3E635]">{pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#0E1218] overflow-hidden border border-white/10">
            <div
              className="h-full bg-[#A3E635] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Lessons */}
        <aside className="lg:col-span-4 space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-[#6B7689] px-1 mb-2">
            Lessons ({completedInCourse}/{course.lessons.length})
          </div>
          {course.lessons.map((item, idx) => {
            const done = completed.includes(item.id);
            const active = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3',
                  active
                    ? 'bg-[#141923] border-[#A3E635]/50'
                    : 'bg-[#0E1218] border-white/[0.08] hover:border-white/20'
                )}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#A3E635] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Circle className="w-4 h-4 text-[#6B7689] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono text-[#6B7689]">
                    Lesson {item.number} · {item.durationMinutes} min
                  </div>
                  <div className={cn('text-sm font-medium mt-0.5', active ? 'text-white' : 'text-[#CBD5E1]')}>
                    {item.title}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Lesson Reader */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A3E635] mb-2">
                  <span>Lesson {lesson.number}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#94A0B4]">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {lesson.durationMinutes} min
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                  {lesson.title}
                </h2>
              </div>
              <Button
                variant={isDone ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => handleToggleDone(lesson.id)}
              >
                <Check className={cn('w-4 h-4', isDone && 'text-[#A3E635]')} aria-hidden="true" />
                {isDone ? 'Completed' : 'Mark Complete'}
              </Button>
            </div>

            <p className="text-base leading-relaxed text-[#CBD5E1]">{lesson.summary}</p>

            <div className="space-y-3 pt-4 border-t border-white/[0.08]">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                Key Takeaways
              </h3>
              <ul className="space-y-2.5 text-sm text-[#94A0B4]">
                {lesson.keyPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="text-[#A3E635] font-mono mt-0.5" aria-hidden="true">—</span>
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {lesson.codeExample && (
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#94A0B4]">
                  Example — {lesson.codeExample.title}
                </div>
                <pre className="overflow-x-auto rounded-xl bg-[#090C10] border border-white/10 p-4 font-mono text-xs leading-relaxed text-[#ECFCCB]">
                  <code>{lesson.codeExample.snippet}</code>
                </pre>
              </div>
            )}

            <div className="rounded-xl bg-[#090C10] border border-[#A3E635]/25 p-5 space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#A3E635]">
                Practice Exercise
              </div>
              <p className="text-sm text-[#E2E8F0] leading-relaxed">{lesson.exercise}</p>
            </div>

            {/* AI Tutor Prompts */}
            <div className="rounded-xl bg-[#141923] border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
                  Need help with this lesson?
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    openAssistant({
                      context: {
                        courseTitle: course.title,
                        lessonTitle: `${lesson.number}. ${lesson.title}`,
                        lessonSummary: lesson.summary,
                      },
                    })
                  }
                >
                  <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                  Open AI Chat
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {lesson.aiPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      openAssistant({
                        context: {
                          courseTitle: course.title,
                          lessonTitle: `${lesson.number}. ${lesson.title}`,
                          lessonSummary: lesson.summary,
                        },
                        prompt,
                      })
                    }
                    className="rounded-lg bg-[#090C10] border border-white/10 px-3 py-2 text-xs text-[#E2E8F0] hover:border-[#A3E635]/45 hover:text-white transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Lesson Navigation */}
            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
              <Button
                variant="outline"
                size="sm"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Previous Lesson
              </Button>
              {activeIndex < course.lessons.length - 1 ? (
                <Button
                  size="sm"
                  onClick={() => {
                    if (!isDone) handleToggleDone(lesson.id);
                    setActiveIndex((i) => Math.min(course.lessons.length - 1, i + 1));
                  }}
                >
                  Next Lesson
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              ) : (
                <Link to="/courses">
                  <Button size="sm">Finish Track</Button>
                </Link>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
