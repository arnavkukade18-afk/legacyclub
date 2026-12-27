export type CourseLevel = 'Beginner' | 'Medium' | 'Intermediate';

export interface CourseLesson {
  id: string;
  number: string;
  title: string;
  durationMinutes: number;
  summary: string;
  keyPoints: string[];
  codeExample?: {
    title: string;
    snippet: string;
  };
  exercise: string;
  aiPrompts: string[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  level: CourseLevel;
  estimatedHours: string;
  shortDescription: string;
  outcome: string;
  skills: string[];
  lessons: CourseLesson[];
}

export const COURSES: Course[] = [
  {
    id: 'course-web-foundations',
    slug: 'html-css-responsive-foundations',
    title: 'HTML, CSS & Responsive Web Foundations',
    level: 'Beginner',
    estimatedHours: '1.5 hrs',
    shortDescription:
      'Go from a blank file to a clean, mobile-friendly website with semantic HTML, Flexbox, and CSS Grid.',
    outcome: 'Ship a responsive portfolio or landing page that works cleanly on phones and laptops.',
    skills: ['Semantic HTML', 'Flexbox & Grid', 'Mobile-First CSS', 'Accessibility'],
    lessons: [
      {
        id: 'wf-01',
        number: '01',
        title: 'Structuring Pages with Semantic HTML',
        durationMinutes: 20,
        summary:
          'Use meaningful HTML landmarks like header, nav, main, section, and footer so browsers, screen readers, and search engines understand your page.',
        keyPoints: [
          'Always use one clear <h1> per page and follow a logical heading hierarchy (h1 -> h2 -> h3).',
          'Prefer <button> for actions and <a> for navigation instead of clickable <div> elements.',
          'Always include descriptive alt text on images and proper <label> tags on form inputs.',
        ],
        codeExample: {
          title: 'Clean semantic page shell',
          snippet: `<header>
  <nav aria-label="Primary">
    <a href="#features">Features</a>
    <a href="#contact">Contact</a>
  </nav>
</header>
<main>
  <section id="features">
    <h1>Build Your First Product</h1>
    <p>Start simple, ship early, and iterate from feedback.</p>
  </section>
</main>
<footer>© 2027 Your Project</footer>`,
        },
        exercise:
          'Draft a single-page outline for a study planner using header, main, two sections, a form with labels, and a footer.',
        aiPrompts: [
          'Review my semantic HTML structure for accessibility',
          'Explain why <button> is better than a clickable <div>',
          'Give me a 3-question quiz on semantic HTML',
        ],
      },
      {
        id: 'wf-02',
        number: '02',
        title: 'Layout Mastery with Flexbox & CSS Grid',
        durationMinutes: 25,
        summary:
          'Learn when to reach for Flexbox (one-dimensional rows or columns) versus CSS Grid (two-dimensional card layouts and dashboards).',
        keyPoints: [
          'Use Flexbox for navigation bars, button rows, and vertically centered hero text.',
          'Use CSS Grid with repeat(auto-fit, minmax(260px, 1fr)) for responsive card grids without media query bloat.',
          'Use the gap property for consistent spacing instead of fragile child margins.',
        ],
        codeExample: {
          title: 'Responsive auto-fit card grid',
          snippet: `.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}`,
        },
        exercise:
          'Build a 3-card pricing or tier layout that automatically wraps cleanly to 1 column on mobile widths.',
        aiPrompts: [
          'When should I use Flexbox instead of CSS Grid?',
          'How do I fix uneven card heights in a CSS Grid?',
          'Give me a small Flexbox challenge to practice',
        ],
      },
      {
        id: 'wf-03',
        number: '03',
        title: 'Spacing, Contrast & Typography Hierarchy',
        durationMinutes: 20,
        summary:
          'Make any project look intentional with generous whitespace, restrained colors, and readable font scales.',
        keyPoints: [
          'Pick one background, one surface color, one accent color, and readable high-contrast text.',
          'Keep reading paragraphs under ~65–72 characters wide for comfortable scanning.',
          'Use consistent spacing steps (4, 8, 12, 16, 24, 32, 48px) across every component.',
        ],
        exercise:
          'Take one existing page you built, increase section padding by 50%, and verify contrast between body text and background.',
        aiPrompts: [
          'Suggest a clean 4-color palette for a developer portfolio',
          'How do I pick readable font sizes for mobile and desktop?',
          'Why do beginner websites often feel cramped?',
        ],
      },
      {
        id: 'wf-04',
        number: '04',
        title: 'Responsive Testing Before You Submit',
        durationMinutes: 25,
        summary:
          'Eliminate horizontal overflow, clipped buttons, and tiny mobile tap targets before judges open your demo.',
        keyPoints: [
          'Test at 375px (mobile), 768px (tablet), and 1280px (desktop) in browser DevTools.',
          'Keep interactive buttons at least 40–44px tall on touchscreens.',
          'Ensure no text wraps awkwardly inside top nav links or card headers.',
        ],
        exercise:
          'Open DevTools responsive mode on your project and note three layout adjustments to fix right now.',
        aiPrompts: [
          'Why does my mobile page scroll horizontally and how do I find it?',
          'Give me a quick responsive QA checklist for a hackathon demo',
          'How do clamp() font sizes work in CSS?',
        ],
      },
    ],
  },
  {
    id: 'course-js-essentials',
    slug: 'javascript-essentials-web-apps',
    title: 'JavaScript Essentials for Web Apps',
    level: 'Beginner',
    estimatedHours: '2 hrs',
    shortDescription:
      'Master DOM events, arrays, objects, async/await, and fetching real API data without getting lost in theory.',
    outcome: 'Build interactive features like search filters, modals, and live API loaders.',
    skills: ['Modern ES6+', 'DOM Events', 'Array Methods', 'Async / Fetch'],
    lessons: [
      {
        id: 'js-01',
        number: '01',
        title: 'Variables, Functions & Arrow Syntax',
        durationMinutes: 25,
        summary:
          'Write predictable, readable JavaScript using const by default, let when reassigning, and small single-purpose functions.',
        keyPoints: [
          'Use const unless a binding must be reassigned; avoid var completely.',
          'Keep functions short and descriptive (e.g. calculateTotal, formatCurrency).',
          'Use template literals (`Hello ${name}`) instead of messy string concatenation.',
        ],
        codeExample: {
          title: 'Clean helper function',
          snippet: `const formatFee = (amount: number): string =>
  amount <= 0 ? 'Free' : \`₹\${amount.toLocaleString('en-IN')}\`;

console.log(formatFee(299)); // "₹299"`,
        },
        exercise:
          'Write two helper functions: one that converts rupees to tokens (1:1) and one that truncates long project titles.',
        aiPrompts: [
          'Explain const vs let with simple real-world examples',
          'How do arrow functions differ from normal functions?',
          'Quiz me on basic JavaScript functions',
        ],
      },
      {
        id: 'js-02',
        number: '02',
        title: 'Working with Arrays: map, filter & reduce',
        durationMinutes: 30,
        summary:
          'Transform lists of hackathons, tasks, or users cleanly without mutating original arrays.',
        keyPoints: [
          'Use .filter() to keep only matching items (e.g. search results or free events).',
          'Use .map() to reshape items into display objects or UI components.',
          'Use .reduce() to sum totals like prize pools or completed lesson counts.',
        ],
        codeExample: {
          title: 'Filter and sum in two lines',
          snippet: `const paid = events.filter((e) => e.entryFee > 0);
const totalPrizes = paid.reduce((sum, e) => sum + e.prizePool, 0);
const titles = paid.map((e) => e.title);`,
        },
        exercise:
          'Given an array of 5 hackathon objects, filter only Beginner events and compute their combined prize pool.',
        aiPrompts: [
          'Explain map, filter, and reduce like I am a beginner',
          'Why should I avoid mutating arrays directly in React?',
          'Give me 3 practice exercises using filter and map',
        ],
      },
      {
        id: 'js-03',
        number: '03',
        title: 'DOM Events & User Interaction',
        durationMinutes: 30,
        summary:
          'Wire up clicks, form submissions, keyboard shortcuts, and instant validation without page reloads.',
        keyPoints: [
          'Always call e.preventDefault() inside form submit handlers.',
          'Show clear inline feedback for loading, success, and validation errors.',
          'Clean up global window event listeners when components unmount.',
        ],
        exercise:
          'Outline a live search input that filters a list on every keystroke and shows an empty-state message when no items match.',
        aiPrompts: [
          'How does e.preventDefault() work in forms?',
          'How do I add a Ctrl+K keyboard shortcut safely?',
          'Help me debug a button click handler that does nothing',
        ],
      },
      {
        id: 'js-04',
        number: '04',
        title: 'Async/Await & Fetching API Data Safely',
        durationMinutes: 35,
        summary:
          'Load real external data cleanly with try/catch, loading states, and helpful error messages.',
        keyPoints: [
          'Always check if (!res.ok) because fetch() only rejects on network failures, not HTTP 404/500.',
          'Handle three UI states for every request: loading, error, and empty/success.',
          'Never hardcode private API secrets inside browser JavaScript.',
        ],
        codeExample: {
          title: 'Safe async fetch pattern',
          snippet: `async function loadProjects() {
  const res = await fetch('/api/projects');
  if (!res.ok) {
    throw new Error(\`Request failed (\${res.status})\`);
  }
  return res.json();
}`,
        },
        exercise:
          'Write a try/catch wrapper around a fetch call that displays a user-friendly fallback message on error.',
        aiPrompts: [
          'Explain async/await vs Promises with an everyday analogy',
          'Why do I need to check res.ok after fetch()?',
          'How do I show a loading spinner while fetching data?',
        ],
      },
    ],
  },
  {
    id: 'course-react-ts',
    slug: 'react-typescript-ui-engineering',
    title: 'React & TypeScript UI Engineering',
    level: 'Medium',
    estimatedHours: '2.5 hrs',
    shortDescription:
      'Build modular, type-safe web interfaces using React components, hooks, props, and reusable state patterns.',
    outcome: 'Architect a multi-page React app that stays maintainable under hackathon time pressure.',
    skills: ['Components & Props', 'State & Effects', 'TypeScript Types', 'Custom Hooks'],
    lessons: [
      {
        id: 'rt-01',
        number: '01',
        title: 'Thinking in Reusable Components',
        durationMinutes: 35,
        summary:
          'Split pages into focused components with clear TypeScript prop interfaces so bugs are caught before runtime.',
        keyPoints: [
          'Extract a component when you repeat the same card, modal, or form layout twice.',
          'Keep prop interfaces minimal — pass only the data and callbacks the child actually uses.',
          'Use TypeScript union types for status labels (e.g. "idle" | "loading" | "error").',
        ],
        codeExample: {
          title: 'Typed badge component',
          snippet: `interface StatusLabelProps {
  status: 'Open' | 'Closed' | 'Completed';
}

export function StatusLabel({ status }: StatusLabelProps) {
  return <span className="text-xs font-mono">{status}</span>;
}`,
        },
        exercise:
          'Break a dashboard page into 3 small components: MetricCard, ActivityRow, and EmptyState.',
        aiPrompts: [
          'How do I know when to split a React component into a smaller file?',
          'Explain TypeScript interfaces vs type aliases simply',
          'Review my component props design',
        ],
      },
      {
        id: 'rt-02',
        number: '02',
        title: 'useState & Controlled Forms',
        durationMinutes: 35,
        summary:
          'Manage inputs, toggles, filters, and modal visibility reliably with single-source-of-truth React state.',
        keyPoints: [
          'Update state immutably using spread syntax ({ ...prev, name }) or functional updaters.',
          'Derive filtered lists during render with useMemo instead of duplicating them in separate state.',
          'Validate form fields clearly before submitting to your backend.',
        ],
        exercise:
          'Build a controlled registration form with inline validation for name, email, and project URL.',
        aiPrompts: [
          'Why should I avoid duplicating derived values in useState?',
          'How do I handle multiple form fields with one state object?',
          'Explain the functional updater setCount(prev => prev + 1)',
        ],
      },
      {
        id: 'rt-03',
        number: '03',
        title: 'useEffect Without Infinite Loops',
        durationMinutes: 40,
        summary:
          'Synchronize React with external systems like timers, subscriptions, and API fetches cleanly.',
        keyPoints: [
          'Always return a cleanup function for intervals, timeouts, and window event listeners.',
          'Keep dependency arrays honest; missing dependencies cause stale bugs.',
          'If you can compute something directly during render, you do not need useEffect.',
        ],
        exercise:
          'Write a live countdown timer hook that cleans up its interval on unmount.',
        aiPrompts: [
          'Why does my useEffect keep running forever?',
          'Give me 3 examples where I do NOT need useEffect',
          'How do I clean up a setInterval inside useEffect?',
        ],
      },
      {
        id: 'rt-04',
        number: '04',
        title: 'Client-Side Routing & Loading UX',
        durationMinutes: 40,
        summary:
          'Connect pages with React Router, URL query filters, deep links, and resilient error boundaries.',
        keyPoints: [
          'Use URL search params (like ?tier=Beginner) so filtered views can be bookmarked and shared.',
          'Always design a clean 404 route and an ErrorBoundary fallback.',
          'Keep navigation links single-line and predictable across screen sizes.',
        ],
        exercise:
          'Map out the routes for a hackathon web app: directory, detail page, dashboard, and profile.',
        aiPrompts: [
          'How do I sync filter tabs with React Router search params?',
          'What is the difference between Link and useNavigate?',
          'Help me design clean URLs for my project',
        ],
      },
    ],
  },
  {
    id: 'course-apis-db',
    slug: 'apis-auth-database-integration',
    title: 'APIs, Auth & Database Integration',
    level: 'Medium',
    estimatedHours: '2.3 hrs',
    shortDescription:
      'Add real user accounts, persistent database collections, access rules, and secure backend API routes.',
    outcome: 'Turn a static frontend prototype into a real full-stack application with persistent data.',
    skills: ['REST Endpoints', 'Auth Flows', 'Data Modeling', 'Security Rules'],
    lessons: [
      {
        id: 'db-01',
        number: '01',
        title: 'Modeling Data for Real Applications',
        durationMinutes: 35,
        summary:
          'Structure clean collections/tables with consistent IDs, timestamps, and ownership fields.',
        keyPoints: [
          'Store createdAt/updatedAt ISO timestamps on every mutable record.',
          'Attach owner/userId fields at creation time so security rules can enforce ownership.',
          'Avoid storing sensitive secrets or payment approvals in client-editable documents.',
        ],
        exercise:
          'Sketch the fields for a Project Submission document including owner ID, links, status, and showcase consent.',
        aiPrompts: [
          'Help me design a Firestore schema for a student task tracker',
          'When should I embed data vs put it in a separate collection?',
          'What fields should every database record include?',
        ],
      },
      {
        id: 'db-02',
        number: '02',
        title: 'Authentication & Protected Routes',
        durationMinutes: 35,
        summary:
          'Protect dashboards and admin pages properly using auth state on the frontend AND rules on the backend.',
        keyPoints: [
          'Wait for authReady before redirecting users so logged-in sessions do not flicker.',
          'Never trust frontend-only role flags or hardcoded passwords — enforce roles in database rules.',
          'Keep sign-in errors clear and helpful without leaking sensitive account details.',
        ],
        exercise:
          'List which routes in your app should be public, participant-only, and admin-only.',
        aiPrompts: [
          'Why are hardcoded frontend admin passwords unsafe?',
          'How should I handle loading states while auth initializes?',
          'Explain the difference between authentication and authorization',
        ],
      },
      {
        id: 'db-03',
        number: '03',
        title: 'Server-Side API Routes & Secret Handling',
        durationMinutes: 35,
        summary:
          'Route private API keys (like AI or email providers) through Express/backend endpoints instead of browser code.',
        keyPoints: [
          'Validate every incoming request body with Zod before calling external APIs.',
          'Return honest HTTP status codes (400 bad input, 403 denied, 429 rate limited, 500 server error).',
          'Keep secrets strictly in environment variables on the server.',
        ],
        exercise:
          'Write a Zod schema that validates a POST body containing a message string between 1 and 1,000 characters.',
        aiPrompts: [
          'Why should AI API calls go through a backend route?',
          'Show me a simple Express POST route validated with Zod',
          'What HTTP status codes should my API return?',
        ],
      },
      {
        id: 'db-04',
        number: '04',
        title: 'Atomic Updates & Preventing Duplicates',
        durationMinutes: 35,
        summary:
          'Use transactions and deterministic document IDs so balances, tokens, and votes stay accurate under double-clicks.',
        keyPoints: [
          'Never compute a new balance purely in the browser and overwrite the server blindly.',
          'Use transactions to verify the current balance, record a ledger entry, and decrement atomically.',
          'Use deterministic lock IDs (like tx_reg_<id>) to block duplicate submissions automatically.',
        ],
        exercise:
          'Trace step-by-step what happens if a user double-clicks a "Join with 100 Tokens" button at the same millisecond.',
        aiPrompts: [
          'Explain database transactions with a bank/token example',
          'How do I prevent duplicate form submissions?',
          'What is an immutable ledger and why is it useful?',
        ],
      },
    ],
  },
  {
    id: 'course-saas-shipping',
    slug: 'deploying-shipping-first-saas',
    title: 'Deploying & Shipping Your First SaaS',
    level: 'Intermediate',
    estimatedHours: '1.8 hrs',
    shortDescription:
      'Bridge the gap from working localhost demo to a reliable, shareable product with clean DX and observability.',
    outcome: 'Deploy confidently with environment checklists, error states, and zero broken links.',
    skills: ['Build Pipelines', 'Env Config', 'Error Handling', 'Launch QA'],
    lessons: [
      {
        id: 'ss-01',
        number: '01',
        title: 'Pre-Launch Build & Type Checks',
        durationMinutes: 25,
        summary:
          'Catch broken imports, unused types, and production bundle issues before pushing your final hackathon link.',
        keyPoints: [
          'Run both TypeScript checks (tsc --noEmit) and your production build (npm run build).',
          'Check every external link and button on the built preview — not just dev mode.',
          'Maintain a clean .env.example documenting required variable names without real secrets.',
        ],
        exercise:
          'Run a complete click-through audit of your primary user journey from landing page to completion.',
        aiPrompts: [
          'Give me a 10-point SaaS launch checklist',
          'What belongs in .env.example vs .env?',
          'How do I fix a build that passes locally but fails on deploy?',
        ],
      },
      {
        id: 'ss-02',
        number: '02',
        title: 'Designing Empty, Loading & Error States',
        durationMinutes: 30,
        summary:
          'Great products feel calm and trustworthy even when data is empty, slow, or temporarily unavailable.',
        keyPoints: [
          'Every list needs a friendly empty state with a clear next action.',
          'Disable submit buttons while requests are in flight to prevent double writes.',
          'Never fake a success state when an API call or payment verification fails.',
        ],
        exercise:
          'Audit three screens in your app and write exact copy for their empty, loading, and error states.',
        aiPrompts: [
          'Write friendly empty-state copy for a projects dashboard',
          'How do I design non-annoying error messages for users?',
          'Why is optimistic UI sometimes risky for payments?',
        ],
      },
      {
        id: 'ss-03',
        number: '03',
        title: 'Performance Basics That Users Notice',
        durationMinutes: 25,
        summary:
          'Keep pages fast with lean dependencies, query limits, memoized filters, and crisp assets.',
        keyPoints: [
          'Always pass limit() on database queries feeding dashboards and admin lists.',
          'Prefer crisp CSS layouts and vector icons over heavy unoptimized images.',
          'Use tabular numerals (tabular-nums) on timers, balances, and tables so text never jitters.',
        ],
        exercise:
          'Check your largest database queries and confirm each has an explicit limit.',
        aiPrompts: [
          'What are the top 5 quick performance wins for a React app?',
          'Why should Firestore list queries always include limit()?',
          'When is useMemo worth using?',
        ],
      },
      {
        id: 'ss-04',
        number: '04',
        title: 'Turning a Hackathon Project into a Real Product',
        durationMinutes: 30,
        summary:
          'Collect honest feedback, write a crisp README, share publicly, and decide what to build next.',
        keyPoints: [
          'Write a README with: problem solved, live link, tech stack, and 3-step local setup.',
          'Talk to 5 real users in your target audience before adding complex new features.',
          'Publish your best work to the Legacy Club Builder Showcase to build verifiable proof of work.',
        ],
        exercise:
          'Draft a 5-line README summary and list 3 concrete users you can ask for feedback this week.',
        aiPrompts: [
          'Help me write a clean GitHub README for my hackathon project',
          'How do I ask my first 5 users for honest feedback?',
          'How can I turn my hackathon MVP into a micro-SaaS?',
        ],
      },
    ],
  },
  {
    id: 'course-hackathon-pitching',
    slug: 'hackathon-pitching-demos-scope',
    title: 'Hackathon Pitching, Demos & Product Scope',
    level: 'Beginner',
    estimatedHours: '1 hr',
    shortDescription:
      'Cut scope ruthlessly, build around the judging criteria, and record a memorable 2-minute demo.',
    outcome: 'Deliver focused demos that highlight real working software clearly and concisely.',
    skills: ['Scope Cutting', 'Demo Flow', 'Judging Strategy', 'Storytelling'],
    lessons: [
      {
        id: 'hp-01',
        number: '01',
        title: 'Cutting Scope to Finish On Time',
        durationMinutes: 20,
        summary:
          'One polished, working workflow always beats five half-finished features at a hackathon.',
        keyPoints: [
          'Define one core "happy path" that proves your product idea in 60 seconds.',
          'Push nice-to-have settings, animations, and extra roles into a post-demo backlog.',
          'Use the boring stack you already know so you spend time on the product, not setup.',
        ],
        exercise:
          'Write down your hackathon idea in one sentence, then cross out 50% of the planned features.',
        aiPrompts: [
          'Help me cut my hackathon idea down to a 24-hour MVP',
          'What features should I skip during a weekend hackathon?',
          'Critique my hackathon problem statement',
        ],
      },
      {
        id: 'hp-02',
        number: '02',
        title: 'Structuring a Crisp 2-Minute Demo Video',
        durationMinutes: 20,
        summary:
          'Hook judges in the first 15 seconds by showing the problem and jumping directly into the working app.',
        keyPoints: [
          '0:00–0:20: Name the specific problem and who faces it.',
          '0:20–1:30: Live walkthrough of the core working workflow (no endless login screens).',
          '1:30–2:00: Technical highlight, real impact, and what you would build next.',
        ],
        exercise:
          'Write a 150-word voiceover script for your project demo following the 20/70/30 structure.',
        aiPrompts: [
          'Write a 2-minute demo script template for my project',
          'What mistakes ruin hackathon demo videos?',
          'How do I sound confident when recording a walkthrough?',
        ],
      },
      {
        id: 'hp-03',
        number: '03',
        title: 'Aligning with Judging Criteria',
        durationMinutes: 20,
        summary:
          'Read the rubric before writing line one of code so every hour moves your score forward.',
        keyPoints: [
          'Check the weight of Functionality, Execution, Design, Usefulness, and Presentation.',
          'Keep your source code link clean, public, and easy to inspect.',
          'Test your submission URLs in an incognito window before the deadline.',
        ],
        exercise:
          'Score your current project honestly from 1–10 on Functionality, Design, and Clarity.',
        aiPrompts: [
          'How do hackathon judges typically score submissions?',
          'Help me review my project against common rubric criteria',
          'Give me a final 15-minute pre-submission checklist',
        ],
      },
    ],
  },
];
