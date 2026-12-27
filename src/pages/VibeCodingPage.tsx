import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { useAiAssistant } from '../contexts/AiAssistantContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

function ClaudeLogo() {
  return (
    <div className="w-16 h-16 rounded-2xl bg-[#D97757] flex items-center justify-center shrink-0 shadow-lg shadow-[#D97757]/15">
      <svg width="38" height="38" viewBox="0 0 64 64" fill="none" aria-label="Claude logo">
        <path
          d="M32 7L35.4 25.2L46.4 10.6L39.8 27.6L55.2 21L41.4 31.6L57 35.6L40.6 36.8L51.4 49.4L36.8 40.4L37.4 57L31.4 41.2L22.2 55.6L26.8 39.2L10.6 46.8L24.2 35.4L7 32L24.4 29.2L11.6 17.6L27.2 26.2L22.8 9.2L30.8 24.8L32 7Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

function GeminiLogo() {
  return (
    <div className="w-16 h-16 rounded-2xl bg-[#090C10] border border-white/10 flex items-center justify-center shrink-0 shadow-lg">
      <svg width="42" height="42" viewBox="0 0 64 64" fill="none" aria-label="Gemini logo">
        <defs>
          <linearGradient id="geminiGradVibe" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3D3D" />
            <stop offset="28%" stopColor="#FBBF24" />
            <stop offset="56%" stopColor="#22C55E" />
            <stop offset="85%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <path
          d="M32 4C34 22 42 30 60 32C42 34 34 42 32 60C30 42 22 34 4 32C22 30 30 22 32 4Z"
          fill="url(#geminiGradVibe)"
        />
      </svg>
    </div>
  );
}

function ChatGptLogo() {
  return (
    <div className="h-16 px-4 rounded-2xl bg-white flex items-center justify-center gap-2.5 shrink-0 shadow-lg">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-label="ChatGPT logo">
        <path
          d="M21.5 11.2a4.6 4.6 0 0 0-.4-3.8 4.7 4.7 0 0 0-5.1-2.2A4.6 4.6 0 0 0 12.5 3a4.7 4.7 0 0 0-4.5 3.3A4.6 4.6 0 0 0 4.9 8.5a4.7 4.7 0 0 0 .6 5.5 4.6 4.6 0 0 0 .4 3.8 4.7 4.7 0 0 0 5.1 2.2 4.6 4.6 0 0 0 3.5 1.9 4.7 4.7 0 0 0 4.5-3.3 4.6 4.6 0 0 0 3.1-2.2 4.7 4.7 0 0 0-.6-5.2Z"
          stroke="#090C10"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="12" r="2.6" stroke="#090C10" strokeWidth="1.6" />
      </svg>
      <span className="font-sans font-bold text-[#090C10] text-lg tracking-tight">ChatGPT</span>
    </div>
  );
}

function LovableLogo() {
  return (
    <div className="w-16 h-16 rounded-2xl bg-[#141414] border border-white/10 flex items-center justify-center shrink-0 shadow-lg">
      <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-label="Lovable logo">
        <defs>
          <linearGradient id="lovableGradVibe" x1="8" y1="40" x2="40" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="38%" stopColor="#A855F7" />
            <stop offset="68%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <path
          d="M12 40V14C12 9.58 15.58 6 20 6C24.42 6 28 9.58 28 14V20H34C38.42 20 42 23.58 42 28C42 32.42 38.42 36 34 36H22L12 40Z"
          fill="url(#lovableGradVibe)"
        />
      </svg>
    </div>
  );
}

function EmergentLogo() {
  return (
    <div className="h-16 px-4 rounded-2xl bg-black border border-white/15 flex items-center justify-center shrink-0 shadow-lg">
      <span className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-[#67E8F9] via-[#38BDF8] to-[#3B82F6] bg-clip-text text-transparent">
        emergent
      </span>
    </div>
  );
}

function Base44Logo() {
  return (
    <div className="h-16 px-4 rounded-2xl bg-[#090C10] border border-[#A3E635]/40 flex items-center justify-center shrink-0">
      <span className="font-mono text-base font-bold tracking-wider text-[#A3E635]">
        BASE44
      </span>
    </div>
  );
}

interface ToolGuide {
  id: string;
  name: string;
  category: 'Core AI Model' | 'High-End App Builder';
  tagline: string;
  logo: React.ReactNode;
  bestFor: string;
  strengths: string[];
  watchOut: string;
  proTip: string;
}

const TOOLS: ToolGuide[] = [
  {
    id: 'claude',
    name: 'Claude',
    category: 'Core AI Model',
    tagline: 'Precision coding, clean refactoring, and architectural clarity.',
    logo: <ClaudeLogo />,
    bestFor: 'Full-stack code generation, debugging tricky TypeScript/React bugs, and clean file edits.',
    strengths: [
      'Writes unusually readable, modular, production-style React and backend code.',
      'Follows long instructions and design constraints accurately without losing context.',
      'Strong at reviewing existing files and proposing surgical, minimal fixes.',
    ],
    watchOut: 'Always specify exact file names and keep prompts focused on one feature per step.',
    proTip: 'Paste your error message + the exact file lines and ask for the smallest safe fix.',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    category: 'Core AI Model',
    tagline: 'Fast multimodal reasoning, huge context, and instant iteration.',
    logo: <GeminiLogo />,
    bestFor: 'Fast Q&A, understanding screenshots/UI references, long documentation, and rapid prototyping.',
    strengths: [
      'Reads UI screenshots, PDFs, codebases, and multi-file projects smoothly in one prompt.',
      'Ultra-fast lite models power live in-app tutors and instant helper assistants.',
      'Great for turning rough hackathon ideas into structured schemas and checklists.',
    ],
    watchOut: 'Double-check model versions and always keep API keys strictly on your backend.',
    proTip: 'Attach a screenshot of a layout you admire and ask for the exact Tailwind spacing & colors.',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    category: 'Core AI Model',
    tagline: 'All-round brainstorming, explanations, copywriting, and code tutoring.',
    logo: <ChatGptLogo />,
    bestFor: 'Idea validation, breaking down concepts simply, README writing, and pitch scripts.',
    strengths: [
      'Excellent at explaining unfamiliar errors or concepts in plain English.',
      'Strong partner for user stories, demo scripts, FAQ copy, and marketing text.',
      'Fast iterative back-and-forth when exploring alternative product approaches.',
    ],
    watchOut: 'It can invent outdated library APIs — always check your installed package version.',
    proTip: 'Ask it to quiz you on the code it writes so you truly understand your hackathon submission.',
  },
  {
    id: 'lovable',
    name: 'Lovable',
    category: 'High-End App Builder',
    tagline: 'Prompt-to-full-stack web apps with sleek UI and instant previews.',
    logo: <LovableLogo />,
    bestFor: 'Shipping polished SaaS MVPs, landing pages, and dashboards from natural language fast.',
    strengths: [
      'Generates cohesive React + Tailwind layouts with database wiring in minutes.',
      'Visual iteration makes spacing, theme tweaks, and page additions effortless.',
      'Ideal for founders validating an idea before investing weeks of manual setup.',
    ],
    watchOut: 'Never skip checking auth rules, environment secrets, or mobile breakpoints before submitting.',
    proTip: 'Build one core user flow first (e.g., sign in → create → view) before asking for extras.',
  },
  {
    id: 'emergent',
    name: 'Emergent',
    category: 'High-End App Builder',
    tagline: 'Agentic full-stack engineering for complex real-world products.',
    logo: <EmergentLogo />,
    bestFor: 'End-to-end apps needing multi-step backend logic, testing, and autonomous iteration.',
    strengths: [
      'Coordinates frontend, backend APIs, and database steps in one guided build loop.',
      'Strong for ambitious Intermediate tier SaaS prototypes under tight deadlines.',
      'Reduces boilerplate setup so students can focus on real product workflows.',
    ],
    watchOut: 'Review generated routes and data permissions carefully so nothing sensitive is exposed.',
    proTip: 'Give clear acceptance criteria ("done when X works and Y persists across reload").',
  },
  {
    id: 'base44',
    name: 'Base44',
    category: 'High-End App Builder',
    tagline: 'Rapid no-fuss builder for internal tools, trackers, and functional MVPs.',
    logo: <Base44Logo />,
    bestFor: 'Fast database-backed web apps, CRUD portals, and student hackathon prototypes.',
    strengths: [
      'Bundles data storage, auth, and responsive views right out of the box.',
      'Great entry point for beginners learning how UI screens connect to real records.',
      'Lets solo builders validate workflows quickly before writing custom infrastructure.',
    ],
    watchOut: 'Export and understand your core data model so you can explain it confidently to judges.',
    proTip: 'Define your 3 core data tables upfront in plain English before generating screens.',
  },
];

const VIBE_LOOP = [
  {
    step: '01',
    title: 'Scope Small First',
    desc: 'Write a 3-line product spec: who it is for, the ONE core workflow, and what "done" looks like. Never ask AI to build everything in one giant prompt.',
  },
  {
    step: '02',
    title: 'Prompt Like a Tech Lead',
    desc: 'Share the goal, tech stack, visual style, exact inputs/outputs, and constraints (e.g. mobile-first, no fake data, keep secrets server-side).',
  },
  {
    step: '03',
    title: 'Inspect & Understand',
    desc: 'Read the files generated. Ask the AI to explain any unfamiliar hook, query, or security rule before moving to the next feature.',
  },
  {
    step: '04',
    title: 'Test & Fix Surgically',
    desc: 'Click every button at mobile and desktop sizes. When something breaks, copy the exact error message and ask for a targeted patch — not a full rewrite.',
  },
  {
    step: '05',
    title: 'Verify & Ship Cleanly',
    desc: 'Run type checks and production builds, verify real database persistence, test in an incognito tab, and publish a clean README + demo video.',
  },
];

const PROMPT_TEMPLATES = [
  {
    title: '1. Project Blueprint Prompt',
    useWhen: 'Starting a brand new hackathon project',
    prompt: `I am building [APP NAME] for [TARGET USERS] to solve [ONE CLEAR PROBLEM].
Core MVP flow (keep it small):
1. User can [ACTION 1]
2. App saves [DATA] to the database
3. User sees [RESULT]

Constraints: mobile-first responsive, clean dark theme, zero mock/fake data, validate inputs, handle loading and error states cleanly.
First give me a concise 5-step plan and data schema before writing code.`,
  },
  {
    title: '2. Surgical Bug Fix Prompt',
    useWhen: 'Something breaks or throws an error',
    prompt: `This feature stopped working: [DESCRIBE WHAT I CLICKED].
Expected: [WHAT SHOULD HAPPEN].
Actual: [WHAT HAPPENED].
Exact error message:
[PASTE FULL ERROR]

Please make the smallest targeted fix without rewriting unrelated working code, and briefly explain the root cause.`,
  },
  {
    title: '3. UI Polish & Mobile Audit Prompt',
    useWhen: 'App works but looks rough or cluttered',
    prompt: `Review this page for layout polish and mobile responsiveness:
- Make sure there is no horizontal scroll on 375px phones.
- Keep navigation links single-line.
- Improve spacing hierarchy and text contrast.
- Keep cards clean and avoid unnecessary badges or clutter.`,
  },
  {
    title: '4. README & 2-Minute Demo Prompt',
    useWhen: 'Preparing your final hackathon submission',
    prompt: `Write a crisp README and a 2-minute demo video script for my project:
- Name: [APP NAME]
- Problem: [PROBLEM]
- Stack: [TECH STACK]
- Live URL & Source Link: [LINKS]
Structure the script as: 20s problem hook, 70s live working demo, 30s technical highlights and next steps.`,
  },
];

const COMPARISON_ROWS = [
  ['Claude', 'AI Coding Model', 'Deep code accuracy & refactoring', 'Small & large codebases'],
  ['Gemini', 'Multimodal AI Model', 'Fast replies, screenshots & docs', 'Prototyping & in-app tutors'],
  ['ChatGPT', 'General AI Model', 'Brainstorming, tutoring & scripts', 'Planning & explanations'],
  ['Lovable', 'App Builder', 'Polished UI + instant full-stack preview', 'Rapid SaaS MVPs'],
  ['Emergent', 'Agentic Builder', 'Multi-step backend + autonomous builds', 'Complex full-stack products'],
  ['Base44', 'All-in-One Builder', 'Fast CRUD apps with built-in data', 'Beginner & internal tools'],
];

const GOLDEN_RULES = [
  'Never paste API keys, passwords, or private tokens into frontend code or public repos.',
  'Never hardcode shared admin passwords — always enforce roles through backend auth and database rules.',
  'Never ship fake success messages when a payment, API call, or save actually failed.',
  'Commit working milestones to Git frequently so you can always roll back a bad AI edit.',
  'If you cannot explain how a feature works in 20 seconds, ask the AI to walk you through it before judging.',
];

export function VibeCodingPage() {
  const [copiedIdx, setCopiedIdx] = React.useState<number | null>(null);
  const { openAssistant } = useAiAssistant();

  return (
    <div>
      {/* Hero */}
      <section className="bg-check-grid border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#A3E635] mb-3">
              Mastery Guide
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Master AI Vibe Coding
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
              Learn how to combine core AI models (<strong className="text-white font-medium">Claude, Gemini, ChatGPT</strong>) and high-end full-stack builders (<strong className="text-white font-medium">Lovable, Emergent, Base44</strong>) to go from idea to deployed product faster — without shipping messy or insecure code.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={() =>
                  openAssistant({
                    context: { page: 'AI Vibe Coding Guide' },
                    prompt: 'Help me write a clean prompt to start my first AI vibe-coded hackathon MVP.',
                  })
                }
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                Practice with AI Assistant
              </Button>
              <Link to="/courses">
                <Button variant="outline" size="lg">
                  Explore Builder Courses
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Logo Strip */}
          <div className="mt-12 pt-8 border-t border-white/[0.08] flex flex-wrap items-center gap-4">
            <ClaudeLogo />
            <GeminiLogo />
            <ChatGptLogo />
            <LovableLogo />
            <EmergentLogo />
            <Base44Logo />
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-20">
        {/* 5-Step Vibe Coding Loop */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#A3E635] mb-2">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              The Workflow
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-white">
              The 5-step vibe coding loop
            </h2>
            <p className="mt-3 text-[#94A0B4] leading-relaxed">
              Vibe coding is not blindly accepting random output. Great builders guide the AI in tight, testable steps and own every decision before hitting deploy.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {VIBE_LOOP.map((item) => (
              <Card key={item.step} className="p-5 space-y-2.5">
                <div className="font-mono text-xs font-semibold text-[#A3E635]">{item.step}</div>
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-[#94A0B4]">{item.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Core AI Models & High-End Builders */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#A3E635] mb-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Tool Breakdown
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-white">
              Know which AI tool to use
            </h2>
            <p className="mt-3 text-[#94A0B4] leading-relaxed">
              Students get the best results by pairing one high-end app builder for speed with core AI models for planning, debugging, and learning.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {TOOLS.map((tool) => (
              <Card key={tool.id} className="p-6 sm:p-7 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {tool.logo}
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-[#A3E635]">
                          {tool.category}
                        </div>
                        <h3 className="text-2xl font-semibold text-white">{tool.name}</h3>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-[#E2E8F0]">{tool.tagline}</p>
                  <p className="text-xs text-[#94A0B4]">
                    <strong className="text-white">Best for:</strong> {tool.bestFor}
                  </p>
                  <ul className="space-y-2 text-xs text-[#94A0B4]">
                    {tool.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <span className="text-[#A3E635] font-mono mt-0.5" aria-hidden="true">—</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-white/[0.08] space-y-2 text-xs">
                  <div className="text-[#CBD5E1]">
                    <strong className="text-white">Pro tip:</strong> {tool.proTip}
                  </div>
                  <div className="text-amber-200/90">
                    <strong>Watch out:</strong> {tool.watchOut}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Quick Comparison Table */}
        <section className="space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">Side-by-side comparison</h2>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0E1218] text-[#E2E8F0] border-b border-white/[0.08]">
                <tr>
                  <th className="py-3.5 px-4 font-medium">Platform</th>
                  <th className="py-3.5 px-4 font-medium">Type</th>
                  <th className="py-3.5 px-4 font-medium">Top Strength</th>
                  <th className="py-3.5 px-4 font-medium">Ideal Use</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {COMPARISON_ROWS.map(([name, type, strength, use]) => (
                  <tr key={name} className="bg-[#090C10]">
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">{name}</td>
                    <td className="py-3.5 px-4 text-[#A3E635] whitespace-nowrap">{type}</td>
                    <td className="py-3.5 px-4 text-[#CBD5E1]">{strength}</td>
                    <td className="py-3.5 px-4 text-[#94A0B4]">{use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Copy-Paste Prompt Templates */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#A3E635] mb-2">
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              Ready-to-Use Prompts
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-white">
              Copy-paste prompt templates
            </h2>
            <p className="mt-2 text-[#94A0B4]">
              Swap the bracketed placeholders with your own project details for cleaner first drafts.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {PROMPT_TEMPLATES.map((tpl, idx) => (
              <Card key={tpl.title} className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{tpl.title}</h3>
                    <p className="text-xs text-[#94A0B4] mt-0.5">{tpl.useWhen}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard?.writeText(tpl.prompt);
                      setCopiedIdx(idx);
                      window.setTimeout(() => setCopiedIdx(null), 2000);
                    }}
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#A3E635]" aria-hidden="true" />
                        <span className="text-[#A3E635]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-[#090C10] border border-white/10 p-4 font-mono text-xs leading-relaxed text-[#ECFCCB]">
                  {tpl.prompt}
                </pre>
              </Card>
            ))}
          </div>
        </section>

        {/* Security & Quality Rules */}
        <section className="rounded-xl bg-[#0E1218] border border-[#A3E635]/30 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#A3E635]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-2xl font-semibold text-white">5 non-negotiable quality & safety rules</h2>
          </div>
          <ul className="space-y-3 text-sm text-[#CBD5E1]">
            {GOLDEN_RULES.map((rule, idx) => (
              <li key={rule} className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#A3E635] mt-1">0{idx + 1}</span>
                <span className="leading-relaxed">{rule}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
