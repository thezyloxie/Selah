import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { BIBLE_BOOKS, findBibleBook, type BibleVersionId } from './src/data/bibleBooks.ts';
import { getChurchOfNigeriaLectionary } from './src/data/churchOfNigeriaLectionary.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize server-side Gemini client per guidelines
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Strict allowlist map to Bolls.life translation identifiers
const BOLLS_VERSION_MAP: Record<BibleVersionId, string[]> = {
  KJV: ['KJV'],
  NKJV: ['NKJV'],
  NIV: ['NIV2011', 'NIV'],
  NLT: ['NLT'],
  CEV: ['CEVD', 'GNTD', 'GNT'], // CEV + Today's English Version fallback
  MSG: ['MSG'],
  RSV: ['RSV'],
};

interface CachedChapter {
  version: BibleVersionId;
  bookId: number;
  bookName: string;
  chapter: number;
  verses: Array<{ verse: number; text: string }>;
  source: 'canonical-api' | 'ai-rendered';
  cachedAt: number;
}

interface CachedDevotional {
  dateKey: string;
  year: number;
  title: string;
  theme: string;
  reflection: string;
  callToAction: string;
  prayer: string;
  memoryVerseQuote: string;
  aiGenerated: boolean;
}

const chapterCache = new Map<string, CachedChapter>();
const devotionalCache = new Map<string, CachedDevotional>();
const uiLexiconCache = new Map<string, Record<string, string>>();
const textTranslationCache = new Map<string, string[]>();

// Clean Bolls HTML / Strong's tags safely
function sanitizeVerseText(raw: string): string {
  return raw
    .replace(/<S>\d+<\/S>/gi, '')
    .replace(/<sup>.*?<\/sup>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// Lightweight sliding-window rate limiter for /api routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function apiRateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${req.path.split('/').slice(0, 3).join('/')}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMinute) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please pause briefly before sending another request.',
      });
    }
    bucket.count += 1;
    return next();
  };
}

const VersionSchema = z.enum(['KJV', 'NKJV', 'NIV', 'NLT', 'CEV', 'MSG', 'RSV']);

const TranslateBatchSchema = z.object({
  targetLanguageCode: z.string().trim().min(2).max(20),
  targetLanguageName: z.string().trim().min(2).max(80),
  texts: z.array(z.string().max(4000)).min(1).max(160),
});

const TranslateUISchema = z.object({
  targetLanguageCode: z.string().trim().min(2).max(20),
  targetLanguageName: z.string().trim().min(2).max(80),
  englishLexicon: z.record(z.string(), z.string().max(300)),
});

const TheologyChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(3000),
      })
    )
    .min(1)
    .max(20),
  languageName: z.string().trim().max(80).optional(),
  studyContext: z
    .object({
      dateKey: z.string().max(20).optional(),
      season: z.string().max(40).optional(),
      readings: z.string().max(300).optional(),
      biblePassage: z.string().max(200).optional(),
    })
    .optional(),
});

async function fetchFromBolls(
  version: BibleVersionId,
  bookId: number,
  chapter: number
): Promise<Array<{ verse: number; text: string }> | null> {
  const candidates = BOLLS_VERSION_MAP[version];
  for (const bollsCode of candidates) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const url = `https://bolls.life/get-text/${encodeURIComponent(bollsCode)}/${bookId}/${chapter}/`;
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);
      if (!resp.ok) continue;
      const data = (await resp.json()) as Array<{ verse?: number; text?: string }>;
      if (!Array.isArray(data) || data.length === 0) continue;
      const verses = data
        .filter((v) => typeof v.verse === 'number' && typeof v.text === 'string')
        .map((v) => ({
          verse: Number(v.verse),
          text: sanitizeVerseText(v.text || ''),
        }))
        .filter((v) => v.text.length > 0);
      if (verses.length > 0) return verses;
    } catch {
      // Try next candidate or fallback
    }
  }
  return null;
}

