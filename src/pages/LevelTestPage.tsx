import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { cn } from '../lib/utils';

type LevelResult = 'Beginner' | 'Medium' | 'Intermediate';

interface QuizQuestion {
  id: string;
  topic: 'AI Basics' | 'AI Tools' | 'Website Basics';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const STORAGE_KEY = 'legacyclub_level_test_result';

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Website Basics',
    question: 'What is a "domain name" for a website?',
    options: [
      'The human-readable web address like legacyclub.in',
      'The password used to log into a computer',
      'A type of image file used on landing pages',
      'The code editor used to write HTML',
    ],
    correctIndex: 0,
    explanation: 'A domain name is the easy-to-remember address visitors type in their browser to reach your site.',
  },
  {
    id: 'q2',
    topic: 'Website Basics',
    question: 'What does "web hosting" actually do?',
    options: [
      'It designs your logo automatically',
      'It stores your website files on a server so anyone online can open it',
      'It checks your spelling in code comments',
      'It replaces your browser history',
    ],
    correctIndex: 1,
    explanation: 'Hosting keeps your website files online 24/7 on a server so people anywhere can visit your URL.',
  },
  {
    id: 'q3',
    topic: 'AI Basics',
    question: 'What gives you the best results when asking an AI tool to build a feature?',
    options: [
      'Writing just one word like "website"',
      'Giving a clear goal, who it is for, and the exact steps you want',
      'Repeating the same message ten times',
      'Copying random errors without explaining what happened',
    ],
    correctIndex: 1,
    explanation: 'Clear, specific prompts with your goal and constraints produce far cleaner and more useful results.',
  },
  {
    id: 'q4',
    topic: 'AI Tools',
    question: 'Tools like Lovable, Base44, and Emergent are mainly designed to help you:',
    options: [
      'Turn plain-English prompts directly into working web apps quickly',
      'Replace Wi-Fi routers with software',
      'Edit only audio files for podcasts',
      'Buy physical laptops online',
    ],
    correctIndex: 0,
    explanation: 'High-end AI app builders turn structured prompts into full-stack web apps you can preview and refine.',
  },
  {
    id: 'q5',
    topic: 'AI Tools',
    question: 'When combining AI tools, what are Claude, ChatGPT, and Gemini best used for?',
    options: [
      'Only changing monitor brightness',
      'Planning ideas, writing and debugging code, and explaining concepts',
      'Registering physical street addresses',
      'Formatting USB drives',
    ],
    correctIndex: 1,
    explanation: 'Core AI models help you plan your MVP, understand code, debug errors, and write documentation.',
  },
  {
    id: 'q6',
    topic: 'AI Basics',
    question: 'What does an "AI hallucination" mean?',
    options: [
      'When your computer screen turns off automatically',
      'When an AI confidently generates something wrong or made up',
      'When a website loads very quickly',
      'When a button changes color on hover',
    ],
    correctIndex: 1,
    explanation: 'AI can sometimes sound sure while being wrong — always test your app and double-check key facts.',
  },
  {
    id: 'q7',
    topic: 'Website Basics',
    question: 'Why do developers push their code to GitHub before a hackathon ends?',
    options: [
      'To safely back up source code, track changes, and share a repo link',
      'To make their laptop battery charge faster',
      'To hide their project from judges completely',
      'To convert PDFs into PNG images',
    ],
    correctIndex: 0,
    explanation: 'GitHub keeps version history safe, lets teams collaborate, and provides the source link needed for submissions.',
  },
  {
    id: 'q8',
    topic: 'Website Basics',
    question: 'What is the safest place to store private API keys in a web app?',
    options: [
      'Inside a public button label on the homepage',
      'In server-side environment variables that users cannot see',
      'Inside a public GitHub README file',
      'Inside the website domain name',
    ],
    correctIndex: 1,
    explanation: 'Private API keys should always stay on the backend using environment variables so nobody can steal them.',
  },
];

function getLevelInfo(score: number): {
  level: LevelResult;
  headline: string;
  summary: string;
  recommendedPath: string;
  recommendedLabel: string;
  registerHref: string;
} {
  if (score <= 3) {
    return {
      level: 'Beginner',
      headline: 'Start strong with the Beginner tier',
      summary:
        'You are just getting started with AI tools and website basics — which is the best place to be. Our Beginner hackathons and guides are built to help you ship your first live site step by step.',
      recommendedPath: '/vibe-coding',
      recommendedLabel: 'Read the Vibe Coding Guide',
      registerHref: '/hackathons?tier=Beginner',
    };
  }
  if (score <= 6) {
    return {
      level: 'Medium',
      headline: 'You are ready for the Medium tier',
      summary:
        'You already know the fundamentals of websites and AI tools. Medium hackathons let you build complete multi-page products and polish real workflows with vibe coding.',
      recommendedPath: '/courses',
      recommendedLabel: 'Explore Builder Courses',
      registerHref: '/hackathons?tier=Medium',
    };
  }
  return {
    level: 'Intermediate',
    headline: 'Jump into the Intermediate tier',
    summary:
      'Solid grasp of AI workflows, app builders, and web security fundamentals. You are ready for full-stack Intermediate sprints where you ship production-style products.',
    recommendedPath: '/hacks',
    recommendedLabel: 'Explore Builder Hacks',
    registerHref: '/hackathons?tier=Intermediate',
  };
}

