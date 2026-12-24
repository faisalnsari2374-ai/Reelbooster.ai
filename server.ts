import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_VIDEO_BYTES = 12 * 1024 * 1024; // 12 MB binary cap for inline video upload
const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/mpeg',
]);

const ALLOWED_TOOLS = new Set([
  'instagram-caption',
  'facebook-reel',
  'bilingual-caption',
  'hashtag-generator',
  'viral-script',
  'content-ideas',
  'cover-text',
  'youtube-metadata',
  'bgmi-gaming',
]);

const ALLOWED_LANGUAGES = new Set(['en', 'hi', 'hinglish', 'bilingual']);
const MAX_FIELD_LEN = 1200;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Simple per-IP in-memory sliding window rate limiter
const requestLog = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 28;

function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || req.socket.remoteAddress || 'local';
  const now = Date.now();
  const history = (requestLog.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (history.length >= MAX_REQUESTS_PER_WINDOW) {
    res.status(429).json({
      error: 'Too many requests in a short time. Please wait a moment and try again.',
    });
    return;
  }
  history.push(now);
  requestLog.set(key, history);
  next();
}

function cleanText(value: unknown, maxLen = MAX_FIELD_LEN): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanCount(value: unknown, fallback = 3, min = 1, max = 10): number {
  const n = typeof value === 'number' ? Math.floor(value) : Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const lower = rawMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'AI service key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The server API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API quota reached for the moment. Please wait a bit or switch to a higher-quota key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The requested AI model endpoint was unavailable. Please try again shortly.',
    };
  }
  return {
    status: 502,
    message: 'AI generation failed unexpectedly. Please check your input and try again.',
  };
}

function parseJsonResponse<T>(text: string | undefined, fallbackError: string): T {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackError);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Attempt extracting JSON block if wrapped in markdown fences
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (match?.[1]) {
      return JSON.parse(match[1].trim()) as T;
    }
    throw new Error(fallbackError);
  }
}

function languageInstruction(lang: string): string {
  switch (lang) {
    case 'hi':
      return 'Write primary content in natural, idiomatic Hindi using Devanagari script (not overly formal textbook Hindi — write how Indian creators actually speak on Reels/YouTube).';
    case 'hinglish':
      return 'Write in crisp, modern Hinglish (Hindi words written in Roman/English letters mixed naturally with English creator terms).';
    case 'bilingual':
      return 'Provide BOTH natural English AND natural Hindi (Devanagari script) side by side in every relevant output item.';
    default:
      return 'Write in crisp, high-retention English suitable for modern short-form social media audiences.';
  }
}

