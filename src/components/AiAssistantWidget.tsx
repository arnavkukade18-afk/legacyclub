import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bot,
  Check,
  Copy,
  Gamepad2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAiAssistant } from '../contexts/AiAssistantContext';
import { cn } from '../lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const DEFAULT_PROMPTS = [
  'Suggest a beginner hackathon idea',
  'Which course should I start with?',
  'How do I plan a 2-minute demo?',
  'Explain APIs and databases simply',
];

function renderSafeContent(text: string) {
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded-lg bg-[#090C10] border border-white/10 p-3 font-mono text-[11px] leading-relaxed text-[#ECFCCB]"
        >
          <code>{inner}</code>
        </pre>
      );
    }
    return (
      <div key={idx} className="space-y-1.5 whitespace-pre-wrap">
        {part
          .split('\n')
          .map((line) => line.replace(/^\*\*(.*)\*\*$/, '$1'))
          .join('\n')
          .trim()}
      </div>
    );
  });
}

export function AiAssistantWidget() {
  const {
    isOpen,
    context,
    pendingPrompt,
    openAssistant,
    closeAssistant,
    clearPendingPrompt,
  } = useAiAssistant();
  const location = useLocation();

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [eyeOffset, setEyeOffset] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const listEndRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const orbRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (isOpen) return;
    const onMove = (e: MouseEvent) => {
      const el = orbRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxShift = 3.2;
      const scale = Math.min(maxShift, dist / 90);
      setEyeOffset({
        x: (dx / dist) * scale,
        y: (dy / dist) * scale,
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  React.useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = React.useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || loading) return;

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: text,
      };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput('');
      setError('');
      setLoading(true);

      try {
        const res = await fetch('/api/ai-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.slice(-12).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            context: {
              ...context,
              page: location.pathname,
            },
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        if (!res.ok || !data.reply) {
          throw new Error(
            data.error || 'Could not get a response from the AI assistant.'
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            content: data.reply as string,
          },
        ]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the AI assistant right now.'
        );
      } finally {
        setLoading(false);
      }
    },
    [context, loading, location.pathname, messages]
  );

  React.useEffect(() => {
    if (isOpen && pendingPrompt) {
      const promptToRun = pendingPrompt;
      clearPendingPrompt();
      void sendMessage(promptToRun);
    }
  }, [isOpen, pendingPrompt, clearPendingPrompt, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const quickPrompts = context?.lessonTitle
    ? [
        `Explain "${context.lessonTitle}" simply`,
        `Give me a practical example for "${context.lessonTitle}"`,
        `Quiz me on "${context.lessonTitle}"`,
      ]
    : DEFAULT_PROMPTS;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen ? (
        <div
          role="dialog"
          aria-label="AI Learning Assistant"
          className="w-[min(calc(100vw-2.5rem),400px)] h-[min(78vh,560px)] rounded-xl bg-[#0E1218] border border-white/[0.14] shadow-2xl shadow-black/60 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#090C10] border-b border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#A3E635] text-[#090C10] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  Legacy AI Assistant
                </div>
                <div className="text-[11px] text-[#94A0B4] truncate">
                  {context?.lessonTitle
                    ? context.lessonTitle
                    : context?.courseTitle
                    ? context.courseTitle
                    : 'Courses & hackathon tutor'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="p-1.5 rounded-lg text-[#94A0B4] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={closeAssistant}
                aria-label="Close AI Assistant"
                className="p-1.5 rounded-lg text-[#94A0B4] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-check-grid-subtle">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-[#141923] border border-white/[0.08] p-3.5 text-xs text-[#CBD5E1] leading-relaxed">
                  <div className="flex items-center gap-1.5 text-[#A3E635] font-semibold mb-1">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    How can I help you build today?
                  </div>
                  Ask about any course lesson, debug code concepts, scope a hackathon MVP, or practice your demo pitch.
                  <Link
                    to="/game"
                    onClick={closeAssistant}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-mono text-[#38BDF8] hover:text-[#A3E635] transition-colors"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Play Flappy Bot Game →
                  </Link>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B7689]">
                    Quick prompts
                  </div>
                  {quickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendMessage(p)}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#090C10] border border-white/[0.08] text-xs text-[#E2E8F0] hover:border-[#A3E635]/40 hover:text-white transition-colors cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'flex flex-col',
                    m.role === 'user' ? 'items-end' : 'items-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed',
                      m.role === 'user'
                        ? 'bg-[#A3E635] text-[#090C10] font-medium'
                        : 'bg-[#141923] border border-white/[0.08] text-[#E2E8F0]'
                    )}
                  >
                    {m.role === 'assistant' ? renderSafeContent(m.content) : m.content}
                  </div>
                  {m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(m.content);
                        setCopiedId(m.id);
                        window.setTimeout(() => setCopiedId(null), 1800);
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#6B7689] hover:text-[#CBD5E1] transition-colors cursor-pointer"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#A3E635]" aria-hidden="true" />
                          <span className="text-[#A3E635]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#94A0B4] px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A3E635]" aria-hidden="true" />
                Thinking...
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-200 leading-relaxed">
                {error}
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 bg-[#090C10] border-t border-white/[0.08] flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about coding or courses..."
              className="flex-1 resize-none max-h-24 rounded-lg bg-[#0E1218] border border-white/[0.12] px-3 py-2 text-xs text-white placeholder:text-[#6B7689] focus:outline-none focus:border-[#A3E635]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="h-9 w-9 rounded-lg bg-[#A3E635] text-[#090C10] flex items-center justify-center shrink-0 hover:bg-[#BEF264] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : (
        <button
          ref={orbRef}
          type="button"
          onClick={() => openAssistant()}
          aria-label="Open AI Chatbot Assistant"
          title="Ask AI Assistant"
          className="group relative w-14 h-14 rounded-full bg-[#0E1218] border-2 border-[#A3E635] shadow-xl shadow-black/60 hover:scale-105 hover:shadow-[0_0_24px_rgba(163,230,53,0.28)] active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090C10]"
        >
          {/* Subtle inner rim */}
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full bg-[radial-gradient(circle_at_35%_25%,rgba(163,230,53,0.16),transparent_70%)] pointer-events-none"
          />
          {/* Animated blinking + cursor-tracking eyes */}
          <span
            aria-hidden="true"
            className="relative flex items-center gap-2 transition-transform duration-150 ease-out"
            style={{
              transform: `translate3d(${eyeOffset.x}px, ${eyeOffset.y}px, 0)`,
            }}
          >
            <span className="bot-eye-glance flex items-center gap-2">
              <span className="bot-eye-blink block w-2.5 h-3.5 rounded-full bg-[#A3E635] shadow-[0_0_10px_rgba(163,230,53,0.55)] group-hover:bg-[#BEF264]" />
              <span className="bot-eye-blink block w-2.5 h-3.5 rounded-full bg-[#A3E635] shadow-[0_0_10px_rgba(163,230,53,0.55)] group-hover:bg-[#BEF264]" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