export function LevelTestPage() {
  const navigate = useNavigate();
  const [step, setStep] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const current = QUESTIONS[step];
  const answeredCount = Object.keys(answers).length;
  const selected = current ? answers[current.id] : undefined;

  const score = React.useMemo(() => {
    return QUESTIONS.reduce((sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  }, [answers]);

  const result = getLevelInfo(score);

  const handleSelect = (optionIdx: number) => {
    if (!current) return;
    setAnswers((prev) => ({ ...prev, [current.id]: optionIdx }));
  };

  const handleFinish = () => {
    setSubmitted(true);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          level: result.level,
          score,
          total: QUESTIONS.length,
          completedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setStep(0);
    setSubmitted(false);
  };

  return (
    <div className="max-w-[760px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-3">
          Quick Level Check
        </p>
        <h1 className="text-3xl sm:text-5xl font-semibold text-white">
          Find your builder level
        </h1>
        <p className="mt-3 text-base text-[#94A0B4] leading-relaxed">
          Answer 8 simple questions about AI, vibe coding tools, and website basics like domains and hosting. Takes under 2 minutes — then register straight into the right tier.
        </p>
      </div>

      {!submitted ? (
        <Card className="p-6 sm:p-8 space-y-7">
          {/* Progress */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono text-[#94A0B4]">
              <span>
                Question {step + 1} of {QUESTIONS.length} · {current.topic}
              </span>
              <span className="tabular-nums text-[#E2E8F0]">
                {answeredCount}/{QUESTIONS.length} answered
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#090C10] overflow-hidden border border-white/[0.08]">
              <div
                className="h-full bg-[#A3E635] transition-all duration-200"
                style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question */}
          <div className="space-y-5">
            <h2 className="text-xl sm:text-2xl font-semibold text-white leading-snug">
              {current.question}
            </h2>

            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const isSelected = selected === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(idx)}
                    className={cn(
                      'w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-base transition-colors cursor-pointer flex items-start gap-3',
                      isSelected
                        ? 'bg-[#A3E635]/10 border-[#A3E635]/60 text-white'
                        : 'bg-[#090C10] border-white/[0.08] text-[#CBD5E1] hover:border-white/25 hover:text-white'
                    )}
                  >
                    <span
                      className={cn(
                        'font-mono text-xs mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0',
                        isSelected
                          ? 'bg-[#A3E635] border-[#A3E635] text-[#090C10] font-bold'
                          : 'border-white/20 text-[#94A0B4]'
                      )}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation */}
          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </Button>

            {step < QUESTIONS.length - 1 ? (
              <Button
                size="sm"
                disabled={selected === undefined}
                onClick={() => setStep((s) => Math.min(QUESTIONS.length - 1, s + 1))}
              >
                Next Question
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={selected === undefined}
                onClick={handleFinish}
              >
                See My Level
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Result Summary */}
          <Card className="p-6 sm:p-8 border-[#A3E635]/35 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635] mb-1.5">
                  Your Recommended Level
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                  {result.level}
                </h2>
              </div>
              <div className="rounded-xl bg-[#090C10] border border-white/10 px-5 py-3 text-center">
                <div className="text-[11px] font-mono text-[#6B7689]">SCORE</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-white">
                  {score}/{QUESTIONS.length}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-white">{result.headline}</h3>
              <p className="text-sm sm:text-base text-[#94A0B4] leading-relaxed">
                {result.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate(result.registerHref)}>
                Register for {result.level} Hackathons
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigate('/auth')}>
                Create Free Account
              </Button>
              <Button variant="outline" size="sm" onClick={handleRetake}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Retake
              </Button>
            </div>

            <div className="text-xs text-[#94A0B4]">
              Want to brush up first?{' '}
              <Link to={result.recommendedPath} className="text-white underline underline-offset-4 decoration-[#A3E635] hover:text-[#BEF264]">
                {result.recommendedLabel}
              </Link>
            </div>
          </Card>

          {/* Simple Answer Review */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Quick review</h3>
            <div className="space-y-3">
              {QUESTIONS.map((q, idx) => {
                const picked = answers[q.id];
                const isCorrect = picked === q.correctIndex;
                return (
                  <Card key={q.id} className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-medium text-white">
                        {idx + 1}. {q.question}
                      </div>
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#A3E635] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#94A0B4] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-xs text-[#E2E8F0]">
                      Correct answer: <span className="text-[#A3E635]">{q.options[q.correctIndex]}</span>
                    </div>
                    <p className="text-xs text-[#94A0B4] leading-relaxed">{q.explanation}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