function buildToolPromptConfig(
  toolId: string,
  params: {
    topic: string;
    tone: string;
    language: string;
    platform: string;
    audience: string;
    duration: string;
    count: number;
    extra: string;
    gameMode: string;
    gameMap: string;
    weapon: string;
  }
): { systemInstruction: string; userPrompt: string; schema: Record<string, unknown> } {
  const langRule = languageInstruction(params.language);

  const sectionItemSchema = {
    type: 'object',
    properties: {
      label: { type: 'string', description: 'Short section heading such as Option 1, Hook, Tags, or Titles.' },
      body: { type: 'string', description: 'Ready-to-copy content with clean formatting and line breaks.' },
      note: { type: 'string', description: 'Optional concise creator tip or usage context.' },
    },
    required: ['label', 'body'],
  };

  const baseSchema = {
    type: 'object',
    properties: {
      headline: { type: 'string', description: 'Concise summary title for this generated pack.' },
      summary: { type: 'string', description: 'One concise line explaining the creative angle used.' },
      items: {
        type: 'array',
        items: sectionItemSchema,
        description: 'Ready-to-copy creator assets.',
      },
      hashtags: {
        type: 'array',
        items: { type: 'string' },
        description: 'Relevant hashtags starting with # without spaces.',
      },
      ctaSuggestions: {
        type: 'array',
        items: { type: 'string' },
        description: 'Short high-engagement call-to-action lines.',
      },
      proTip: { type: 'string', description: 'One practical posting or editing tip.' },
    },
    required: ['headline', 'summary', 'items', 'hashtags', 'ctaSuggestions', 'proTip'],
  };

  const commonContext = `Topic / Prompt: ${params.topic}
Tone: ${params.tone || 'Engaging & authentic'}
Target Audience: ${params.audience || 'General social media viewers'}
Additional Details: ${params.extra || 'None'}`;

  switch (toolId) {
    case 'instagram-caption':
      return {
        systemInstruction: `You are a senior Instagram Reels copywriter helping creators drive saves, shares, and comments without sounding robotic or spammy. ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Create ${params.count} distinct Instagram caption options.\n${commonContext}\nEach item in "items" should be one complete, ready-to-paste caption with a strong scroll-stopping first line, clean short line breaks, tasteful emojis (never overcrowded), and a natural comment trigger. Include 10-15 curated hashtags and 3 short CTA lines.`,
        schema: baseSchema,
      };
    case 'facebook-reel':
      return {
        systemInstruction: `You are a Facebook Reels growth strategist. Facebook audiences reward curiosity-driven titles, relatable storytelling descriptions, and clear conversation starters. ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Generate ${params.count} complete Facebook Reel Title + Description pairs.\n${commonContext}\nFormat each item's label as "Reel Option N" and body with clearly separated "Title:" and "Description:" lines. Include discoverable hashtags and 3 share-friendly CTAs.`,
        schema: baseSchema,
      };
    case 'bilingual-caption':
      return {
        systemInstruction: `You are a bilingual Indian social media copywriter fluent in natural English and contemporary Hindi (Devanagari). Make both versions emotionally resonant and culturally natural—not literal awkward translations. Return valid JSON matching the schema.`,
        userPrompt: `Generate ${params.count} paired English + Hindi caption packs for platform: ${params.platform || 'Instagram & Facebook Reels'}.\n${commonContext}\nFor each item in "items", include BOTH an "English:" block and a "Hindi (हिंदी):" block inside the body so the creator can copy either or post both together. Also include a mix of English and Hindi hashtags.`,
        schema: baseSchema,
      };
    case 'hashtag-generator':
      return {
        systemInstruction: `You are a social media SEO & hashtag strategist specializing in Instagram Reels, Facebook Reels, and YouTube Shorts. Balance broad reach, niche relevance, and low-competition community tags without banned or spammy tags. Return valid JSON matching the schema.`,
        userPrompt: `Generate a structured hashtag strategy for ${params.platform || 'Instagram Reels'}.\n${commonContext}\nGroup "items" into 4 clear copy-paste blocks: "High-Reach Broad Tags", "Targeted Niche Tags", "Trending & Community Tags", and "Low-Competition Discovery Tags". Put the combined best 18-24 hashtags in the "hashtags" array.`,
        schema: baseSchema,
      };
    case 'viral-script':
      return {
        systemInstruction: `You are a short-form viral video scriptwriter for Instagram Reels, YouTube Shorts, and TikTok. Structure scripts with tight pacing, pattern interrupts, and clear visual/voiceover cues. ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Write ${params.count} short viral video script(s) targeting roughly ${params.duration || '30-45 seconds'}.\n${commonContext}\nFor each script (or scene sequence when count=1, split cleanly into timed beats: Hook 0-3s, Setup 3-10s, Value/Climax, Loop/CTA), specify both Spoken Line and On-Screen Action / Visual Cue inside "body".`,
        schema: baseSchema,
      };
    case 'content-ideas':
      return {
        systemInstruction: `You are a creative director for high-growth short-form video creators. Generate specific, shootable, original ideas with concrete hooks—never vague generic advice like "post a tutorial". ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Generate ${Math.max(4, params.count)} fresh content ideas for ${params.platform || 'Instagram Reels & YouTube Shorts'}.\n${commonContext}\nFor each idea item, include: Hook line, Shoot Concept, Best Format (POV / Talking Head / B-Roll / Skit), and Why viewers watch until the end.`,
        schema: baseSchema,
      };
    case 'cover-text':
      return {
        systemInstruction: `You are a thumbnail & Reel cover headline strategist. Cover text must be ultra-short (2 to 6 words), punchy, readable on a tiny 3-column mobile grid, and spark immediate curiosity. ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Generate ${Math.max(5, params.count)} scroll-stopping Reel cover / thumbnail text options.\n${commonContext}\nFor each item, put the exact bold headline in "body" and add a brief visual placement / color contrast recommendation in "note".`,
        schema: baseSchema,
      };
    case 'youtube-metadata':
      return {
        systemInstruction: `You are a YouTube SEO and packaging specialist for both long-form videos and Shorts. Balance high click-through curiosity with natural search keywords (never misleading clickbait). ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Create a complete YouTube upload pack.\n${commonContext}\nFormat: ${params.duration || 'YouTube Video / Short'}.\nInside "items", include:\n1. Top 3 High-CTR Title Options (under 65 chars each)\n2. Full SEO-optimized Video Description (opening hook, summary, key takeaways, placeholder timestamps if long-form)\n3. Comma-separated YouTube Studio Tag List (under 450 characters total)\n4. Pinned Comment Idea.\nPut top keyword hashtags in "hashtags".`,
        schema: baseSchema,
      };
    case 'bgmi-gaming':
      return {
        systemInstruction: `You are a pro BGMI (Battlegrounds Mobile India) creator strategist who understands Erangel, Miramar, Livik, Sanhok, TDM/Arena, Classic Rank Push, Clutch montages, sensitivity guides, and Indian esports slang (OP, clutch, 1v4, zone rotation, lobby wipe). ${langRule} Return valid JSON matching the schema.`,
        userPrompt: `Generate a complete BGMI content pack.\nMode: ${params.gameMode || 'Classic Squad / Clutch'}\nMap: ${params.gameMap || 'Erangel'}\nLoadout / Focus: ${params.weapon || 'M416 / Sniper / Close Range'}\n${commonContext}\nInside "items", include:\n1. Viral Reel/Short Titles (3 options)\n2. High-Energy Captions (Instagram & YouTube Shorts)\n3. Pinned Comment & Challenge Hook\n4. Thumbnail / Cover Text Ideas (short & punchy)\n5. On-Screen Editing Cue Ideas (beat drops, slow-mo kill cam, sound effects).\nInclude BGMI-specific hashtags in "hashtags".`,
        schema: baseSchema,
      };
    default:
      throw new Error('Unsupported tool requested.');
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '20mb' }));

  // Lightweight health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'reelboost-ai',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Main AI Tool Generation route (tools 1-7, 9-10)
  app.post('/api/gemini/generate', rateLimit, async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI generation.',
        });
        return;
      }

      const body = req.body ?? {};
      const toolId = cleanText(body.toolId, 60);
      if (!ALLOWED_TOOLS.has(toolId)) {
        res.status(400).json({ error: 'Invalid AI tool selected.' });
        return;
      }

      const topic = cleanText(body.topic, MAX_FIELD_LEN);
      if (!topic || topic.length < 3) {
        res.status(400).json({ error: 'Please describe your video, topic, or goal (at least 3 characters).' });
        return;
      }

      const rawLang = cleanText(body.language, 24) || 'en';
      const language = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'en';

      const config = buildToolPromptConfig(toolId, {
        topic,
        tone: cleanText(body.tone, 80),
        language,
        platform: cleanText(body.platform, 80),
        audience: cleanText(body.audience, 120),
        duration: cleanText(body.duration, 60),
        count: cleanCount(body.count, 3, 1, 8),
        extra: cleanText(body.extra, 600),
        gameMode: cleanText(body.gameMode, 80),
        gameMap: cleanText(body.gameMap, 60),
        weapon: cleanText(body.weapon, 80),
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: config.systemInstruction,
        input: config.userPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: config.schema,
        },
      });

      const result = parseJsonResponse<{
        headline: string;
        summary: string;
        items: Array<{ label: string; body: string; note?: string }>;
        hashtags: string[];
        ctaSuggestions: string[];
        proTip: string;
      }>(interaction.output_text, 'Received an empty or unreadable AI response. Please retry.');

      res.json({
        toolId,
        result,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Video Upload & AI Analysis route (tool 8)
  app.post('/api/gemini/analyze-video', rateLimit, async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI video analysis.',
        });
        return;
      }

      const body = req.body ?? {};
      const mimeType = cleanText(body.mimeType, 60).toLowerCase();
      const base64Data = typeof body.videoBase64 === 'string' ? body.videoBase64.trim() : '';
      const goal = cleanText(body.goal, 400);
      const platform = cleanText(body.platform, 80) || 'Instagram Reels & YouTube Shorts';
      const rawLang = cleanText(body.language, 24) || 'bilingual';
      const language = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'bilingual';
      const fileName = cleanText(body.fileName, 140) || 'uploaded-video';

      if (!ALLOWED_VIDEO_MIMES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported video format. Please upload an MP4, WebM, MOV, or M4V video clip.',
        });
        return;
      }

      if (!base64Data) {
        res.status(400).json({ error: 'No video data was received. Please select a video file and try again.' });
        return;
      }

      // Guard against oversized payloads before decoding
      if (base64Data.length > Math.ceil((MAX_VIDEO_BYTES * 4) / 3) + 1024) {
        res.status(413).json({
          error: 'Video file is too large for direct analysis. Please upload a clip under 12 MB.',
        });
        return;
      }

      const decoded = Buffer.from(base64Data, 'base64');
      if (decoded.byteLength === 0 || decoded.byteLength > MAX_VIDEO_BYTES) {
        res.status(413).json({
          error: 'Invalid or oversized video clip (maximum 12 MB).',
        });
        return;
      }

      const schema = {
        type: 'object',
        properties: {
          summary: { type: 'string', description: 'Concrete summary of the visuals, action, pacing, and mood observed in the video.' },
          openingFeedback: { type: 'string', description: 'Specific critique of the first 3 seconds and scroll-stopping hook.' },
          hookStrength: { type: 'string', enum: ['Strong', 'Average', 'Needs Work'], description: 'Qualitative rating of the opening hook.' },
          pacingNotes: { type: 'string', description: 'Notes on cuts, movement, energy, and visual rhythm.' },
          visualSuggestions: { type: 'array', items: { type: 'string' }, description: 'Actionable visual framing, text overlay, or lighting upgrades.' },
          suggestedTitles: { type: 'array', items: { type: 'string' }, description: '4 high-performing title options.' },
          englishCaption: { type: 'string', description: 'Ready-to-paste engaging English caption.' },
          hindiCaption: { type: 'string', description: 'Ready-to-paste natural Hindi caption in Devanagari script.' },
          coverTextIdeas: { type: 'array', items: { type: 'string' }, description: '4 short punchy Reel cover headline ideas (2-5 words each).' },
          hashtags: { type: 'array', items: { type: 'string' }, description: '12-18 relevant hashtags starting with #.' },
          retentionTips: { type: 'array', items: { type: 'string' }, description: '3-4 practical editing/posting tweaks to boost watch time.' },
          bestPlatforms: { type: 'array', items: { type: 'string' }, description: 'Best platforms for this specific clip.' },
        },
        required: [
          'summary',
          'openingFeedback',
          'hookStrength',
          'pacingNotes',
          'visualSuggestions',
          'suggestedTitles',
          'englishCaption',
          'hindiCaption',
          'coverTextIdeas',
          'hashtags',
          'retentionTips',
          'bestPlatforms',
        ],
      };

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are an expert short-form video editor and social media growth strategist. Analyze the actual video clip honestly—describe what you truly see and hear, never invent fake views or fictional scenes. ${languageInstruction(language)} Return valid JSON matching the schema.`,
        input: [
          {
            type: 'video',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Analyze this uploaded creator video (${fileName}) for ${platform}.\nCreator Goal / Context: ${goal || 'Maximize watch time, saves, and shares on short-form feeds.'}\nProvide concrete scene observations, hook critique, pacing notes, visual suggestions, titles, English + Hindi captions, cover text ideas, hashtags, and retention tips.`,
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const analysis = parseJsonResponse<{
        summary: string;
        openingFeedback: string;
        hookStrength: 'Strong' | 'Average' | 'Needs Work';
        pacingNotes: string;
        visualSuggestions: string[];
        suggestedTitles: string[];
        englishCaption: string;
        hindiCaption: string;
        coverTextIdeas: string[];
        hashtags: string[];
        retentionTips: string[];
        bestPlatforms: string[];
      }>(interaction.output_text, 'Could not parse video analysis response. Please try again.');

      res.json({
        analysis,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Catch unknown API routes cleanly
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in dev or serve built dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res.status(503).send('Build output not found. Run npm run build first.');
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`ReelBoost AI server running on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start ReelBoost AI server:', err);
  process.exit(1);
});
