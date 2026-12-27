import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(3000),
});

const AssistantRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1).max(20),
  context: z
    .object({
      courseTitle: z.string().trim().max(160).optional(),
      lessonTitle: z.string().trim().max(160).optional(),
      lessonSummary: z.string().trim().max(600).optional(),
      page: z.string().trim().max(120).optional(),
    })
    .optional(),
});

function buildSystemInstruction(
  context?: z.infer<typeof AssistantRequestSchema>['context']
): string {
  const lines = [
    'You are the Legacy Club AI Learning Assistant, a practical mentor for young developers, students, designers, and aspiring founders learning to build websites, web apps, and SaaS products.',
    'Style rules:',
    '- Be concise, clear, encouraging, and practical. Favor short sections, numbered steps, and clean code snippets when helpful.',
    '- Adapt explanations to the learner level (avoid unnecessary jargon; explain terms plainly when introduced).',
    '- For hackathon advice, focus on scoping small, shipping early, working demos, and clean source code.',
    '- Do not invent platform fees, admin actions, fake stats, or guarantee hackathon wins.',
    '- Do not ask the user for API keys, passwords, or sensitive personal data.',
  ];

  if (context?.courseTitle || context?.lessonTitle) {
    lines.push('', 'Active learning context:');
    if (context.courseTitle) lines.push(`- Course: ${context.courseTitle}`);
    if (context.lessonTitle) lines.push(`- Lesson: ${context.lessonTitle}`);
    if (context.lessonSummary) lines.push(`- Summary: ${context.lessonSummary}`);
  } else if (context?.page) {
    lines.push('', `Current page: ${context.page}`);
  }

  return lines.join('\n');
}

function buildConversationInput(
  messages: z.infer<typeof ChatMessageSchema>[]
): string {
  if (messages.length === 1) {
    return messages[0].content;
  }
  const transcript = messages
    .slice(-12)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Assistant'}: ${m.content}`)
    .join('\n\n');
  return `Continue this tutoring conversation naturally as the Assistant. Respond directly to the latest Learner message.\n\n${transcript}\n\nAssistant:`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai-assistant', async (req, res) => {
    const parsed = AssistantRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please enter a valid question (up to 3,000 characters).',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'AI assistant is not configured yet. Please check the GEMINI_API_KEY secret in Settings > Secrets.',
      });
      return;
    }

    const { messages, context } = parsed.data;
    const systemInstruction = buildSystemInstruction(context);
    const input = buildConversationInput(messages);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI assistant returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown upstream error';
      console.error('AI assistant error:', message);

      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
        res.status(403).json({
          error:
            'The configured API key was rejected. Please verify your key in Settings > Secrets.',
        });
        return;
      }
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error:
            'AI rate limit reached. Please wait a moment and try again.',
        });
        return;
      }

      res.status(502).json({
        error: 'Could not reach the AI assistant right now. Please try again shortly.',
      });
    }
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Legacy Club server running at http://localhost:${PORT}`);
  });
}

void startServer();