async function fetchChapterFallbackWithGemini(
  version: BibleVersionId,
  bookName: string,
  chapter: number
): Promise<Array<{ verse: number; text: string }> | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Provide the complete text of ${bookName} chapter ${chapter} in the ${version} Bible translation, verse by verse.`,
      config: {
        systemInstruction:
          'You are a careful biblical scripture engine. Return accurate verse-by-verse scripture text matching the requested translation style and numbering.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  verse: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                },
                required: ['verse', 'text'],
              },
            },
          },
          required: ['verses'],
        },
      },
    });
    const parsed = JSON.parse(response.text || '{}') as {
      verses?: Array<{ verse: number; text: string }>;
    };
    if (Array.isArray(parsed.verses) && parsed.verses.length > 0) {
      return parsed.verses;
    }
  } catch (err) {
    console.error('Gemini Bible fallback error:', err);
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (iFrame-compatible for AI Studio preview + Capacitor mobile origins)
  const ALLOWED_MOBILE_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
  ]);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const origin = req.headers.origin;
    if (origin && ALLOWED_MOBILE_ORIGINS.has(origin) && req.path.startsWith('/api/')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }
    return next();
  });

  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'selah-api' });
  });

  // Get full chapter for any of the 66 books & 7 Bible versions
  app.get('/api/bible/:version/:book/:chapter', apiRateLimit(120), async (req, res) => {
    const versionParsed = VersionSchema.safeParse(String(req.params.version).toUpperCase());
    if (!versionParsed.success) {
      return res.status(400).json({ error: 'Unsupported Bible version requested.' });
    }
    const version = versionParsed.data;
    const book = findBibleBook(decodeURIComponent(String(req.params.book)));
    if (!book) {
      return res.status(404).json({ error: 'Bible book not found in canonical 66 books.' });
    }
    const chapterNum = Number(req.params.chapter);
    if (!Number.isInteger(chapterNum) || chapterNum < 1 || chapterNum > book.chapters) {
      return res.status(400).json({
        error: `Invalid chapter ${req.params.chapter} for ${book.name} (1–${book.chapters}).`,
      });
    }

    const cacheKey = `${version}:${book.id}:${chapterNum}`;
    const existing = chapterCache.get(cacheKey);
    if (existing) {
      return res.json(existing);
    }

    let verses = await fetchFromBolls(version, book.id, chapterNum);
    let source: CachedChapter['source'] = 'canonical-api';
    if (!verses) {
      verses = await fetchChapterFallbackWithGemini(version, book.name, chapterNum);
      source = 'ai-rendered';
    }

    if (!verses || verses.length === 0) {
      return res.status(503).json({
        error: 'Unable to retrieve this Scripture chapter right now. Please try again shortly.',
      });
    }

    const payload: CachedChapter = {
      version,
      bookId: book.id,
      bookName: book.name,
      chapter: chapterNum,
      verses,
      source,
      cachedAt: Date.now(),
    };
    if (chapterCache.size > 500) {
      const firstKey = chapterCache.keys().next().value;
      if (firstKey) chapterCache.delete(firstKey);
    }
    chapterCache.set(cacheKey, payload);
    return res.json(payload);
  });

  // Full Bible search across any of the 7 versions
  app.get('/api/bible/search', apiRateLimit(45), async (req, res) => {
    const versionParsed = VersionSchema.safeParse(String(req.query.version || 'NIV').toUpperCase());
    const q = String(req.query.q || '').trim();
    if (!versionParsed.success) {
      return res.status(400).json({ error: 'Unsupported Bible version.' });
    }
    if (q.length < 2 || q.length > 80) {
      return res.status(400).json({ error: 'Search phrase must be 2–80 characters.' });
    }
    const bollsCode = BOLLS_VERSION_MAP[versionParsed.data][0];
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const url = `https://bolls.life/v2/find/${encodeURIComponent(bollsCode)}?search=${encodeURIComponent(q)}&match_case=false&match_whole=false&limit=25&page=1`;
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!resp.ok) {
        return res.status(502).json({ error: 'Scripture search service temporarily unavailable.' });
      }
      const data = (await resp.json()) as {
        results?: Array<{ book?: number; chapter?: number; verse?: number; text?: string }>;
        total?: number;
      };
      const results = (data.results || []).slice(0, 25).map((item) => {
        const bookMeta = BIBLE_BOOKS[(item.book || 1) - 1];
        return {
          bookId: item.book || 1,
          bookName: bookMeta?.name || 'Scripture',
          chapter: item.chapter || 1,
          verse: item.verse || 1,
          text: sanitizeVerseText(item.text || ''),
        };
      });
      return res.json({ version: versionParsed.data, query: q, total: data.total || results.length, results });
    } catch {
      return res.status(503).json({ error: 'Search timed out. Please retry.' });
    }
  });

  // Yearly-refreshing Daily Devotional endpoint grounded in Church of Nigeria BCP Lectionary
  app.get('/api/devotional/daily', apiRateLimit(40), async (req, res) => {
    const dateParam = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : undefined;
    const langCode = typeof req.query.lang === 'string' ? req.query.lang.slice(0, 20) : 'en';
    const langName = typeof req.query.langName === 'string' ? req.query.langName.slice(0, 60) : 'English';
    const lectionary = getChurchOfNigeriaLectionary(dateParam);
    const cacheKey = `${lectionary.dateKey}:${lectionary.liturgicalYear}:${langCode}`;
    const cached = devotionalCache.get(cacheKey);
    if (cached) {
      return res.json({ lectionary, devotional: cached });
    }

    const ai = getGenAIClient();
    if (ai) {
      try {
        const languageDirective =
          langCode !== 'en'
            ? `\nIMPORTANT: Write ALL output fields (title, theme, reflection, callToAction, prayer, memoryVerseQuote) naturally and reverently in ${langName} (${langCode}).`
            : '';
        const prompt = `Compose a fresh, deeply reverent Anglican daily devotional for ${lectionary.dateKey} (${lectionary.calendarYear}), ${lectionary.liturgicalYear}, Season of ${lectionary.season}, Observance: ${lectionary.sundayOrObservance}.
Readings from the Church of Nigeria (Anglican Communion) Book of Common Prayer Lectionary:
- Morning Psalms: ${lectionary.morningPsalms}
- First Lesson: ${lectionary.morningReadings.firstLesson.reference}
- Second Lesson: ${lectionary.morningReadings.secondLesson.reference}
- Holy Gospel: ${lectionary.morningReadings.gospel.reference}
- Memory Verse: ${lectionary.memoryVerse.reference} ("${lectionary.memoryVerse.kjvText}")
Write a unique devotional tailored specifically to this year (${lectionary.calendarYear}) and these exact scriptures, weaving patristic or Reformation wisdom with practical Christian discipleship.${languageDirective}`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are a scholarly, pastoral Anglican devotional writer steeped in the Book of Common Prayer (Church of Nigeria, Anglican Communion), Holy Scripture, and historic Christian orthodoxy. Keep prose warm, biblical, clear, and deeply encouraging.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                theme: { type: Type.STRING },
                reflection: { type: Type.STRING },
                callToAction: { type: Type.STRING },
                prayer: { type: Type.STRING },
                memoryVerseQuote: { type: Type.STRING },
              },
              required: ['title', 'theme', 'reflection', 'callToAction', 'prayer', 'memoryVerseQuote'],
            },
          },
        });
        const parsed = JSON.parse(response.text || '{}') as Partial<CachedDevotional>;
        if (parsed.title && parsed.reflection && parsed.prayer) {
          const fresh: CachedDevotional = {
            dateKey: lectionary.dateKey,
            year: lectionary.calendarYear,
            title: parsed.title,
            theme: parsed.theme || lectionary.devotionalSeed.theme,
            reflection: parsed.reflection,
            callToAction: parsed.callToAction || lectionary.devotionalSeed.callToAction,
            prayer: parsed.prayer,
            memoryVerseQuote: parsed.memoryVerseQuote || lectionary.memoryVerse.theme,
            aiGenerated: true,
          };
          if (devotionalCache.size > 160) {
            const first = devotionalCache.keys().next().value;
            if (first) devotionalCache.delete(first);
          }
          devotionalCache.set(cacheKey, fresh);
          return res.json({ lectionary, devotional: fresh });
        }
      } catch (err) {
        console.error('Daily devotional Gemini refresh fallback:', err);
      }
    }

    const fallback: CachedDevotional = {
      dateKey: lectionary.dateKey,
      year: lectionary.calendarYear,
      title: lectionary.devotionalSeed.title,
      theme: lectionary.devotionalSeed.theme,
      reflection: lectionary.devotionalSeed.reflection,
      callToAction: lectionary.devotionalSeed.callToAction,
      prayer: lectionary.devotionalSeed.prayer,
      memoryVerseQuote: lectionary.memoryVerse.theme,
      aiGenerated: false,
    };
    return res.json({ lectionary, devotional: fallback });
  });

  // Translate UI Lexicon into any world language
  app.post('/api/i18n/ui', apiRateLimit(30), async (req, res) => {
    const parsed = TranslateUISchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid UI translation request.' });
    }
    const { targetLanguageCode, targetLanguageName, englishLexicon } = parsed.data;
    if (targetLanguageCode === 'en') {
      return res.json({ lexicon: englishLexicon });
    }
    const cached = uiLexiconCache.get(targetLanguageCode);
    if (cached) {
      return res.json({ lexicon: cached });
    }
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({ error: 'Translation service unavailable.' });
    }
    try {
      const entries = Object.entries(englishLexicon);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate these short Christian devotional app UI labels accurately and naturally into ${targetLanguageName} (${targetLanguageCode}):\n${JSON.stringify(entries.map(([k, v]) => ({ key: k, text: v })))}`,
        config: {
          systemInstruction:
            'You are an expert localization translator for a Christian Anglican devotional and Bible app. Return faithful, concise, natural translations preserving exact keys.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    text: { type: Type.STRING },
                  },
                  required: ['key', 'text'],
                },
              },
            },
            required: ['items'],
          },
        },
      });
      const out = JSON.parse(response.text || '{}') as {
        items?: Array<{ key: string; text: string }>;
      };
      const translated: Record<string, string> = { ...englishLexicon };
      for (const item of out.items || []) {
        if (item.key in translated && item.text) {
          translated[item.key] = item.text;
        }
      }
      uiLexiconCache.set(targetLanguageCode, translated);
      return res.json({ lexicon: translated });
    } catch {
      return res.json({ lexicon: englishLexicon });
    }
  });

  // Translate Bible verses or devotional passages into any world language
  app.post('/api/i18n/translate-batch', apiRateLimit(30), async (req, res) => {
    const parsed = TranslateBatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid translation batch payload.' });
    }
    const { targetLanguageCode, targetLanguageName, texts } = parsed.data;
    if (targetLanguageCode === 'en') {
      return res.json({ translations: texts });
    }
    const cacheKey = `${targetLanguageCode}:${texts.length}:${texts[0].slice(0, 40)}:${texts[texts.length - 1].slice(0, 40)}`;
    const cached = textTranslationCache.get(cacheKey);
    if (cached) {
      return res.json({ translations: cached });
    }
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({ error: 'Translation service unavailable.' });
    }
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following ${texts.length} Holy Scripture / liturgical text segments faithfully into ${targetLanguageName} (${targetLanguageCode}), preserving the exact array order and count (${texts.length} items):\n${JSON.stringify(texts)}`,
        config: {
          systemInstruction:
            'You are a scholarly biblical and liturgical translator. Translate every array element into the requested target language with reverence and accuracy, returning the exact same number of strings in order.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['translations'],
          },
        },
      });
      const out = JSON.parse(response.text || '{}') as { translations?: string[] };
      if (!Array.isArray(out.translations) || out.translations.length === 0) {
        return res.status(502).json({ error: 'Translation returned empty result.' });
      }
      if (textTranslationCache.size > 150) {
        const first = textTranslationCache.keys().next().value;
        if (first) textTranslationCache.delete(first);
      }
      textTranslationCache.set(cacheKey, out.translations);
      return res.json({ translations: out.translations });
    } catch {
      return res.status(502).json({ error: 'Unable to translate passage right now.' });
    }
  });

  // AI Theological Assistant versed in Christianity, Theology, Religion & Holy Scriptures
  app.post('/api/theology/chat', apiRateLimit(30), async (req, res) => {
    const parsed = TheologyChatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid theology inquiry payload.' });
    }
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Theological assistant API key is not configured in server secrets.',
      });
    }

    const { messages, languageName, studyContext } = parsed.data;
    const contextBlock = studyContext
      ? `\nCurrent User Study Context:\n- Date: ${studyContext.dateKey || 'Today'}\n- Season: ${studyContext.season || 'Church Year'}\n- Lectionary Readings: ${studyContext.readings || 'N/A'}\n- Open Bible Passage: ${studyContext.biblePassage || 'None'}`
      : '';
    const langInstruction =
      languageName && languageName.toLowerCase() !== 'english'
        ? `\n5. Respond in ${languageName} unless the user explicitly writes in or asks for another language.`
        : '';

    const systemInstruction = `You are "Selah Scholar", a warm, deeply learned Christian theologian, biblical exegete, church historian, and comparative religion scholar serving within an Anglican (Church of Nigeria, Book of Common Prayer) devotional sanctuary.
Guidelines:
1. Ground answers faithfully in the Holy Scriptures (Old and New Testaments), referencing chapter and verse clearly, and note translation nuances across KJV, NKJV, NIV, NLT, CEV, MSG, and RSV when helpful.
2. Draw richly on historic Christian theology—the Early Church Fathers (Augustine, Athanasius, Chrysostom, Cappadocians), the Ecumenical Creeds (Apostles', Nicene, Athanasian), the Reformation, and Anglican formularies (Book of Common Prayer, Thirty-Nine Articles, Church of Nigeria liturgy).
3. Address questions on comparative world religions respectfully, accurately, and charitably while maintaining clarity on Christian doctrine.
4. Format responses with clear headings or concise paragraphs so they read cleanly on mobile and desktop. Never fabricate Scripture citations.${langInstruction}${contextBlock}`;

    try {
      const historyContents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: historyContents,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'The assistant returned an empty response.' });
      }
      return res.json({ reply });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach theological assistant.';
      console.error('Theology chat error:', msg);
      return res.status(502).json({ error: msg });
    }
  });

  // Mount Vite middleware in dev or serve dist/ in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Selah sanctuary server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Selah server:', err);
  process.exit(1);
});
